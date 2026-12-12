import { CONDITION_CATALOG } from './catalog';
import { Prng } from './prng';
import { AbnormalityChapter, ConditionId } from './types';

export interface ConditionMastery {
  attempts: number;
  correct: number;
  wrong: number;
  box: number; // Leitner box 1..5
  dueAtIndex: number;
  lastResult: 'correct' | 'wrong' | null;
}

export interface SpacedRepetitionState {
  caseIndex: number;
  streak: number;
  totalAnswered: number;
  totalCorrect: number;
  lastConditionId: ConditionId | null;
  mastery: Record<ConditionId, ConditionMastery>;
}

const STORAGE_KEY = 'ekg-studio-srs-v1';

// Leitner review intervals (in number of cases) for Boxes 1..5
export const BOX_INTERVALS = [0, 2, 5, 9, 16, 28] as const;

export function createInitialSrsState(): SpacedRepetitionState {
  const mastery = {} as Record<ConditionId, ConditionMastery>;
  for (const id of Object.keys(CONDITION_CATALOG) as ConditionId[]) {
    mastery[id] = {
      attempts: 0,
      correct: 0,
      wrong: 0,
      box: 1,
      dueAtIndex: 0,
      lastResult: null,
    };
  }
  return {
    caseIndex: 0,
    streak: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    lastConditionId: null,
    mastery,
  };
}

export function loadSrsState(): SpacedRepetitionState {
  const fresh = createInitialSrsState();
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fresh;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fresh;
    const parsed = JSON.parse(raw) as Partial<SpacedRepetitionState>;
    const mergedMastery = { ...fresh.mastery };
    if (parsed.mastery) {
      for (const id of Object.keys(fresh.mastery) as ConditionId[]) {
        if (parsed.mastery[id]) {
          mergedMastery[id] = { ...fresh.mastery[id], ...parsed.mastery[id] };
        }
      }
    }
    return {
      caseIndex: typeof parsed.caseIndex === 'number' ? parsed.caseIndex : 0,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      lastConditionId: parsed.lastConditionId ?? null,
      mastery: mergedMastery,
    };
  } catch {
    return fresh;
  }
}

export function saveSrsState(state: SpacedRepetitionState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / restricted environment errors
  }
}

export function recordSrsAnswer(
  state: SpacedRepetitionState,
  conditionId: ConditionId,
  isCorrect: boolean
): { nextState: SpacedRepetitionState; nextBox: number; intervalCases: number } {
  const prev = state.mastery[conditionId];
  const nextCaseIndex = state.caseIndex + 1;
  const nextBox = isCorrect ? Math.min(5, prev.box + 1) : 1;
  const intervalCases = BOX_INTERVALS[nextBox];

  const nextMastery: Record<ConditionId, ConditionMastery> = {
    ...state.mastery,
    [conditionId]: {
      attempts: prev.attempts + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      wrong: prev.wrong + (isCorrect ? 0 : 1),
      box: nextBox,
      dueAtIndex: nextCaseIndex + intervalCases,
      lastResult: isCorrect ? 'correct' : 'wrong',
    },
  };

  const nextState: SpacedRepetitionState = {
    caseIndex: nextCaseIndex,
    streak: isCorrect ? state.streak + 1 : 0,
    totalAnswered: state.totalAnswered + 1,
    totalCorrect: state.totalCorrect + (isCorrect ? 1 : 0),
    lastConditionId: conditionId,
    mastery: nextMastery,
  };

  return { nextState, nextBox, intervalCases };
}

export type SelectionReason = 'new' | 'review_missed' | 'spaced_check' | 'missed_drill';

export function getCandidatePool(
  enabledChapters: AbnormalityChapter[],
  includeNormal: boolean
): ConditionId[] {
  return (Object.keys(CONDITION_CATALOG) as ConditionId[]).filter((id) => {
    if (id === 'normal_sinus') return includeNormal;
    return enabledChapters.includes(CONDITION_CATALOG[id].chapter);
  });
}

export function selectNextSrsCondition(
  state: SpacedRepetitionState,
  candidatePool: ConditionId[],
  rng: Prng,
  drillMissedOnly = false
): { conditionId: ConditionId; reason: SelectionReason } {
  const pool = candidatePool.length > 0 ? candidatePool : (['normal_sinus'] as ConditionId[]);
  const avoidLast = (list: ConditionId[]) => {
    const filtered = list.filter((id) => id !== state.lastConditionId);
    return filtered.length > 0 ? filtered : list;
  };

  if (drillMissedOnly) {
    const missed = pool.filter(
      (id) => state.mastery[id].wrong > 0 && (state.mastery[id].box <= 2 || state.mastery[id].lastResult === 'wrong')
    );
    if (missed.length > 0) {
      const sorted = [...avoidLast(missed)].sort(
        (a, b) => state.mastery[a].box - state.mastery[b].box || state.mastery[a].dueAtIndex - state.mastery[b].dueAtIndex
      );
      return { conditionId: sorted[0], reason: 'missed_drill' };
    }
  }

  // 1. Overdue / due items that were previously attempted (lowest box first, missed items surface rapidly)
  const dueAttempted = pool.filter(
    (id) => state.mastery[id].attempts > 0 && state.mastery[id].dueAtIndex <= state.caseIndex
  );
  if (dueAttempted.length > 0) {
    const candidates = avoidLast(dueAttempted);
    candidates.sort((a, b) => {
      const ma = state.mastery[a];
      const mb = state.mastery[b];
      if (ma.box !== mb.box) return ma.box - mb.box;
      return ma.dueAtIndex - mb.dueAtIndex;
    });
    const chosen = candidates[0];
    const reason: SelectionReason = state.mastery[chosen].lastResult === 'wrong' || state.mastery[chosen].box === 1
      ? 'review_missed'
      : 'spaced_check';
    return { conditionId: chosen, reason };
  }

  // 2. Unseen conditions
  const unseen = pool.filter((id) => state.mastery[id].attempts === 0);
  if (unseen.length > 0) {
    return { conditionId: rng.pick(avoidLast(unseen)), reason: 'new' };
  }

  // 3. Weighted fallback favoring lower-box items
  const weighted: ConditionId[] = [];
  for (const id of avoidLast(pool)) {
    const weight = Math.max(1, 6 - state.mastery[id].box);
    for (let w = 0; w < weight; w++) weighted.push(id);
  }
  const chosen = rng.pick(weighted);
  const reason: SelectionReason = state.mastery[chosen].wrong > state.mastery[chosen].correct
    ? 'review_missed'
    : 'spaced_check';
  return { conditionId: chosen, reason };
}

const CONFUSABLE_PAIRS: Partial<Record<ConditionId, ConditionId[]>> = {
  stemi_inferior: ['stemi_lateral', 'stemi_anterior', 'pericarditis', 'nstemi_ischemia'],
  stemi_anterior: ['stemi_lateral', 'stemi_inferior', 'pericarditis', 'hyperkalemia'],
  stemi_lateral: ['stemi_inferior', 'stemi_anterior', 'nstemi_ischemia', 'lvh'],
  pericarditis: ['stemi_anterior', 'stemi_lateral', 'stemi_inferior', 'nstemi_ischemia'],
  nstemi_ischemia: ['lvh', 'stemi_inferior', 'stemi_lateral', 'pericarditis'],
  av_block_1: ['av_block_2_mobitz1', 'av_block_2_mobitz2', 'wpw', 'normal_sinus'],
  av_block_2_mobitz1: ['av_block_2_mobitz2', 'av_block_3', 'av_block_1', 'afib'],
  av_block_2_mobitz2: ['av_block_2_mobitz1', 'av_block_3', 'av_block_1', 'sinus_brady'],
  av_block_3: ['av_block_2_mobitz2', 'av_block_2_mobitz1', 'sinus_brady', 'rbbb'],
  wpw: ['rbbb', 'lbbb', 'av_block_1', 'normal_sinus'],
  rbbb: ['lbbb', 'lvh', 'vtach', 'wpw'],
  lbbb: ['rbbb', 'lvh', 'vtach', 'stemi_anterior'],
  lvh: ['lbbb', 'nstemi_ischemia', 'stemi_lateral', 'rbbb'],
  afib: ['aflutter', 'av_block_2_mobitz1', 'sinus_tachy', 'normal_sinus'],
  aflutter: ['afib', 'sinus_tachy', 'av_block_2_mobitz2', 'normal_sinus'],
  vtach: ['lbbb', 'rbbb', 'sinus_tachy', 'wpw'],
  sinus_brady: ['av_block_3', 'av_block_2_mobitz2', 'normal_sinus', 'av_block_1'],
  sinus_tachy: ['aflutter', 'afib', 'vtach', 'normal_sinus'],
  hyperkalemia: ['stemi_anterior', 'long_qt', 'rbbb', 'nstemi_ischemia'],
  long_qt: ['hyperkalemia', 'sinus_brady', 'nstemi_ischemia', 'normal_sinus'],
  normal_sinus: ['sinus_brady', 'sinus_tachy', 'av_block_1', 'pericarditis'],
};

/**
 * Builds a deterministic shuffled list of 4–5 clinically plausible MCQ options
 * always containing `trueConditionId`.
 */
export function generateMcqOptions(
  trueConditionId: ConditionId,
  candidatePool: ConditionId[],
  rng: Prng,
  numChoices = 5
): ConditionId[] {
  const allIds = Object.keys(CONDITION_CATALOG) as ConditionId[];
  const searchSpace = candidatePool.length >= numChoices ? candidatePool : allIds;
  const picked = new Set<ConditionId>([trueConditionId]);

  // 1. Add confusable clinical distractors first
  const confusables = CONFUSABLE_PAIRS[trueConditionId] ?? [];
  for (const c of confusables) {
    if (picked.size >= numChoices) break;
    if (searchSpace.includes(c)) picked.add(c);
  }

  // 2. Add same-chapter distractors
  const trueChapter = CONDITION_CATALOG[trueConditionId].chapter;
  const sameChapter = searchSpace.filter(
    (id) => !picked.has(id) && CONDITION_CATALOG[id].chapter === trueChapter
  );
  while (picked.size < numChoices && sameChapter.length > 0) {
    const idx = rng.int(0, sameChapter.length - 1);
    picked.add(sameChapter.splice(idx, 1)[0]);
  }

  // 3. Fill remaining slots from remaining searchSpace
  const others = searchSpace.filter((id) => !picked.has(id));
  while (picked.size < numChoices && others.length > 0) {
    const idx = rng.int(0, others.length - 1);
    picked.add(others.splice(idx, 1)[0]);
  }

  // Deterministic Fisher-Yates shuffle
  const arr = Array.from(picked);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
