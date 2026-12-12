import { CONDITION_CATALOG } from './catalog';
import { createPrng } from './prng';
import { synthesizeEcg } from './synthesizer';
import {
  AbnormalityChapter,
  AxisCategory,
  ConditionId,
  EcgRecording,
  EcgSynthesisParams,
  FundamentalsFocus,
} from './types';

function pickAxisAngle(rng: ReturnType<typeof createPrng>, category: AxisCategory): number {
  switch (category) {
    case 'normal':
      return rng.int(18, 74);
    case 'lad':
      return rng.int(-76, -42); // Clearly < -30 deg so Lead II & aVF are negative
    case 'rad':
      return rng.int(108, 158);
    case 'extreme':
      return rng.int(-154, -112);
  }
}

export function buildParamsForCondition(
  conditionId: ConditionId,
  seed: number,
  noiseLevel = 0.08
): EcgSynthesisParams {
  const rng = createPrng(seed);

  switch (conditionId) {
    case 'normal_sinus':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(64, 92),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(142, 184),
        qrsMs: rng.int(82, 100),
        qtcMs: rng.int(395, 430),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'sinus_brady':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(39, 54),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(148, 188),
        qrsMs: rng.int(84, 100),
        qtcMs: rng.int(395, 430),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'sinus_tachy':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(110, 144),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(132, 168),
        qrsMs: rng.int(80, 96),
        qtcMs: rng.int(400, 435),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'afib':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(88, 132),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: null,
        qrsMs: rng.int(82, 100),
        qtcMs: rng.int(400, 430),
        rhythmRegular: false,
        isSinus: false,
        pWavePresent: false,
        noiseLevel,
      };
    case 'aflutter': {
      const ratio = rng.pick([3, 4] as const);
      return {
        seed,
        conditionId,
        heartRateBpm: Math.round(300 / ratio),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: null,
        qrsMs: rng.int(82, 98),
        qtcMs: rng.int(400, 430),
        rhythmRegular: true,
        isSinus: false,
        pWavePresent: false,
        flutterRatio: ratio,
        noiseLevel,
      };
    }
    case 'vtach':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(158, 186),
        axisDeg: pickAxisAngle(rng, rng.pick(['extreme', 'lad'])),
        prMs: null,
        qrsMs: rng.int(156, 182),
        qtcMs: rng.int(430, 465),
        rhythmRegular: true,
        isSinus: false,
        pWavePresent: false,
        noiseLevel,
      };
    case 'av_block_1':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(62, 86),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(240, 315),
        qrsMs: rng.int(84, 102),
        qtcMs: rng.int(400, 430),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'av_block_2_mobitz1':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(58, 72),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: null,
        qrsMs: rng.int(84, 100),
        qtcMs: rng.int(400, 430),
        rhythmRegular: false,
        isSinus: false,
        pWavePresent: true,
        noiseLevel,
      };
    case 'av_block_2_mobitz2':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(48, 66),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(154, 180),
        qrsMs: rng.int(92, 114),
        qtcMs: rng.int(400, 430),
        rhythmRegular: false,
        isSinus: false,
        pWavePresent: true,
        noiseLevel,
      };
    case 'av_block_3':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(34, 43),
        axisDeg: pickAxisAngle(rng, 'lad'),
        prMs: null,
        qrsMs: rng.int(134, 152),
        qtcMs: rng.int(415, 445),
        rhythmRegular: true,
        isSinus: false,
        pWavePresent: true,
        noiseLevel,
      };
    case 'wpw':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(68, 92),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(88, 108),
        qrsMs: rng.int(124, 142),
        qtcMs: rng.int(400, 430),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'rbbb':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(64, 92),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(148, 186),
        qrsMs: rng.int(136, 158),
        qtcMs: rng.int(405, 435),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'lbbb':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(64, 90),
        axisDeg: rng.int(-58, -12),
        prMs: rng.int(152, 190),
        qrsMs: rng.int(142, 166),
        qtcMs: rng.int(415, 445),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'lvh':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(64, 92),
        axisDeg: rng.int(-45, 5),
        prMs: rng.int(148, 184),
        qrsMs: rng.int(94, 112),
        qtcMs: rng.int(405, 438),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'stemi_inferior':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(60, 92),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(148, 186),
        qrsMs: rng.int(86, 104),
        qtcMs: rng.int(405, 440),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'stemi_anterior':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(72, 106),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(145, 180),
        qrsMs: rng.int(86, 106),
        qtcMs: rng.int(410, 445),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'stemi_lateral':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(66, 98),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(146, 182),
        qrsMs: rng.int(86, 104),
        qtcMs: rng.int(405, 440),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'pericarditis':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(82, 114),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(144, 178),
        qrsMs: rng.int(84, 98),
        qtcMs: rng.int(400, 430),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'nstemi_ischemia':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(70, 104),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(148, 184),
        qrsMs: rng.int(86, 102),
        qtcMs: rng.int(410, 445),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'hyperkalemia':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(60, 88),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(165, 198),
        qrsMs: rng.int(116, 132),
        qtcMs: rng.int(375, 405),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
    case 'long_qt':
      return {
        seed,
        conditionId,
        heartRateBpm: rng.int(58, 78),
        axisDeg: pickAxisAngle(rng, 'normal'),
        prMs: rng.int(146, 184),
        qrsMs: rng.int(86, 102),
        qtcMs: rng.int(525, 575),
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel,
      };
  }
}

export function generateRepresentativeCase(conditionId: ConditionId, seed: number, noiseLevel = 0): EcgRecording {
  const params = buildParamsForCondition(conditionId, seed, noiseLevel);
  return synthesizeEcg(params);
}

/**
 * Generates endless randomized cases specifically calibrated for Stage 2
 * (Rate, Rhythm, PR Interval, QRS Duration, and Cardiac Axis).
 */
export function generateFundamentalsCase(
  focus: FundamentalsFocus,
  seed: number,
  noiseLevel = 0
): EcgRecording {
  const rng = createPrng(seed);

  // Pick a non-sinus rhythm ~25% of the time in 'all' or 'rhythm' focus
  const useNonSinus =
    (focus === 'all' && rng.next() < 0.24) || (focus === 'rhythm' && rng.next() < 0.45);

  if (useNonSinus) {
    const cond = rng.pick(['afib', 'av_block_2_mobitz1'] as const);
    return synthesizeEcg(buildParamsForCondition(cond, seed, noiseLevel));
  }

  // Rate selection
  const rateRoll = rng.next();
  let heartRateBpm: number;
  if (rateRoll < 0.30) {
    heartRateBpm = rng.int(40, 55); // Bradycardia
  } else if (rateRoll < 0.68) {
    heartRateBpm = rng.int(64, 94); // Normal
  } else {
    heartRateBpm = rng.int(108, 142); // Tachycardia
  }

  // PR selection
  let prMs: number;
  const prRoll = rng.next();
  if (focus === 'pr') {
    if (prRoll < 0.32) prMs = rng.int(90, 108); // Short (WPW)
    else if (prRoll < 0.64) prMs = rng.int(140, 185); // Normal
    else prMs = rng.int(232, 315); // Prolonged (1st-degree block)
  } else if (focus === 'all') {
    if (prRoll < 0.16) prMs = rng.int(90, 108);
    else if (prRoll < 0.68) prMs = rng.int(140, 185);
    else prMs = rng.int(232, 310);
  } else {
    prMs = rng.int(142, 184);
  }

  // Ensure at very high heart rates (>125) PR isn't so long it collides with the previous T wave
  if (heartRateBpm > 120 && prMs > 220) {
    heartRateBpm = rng.int(66, 94);
  }

  // QRS duration & morphology selection
  let qrsMs: number;
  let conditionId: ConditionId = 'normal_sinus';
  const qrsRoll = rng.next();
  if (prMs < 120) {
    conditionId = 'wpw';
    qrsMs = rng.int(124, 142);
  } else if (focus === 'qrs') {
    if (qrsRoll < 0.5) {
      qrsMs = rng.int(80, 104);
    } else {
      conditionId = rng.pick(['rbbb', 'lbbb'] as const);
      qrsMs = rng.int(134, 162);
    }
  } else if (focus === 'all' && qrsRoll < 0.34) {
    conditionId = rng.pick(['rbbb', 'lbbb'] as const);
    qrsMs = rng.int(134, 162);
  } else {
    qrsMs = rng.int(80, 104);
  }

  if (conditionId === 'normal_sinus') {
    if (prMs > 200) conditionId = 'av_block_1';
    else if (heartRateBpm < 60) conditionId = 'sinus_brady';
    else if (heartRateBpm > 100) conditionId = 'sinus_tachy';
  }

  // Axis selection
  let axisCategory: AxisCategory = 'normal';
  if (focus === 'axis') {
    axisCategory = rng.pick(['normal', 'lad', 'rad', 'extreme'] as const);
  } else if (focus === 'all') {
    const r = rng.next();
    if (r < 0.44) axisCategory = 'normal';
    else if (r < 0.72) axisCategory = 'lad';
    else if (r < 0.92) axisCategory = 'rad';
    else axisCategory = 'extreme';
  }
  const axisDeg = pickAxisAngle(rng, axisCategory);

  return synthesizeEcg({
    seed,
    conditionId,
    heartRateBpm,
    axisDeg,
    prMs,
    qrsMs,
    qtcMs: rng.int(395, 430),
    rhythmRegular: true,
    isSinus: true,
    pWavePresent: true,
    noiseLevel,
  });
}

export function generateAbnormalityChallengeCase(
  enabledChapters: AbnormalityChapter[],
  includeNormal: boolean,
  seed: number,
  noiseLevel = 0.08
): EcgRecording {
  const rng = createPrng(seed);

  const pool: ConditionId[] = (Object.keys(CONDITION_CATALOG) as ConditionId[]).filter((id) => {
    if (id === 'normal_sinus') return false;
    return enabledChapters.includes(CONDITION_CATALOG[id].chapter);
  });

  if (pool.length === 0) {
    return generateRepresentativeCase('normal_sinus', seed, noiseLevel);
  }

  if (includeNormal && rng.next() < 0.18) {
    return generateRepresentativeCase('normal_sinus', seed, noiseLevel);
  }

  const chosen = rng.pick(pool);
  return synthesizeEcg(buildParamsForCondition(chosen, seed, noiseLevel));
}
