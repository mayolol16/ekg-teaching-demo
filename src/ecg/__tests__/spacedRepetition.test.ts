import { describe, expect, it } from 'vitest';
import { createPrng } from '../prng';
import {
  BOX_INTERVALS,
  createInitialSrsState,
  generateMcqOptions,
  getCandidatePool,
  recordSrsAnswer,
  selectNextSrsCondition,
} from '../spacedRepetition';

describe('Spaced Repetition & MCQ Engine', () => {
  it('demotes missed answers to Box 1 due in 2 cases and promotes correct answers up Leitner boxes', () => {
    let state = createInitialSrsState();

    // Correct answer promotes Box 1 -> Box 2 (interval 5)
    const r1 = recordSrsAnswer(state, 'stemi_inferior', true);
    state = r1.nextState;
    expect(r1.nextBox).toBe(2);
    expect(r1.intervalCases).toBe(BOX_INTERVALS[2]);
    expect(state.mastery.stemi_inferior.correct).toBe(1);
    expect(state.mastery.stemi_inferior.wrong).toBe(0);
    expect(state.streak).toBe(1);

    // Wrong answer drops back to Box 1 (due in 2 cases) and resets streak
    const r2 = recordSrsAnswer(state, 'stemi_inferior', false);
    state = r2.nextState;
    expect(r2.nextBox).toBe(1);
    expect(r2.intervalCases).toBe(BOX_INTERVALS[1]);
    expect(state.mastery.stemi_inferior.wrong).toBe(1);
    expect(state.streak).toBe(0);
    expect(state.mastery.stemi_inferior.dueAtIndex).toBe(state.caseIndex + 2);
  });

  it('resurfaces missed conditions once dueAtIndex is reached', () => {
    let state = createInitialSrsState();
    const pool = getCandidatePool(['st_ischemia', 'qrs_conduction'], false);
    const rng = createPrng(42);

    // Miss stemi_inferior at caseIndex 0 -> dueAtIndex = 3
    state = recordSrsAnswer(state, 'stemi_inferior', false).nextState;
    // Advance 2 other cases so caseIndex reaches 3
    state = recordSrsAnswer(state, 'rbbb', true).nextState;
    state = recordSrsAnswer(state, 'lbbb', true).nextState;

    const pick = selectNextSrsCondition(state, pool, rng, false);
    expect(pick.conditionId).toBe('stemi_inferior');
    expect(pick.reason).toBe('review_missed');
  });

  it('generates 5 unique clinically plausible MCQ options always containing the true condition', () => {
    const pool = getCandidatePool(['rhythm', 'av_blocks', 'qrs_conduction', 'st_ischemia', 'twave_qt'], true);
    const rng = createPrng(999);
    for (const target of pool) {
      const opts = generateMcqOptions(target, pool, rng, 5);
      expect(opts.length).toBe(5);
      expect(new Set(opts).size).toBe(5);
      expect(opts).toContain(target);
    }
  });
});
