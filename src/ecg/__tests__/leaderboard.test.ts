import { describe, expect, it } from 'vitest';
import { calculateAnswerPoints, LeaderboardEntry, sortLeaderboard } from '../leaderboard';

describe('Speed Blitz Scoring & Leaderboard', () => {
  it('awards higher points for faster correct answers and caps streak bonuses', () => {
    const fast = calculateAnswerPoints(true, 1.5, 1);
    const slow = calculateAnswerPoints(true, 12.0, 1);
    expect(fast).toBeGreaterThan(slow);

    const streak5 = calculateAnswerPoints(true, 0.5, 5);
    const streak9 = calculateAnswerPoints(true, 0.5, 9);
    expect(streak5).toBe(streak9); // Capped at +100 streak bonus
    expect(streak5).toBeLessThanOrEqual(300);

    expect(calculateAnswerPoints(false, 1.0, 0)).toBe(-25);
  });

  it('sorts leaderboard entries by score desc, accuracy desc, then avgResponseSec asc', () => {
    const sample: LeaderboardEntry[] = [
      {
        id: '1',
        playerName: 'Slow Tie',
        mode: 'sprint60',
        score: 1200,
        correct: 6,
        total: 6,
        accuracyPct: 100,
        avgResponseSec: 6.2,
        maxStreak: 6,
        createdAt: '2026-01-01',
      },
      {
        id: '2',
        playerName: 'Fast Tie',
        mode: 'sprint60',
        score: 1200,
        correct: 6,
        total: 6,
        accuracyPct: 100,
        avgResponseSec: 4.1,
        maxStreak: 6,
        createdAt: '2026-01-01',
      },
      {
        id: '3',
        playerName: 'Top Scorer',
        mode: 'sprint60',
        score: 1850,
        correct: 8,
        total: 9,
        accuracyPct: 89,
        avgResponseSec: 5.0,
        maxStreak: 5,
        createdAt: '2026-01-01',
      },
    ];
    const sorted = sortLeaderboard(sample);
    expect(sorted.map((s) => s.id)).toEqual(['3', '2', '1']);
  });
});
