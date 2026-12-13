import { describe, expect, it } from 'vitest';
import { CONDITION_CATALOG } from '../../ecg/catalog';
import { buildCustomClassroomCase, CLASSROOM_CASES, getShuffledCaseChoices } from '../classroomCases';
import { buildAnalyticsCsv, generateRoomCode, RoomSession } from '../roomSession';

describe('Classroom RoomSession & Sync Engine', () => {
  it('generates clean 6-character uppercase room codes', () => {
    const code = generateRoomCode();
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
  });

  it('connects, syncs live pointer & pinned annotations, and records votes + student progress', async () => {
    const session = new RoomSession();
    const snap0 = await session.connect('ABCD23', 'instructor', 'Dr. Test', true);
    expect(snap0.connected).toBe(true);
    expect(snap0.roomCode).toBe('ABCD23');

    await session.updateRoomState({
      caseId: 'case-1',
      caseStage: 1,
      livePointer: { xPct: 42.5, yPct: 64.0, targetId: 'case-1', ts: 12345 },
      annotations: {
        'case-1': [{ id: 'p1', xPct: 31, yPct: 52, text: 'STE in Lead II' }],
      },
    });

    const snap1 = session.getSnapshot();
    expect(snap1.state.livePointer?.xPct).toBe(42.5);
    expect(snap1.state.annotations['case-1'][0].text).toBe('STE in Lead II');

    await session.submitVote('case-1', 'stemi_inferior', 'STE in II, III, aVF', 'Alex M', true);
    const summary = session.getVoteSummary('case-1', ['stemi_inferior', 'pericarditis']);
    expect(summary.total).toBe(1);
    expect(summary.counts.stemi_inferior).toBe(1);
    expect(summary.entries[0].reasoning).toBe('STE in II, III, aVF');

    const snap2 = session.getSnapshot();
    const records = Object.values(snap2.analytics);
    expect(records.length).toBe(1);
    expect(records[0].votes['case-1'].isCorrect).toBe(true);

    const csv = buildAnalyticsCsv(records);
    expect(csv).toContain('Alex M');
    expect(csv).toContain('100%');

    session.disconnect();
  });

  it('simulates class vote distribution cleanly', async () => {
    const session = new RoomSession();
    await session.connect('SIM999', 'instructor', 'Instructor', true);
    await session.simulateVotes('case-2', { afib: 60, aflutter: 40 }, { afib: 'No P waves' });
    const summary = session.getVoteSummary('case-2', ['afib', 'aflutter']);
    expect(summary.total).toBeGreaterThanOrEqual(10);
    expect(summary.counts.afib).toBeGreaterThan(summary.counts.aflutter);
    session.disconnect();
  });

  it('shuffles classroom choices cleanly per room salt without leaking custom diagnosis titles', () => {
    const orders = new Set<string>();
    for (const room of ['EKG001', 'EKG002', 'EKG003', 'EKG004']) {
      const shuffled = getShuffledCaseChoices(CLASSROOM_CASES[0], room);
      expect(shuffled.length).toBe(CLASSROOM_CASES[0].choices.length);
      expect(new Set(shuffled)).toEqual(new Set(CLASSROOM_CASES[0].choices));
      orders.add(shuffled.join(','));
    }
    expect(orders.size).toBeGreaterThanOrEqual(2);

    const custom = buildCustomClassroomCase('stemi_inferior', 456);
    expect(custom.title).not.toContain(CONDITION_CATALOG.stemi_inferior.shortName);
    expect(custom.title).not.toContain(CONDITION_CATALOG.stemi_inferior.name);
  });
});
