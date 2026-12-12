import { CONDITION_CATALOG } from './catalog';
import { createPrng } from './prng';
import {
  ALL_LEADS,
  AxisCategory,
  BeatTimestamp,
  ConditionId,
  EcgGroundTruth,
  EcgRecording,
  EcgSynthesisParams,
  LeadName,
  PrCategory,
  QrsCategory,
  RateCategory,
} from './types';

export const SAMPLE_RATE_HZ = 500;
export const DEFAULT_DURATION_SEC = 10;

const DEG_TO_RAD = Math.PI / 180;
const SQRT3_2 = Math.sqrt(3) / 2;

function asymGauss(dt: number, sigmaL: number, sigmaR: number): number {
  const sigma = dt < 0 ? sigmaL : sigmaR;
  if (sigma <= 1e-6) return 0;
  const x = dt / sigma;
  return Math.exp(-0.5 * x * x);
}

export function classifyRate(bpm: number): RateCategory {
  if (bpm < 60) return 'bradycardia';
  if (bpm > 100) return 'tachycardia';
  return 'normal';
}

export function classifyAxis(axisDeg: number): AxisCategory {
  let a = ((axisDeg + 180) % 360 + 360) % 360 - 180;
  if (a >= -30 && a <= 90) return 'normal';
  if (a < -30 && a >= -90) return 'lad';
  if (a > 90 && a <= 180) return 'rad';
  return 'extreme';
}

export function classifyPr(prMs: number | null): PrCategory {
  if (prMs === null) return 'absent_or_variable';
  if (prMs < 120) return 'short';
  if (prMs > 200) return 'prolonged';
  return 'normal';
}

export function classifyQrs(qrsMs: number): QrsCategory {
  return qrsMs >= 120 ? 'wide' : 'narrow';
}

interface PrecordialWeights {
  p: number;
  q: number;
  r: number;
  s: number;
  rPrime: number;
  rNotch: number;
  t: number;
  st: number;
  prShift: number;
}

function getBasePrecordialWeights(conditionId: ConditionId): Record<'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6', PrecordialWeights> {
  const base: Record<'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6', PrecordialWeights> = {
    V1: { p: 0.04, q: 0, r: 0.22, s: -0.95, rPrime: 0, rNotch: 0, t: -0.06, st: 0, prShift: 0 },
    V2: { p: 0.06, q: 0, r: 0.42, s: -1.12, rPrime: 0, rNotch: 0, t: 0.22, st: 0, prShift: 0 },
    V3: { p: 0.07, q: -0.02, r: 0.78, s: -0.72, rPrime: 0, rNotch: 0, t: 0.30, st: 0, prShift: 0 },
    V4: { p: 0.08, q: -0.06, r: 1.18, s: -0.40, rPrime: 0, rNotch: 0, t: 0.32, st: 0, prShift: 0 },
    V5: { p: 0.08, q: -0.09, r: 1.32, s: -0.18, rPrime: 0, rNotch: 0, t: 0.28, st: 0, prShift: 0 },
    V6: { p: 0.07, q: -0.08, r: 1.10, s: -0.06, rPrime: 0, rNotch: 0, t: 0.22, st: 0, prShift: 0 },
  };

  if (conditionId === 'rbbb') {
    base.V1 = { p: 0.04, q: 0, r: 0.34, s: -0.32, rPrime: 0.96, rNotch: 0, t: -0.26, st: -0.04, prShift: 0 };
    base.V2 = { p: 0.06, q: 0, r: 0.46, s: -0.40, rPrime: 0.72, rNotch: 0, t: -0.20, st: -0.03, prShift: 0 };
    base.V3 = { p: 0.07, q: 0, r: 0.85, s: -0.45, rPrime: 0.16, rNotch: 0, t: 0.14, st: 0, prShift: 0 };
    base.V4 = { p: 0.08, q: -0.04, r: 1.15, s: -0.42, rPrime: 0, rNotch: 0, t: 0.25, st: 0, prShift: 0 };
    base.V5 = { p: 0.08, q: -0.06, r: 1.18, s: -0.50, rPrime: 0, rNotch: 0, t: 0.24, st: 0, prShift: 0 };
    base.V6 = { p: 0.07, q: -0.05, r: 1.00, s: -0.54, rPrime: 0, rNotch: 0, t: 0.22, st: 0, prShift: 0 };
  } else if (conditionId === 'lbbb') {
    base.V1 = { p: 0.04, q: 0, r: 0.06, s: -1.52, rPrime: 0, rNotch: 0, t: 0.28, st: 0.14, prShift: 0 };
    base.V2 = { p: 0.06, q: 0, r: 0.10, s: -1.70, rPrime: 0, rNotch: 0, t: 0.30, st: 0.15, prShift: 0 };
    base.V3 = { p: 0.07, q: 0, r: 0.24, s: -1.18, rPrime: 0, rNotch: 0, t: 0.20, st: 0.08, prShift: 0 };
    base.V4 = { p: 0.08, q: 0, r: 0.72, s: -0.45, rPrime: 0, rNotch: 0.32, t: -0.06, st: -0.04, prShift: 0 };
    base.V5 = { p: 0.08, q: 0, r: 1.12, s: -0.08, rPrime: 0, rNotch: 0.92, t: -0.24, st: -0.10, prShift: 0 };
    base.V6 = { p: 0.07, q: 0, r: 1.18, s: -0.04, rPrime: 0, rNotch: 1.02, t: -0.28, st: -0.12, prShift: 0 };
  } else if (conditionId === 'lvh') {
    base.V1 = { p: 0.04, q: 0, r: 0.12, s: -2.18, rPrime: 0, rNotch: 0, t: 0.14, st: 0.06, prShift: 0 };
    base.V2 = { p: 0.06, q: 0, r: 0.22, s: -2.05, rPrime: 0, rNotch: 0, t: 0.22, st: 0.05, prShift: 0 };
    base.V3 = { p: 0.07, q: 0, r: 0.86, s: -1.08, rPrime: 0, rNotch: 0, t: 0.18, st: 0, prShift: 0 };
    base.V4 = { p: 0.08, q: -0.06, r: 1.68, s: -0.42, rPrime: 0, rNotch: 0, t: 0.04, st: -0.05, prShift: 0 };
    base.V5 = { p: 0.08, q: -0.10, r: 2.45, s: -0.14, rPrime: 0, rNotch: 0, t: -0.24, st: -0.12, prShift: 0 };
    base.V6 = { p: 0.07, q: -0.08, r: 2.18, s: -0.08, rPrime: 0, rNotch: 0, t: -0.22, st: -0.11, prShift: 0 };
  } else if (conditionId === 'vtach') {
    base.V1 = { p: 0, q: 0, r: 1.05, s: -0.15, rPrime: 0, rNotch: 0.45, t: -0.32, st: -0.10, prShift: 0 };
    base.V2 = { p: 0, q: 0, r: 1.25, s: -0.15, rPrime: 0, rNotch: 0.50, t: -0.36, st: -0.12, prShift: 0 };
    base.V3 = { p: 0, q: 0, r: 1.35, s: -0.10, rPrime: 0, rNotch: 0.52, t: -0.38, st: -0.12, prShift: 0 };
    base.V4 = { p: 0, q: 0, r: 1.30, s: -0.10, rPrime: 0, rNotch: 0.48, t: -0.36, st: -0.10, prShift: 0 };
    base.V5 = { p: 0, q: 0, r: 1.18, s: -0.08, rPrime: 0, rNotch: 0.44, t: -0.32, st: -0.08, prShift: 0 };
    base.V6 = { p: 0, q: 0, r: 1.02, s: -0.08, rPrime: 0, rNotch: 0.38, t: -0.28, st: -0.08, prShift: 0 };
  } else if (conditionId === 'stemi_anterior') {
    base.V1.st = 0.22;
    base.V2.st = 0.36;
    base.V3.st = 0.40;
    base.V4.st = 0.32;
    base.V5.st = 0.08;
    base.V2.t = 0.42;
    base.V3.t = 0.46;
    base.V4.t = 0.40;
  } else if (conditionId === 'stemi_lateral') {
    base.V5.st = 0.25;
    base.V6.st = 0.29;
    base.V4.st = 0.08;
    base.V5.t = 0.36;
    base.V6.t = 0.34;
  } else if (conditionId === 'pericarditis') {
    base.V1.st = -0.04;
    base.V1.prShift = 0.03;
    base.V2.st = 0.17;
    base.V3.st = 0.20;
    base.V4.st = 0.22;
    base.V5.st = 0.20;
    base.V6.st = 0.18;
    base.V2.prShift = -0.06;
    base.V3.prShift = -0.07;
    base.V4.prShift = -0.08;
    base.V5.prShift = -0.07;
    base.V6.prShift = -0.06;
  } else if (conditionId === 'nstemi_ischemia') {
    base.V3.st = -0.17;
    base.V4.st = -0.22;
    base.V5.st = -0.21;
    base.V6.st = -0.17;
    base.V3.t = -0.14;
    base.V4.t = -0.20;
    base.V5.t = -0.18;
    base.V6.t = -0.15;
  } else if (conditionId === 'hyperkalemia') {
    base.V1.p = 0.015;
    base.V2.p = 0.025;
    base.V3.p = 0.03;
    base.V4.p = 0.03;
    base.V5.p = 0.03;
    base.V6.p = 0.025;
    base.V2.t = 0.78;
    base.V3.t = 0.96;
    base.V4.t = 0.92;
    base.V5.t = 0.72;
    base.V6.t = 0.50;
  }

  return base;
}

interface BeatEvent {
  pOnsetSec: number | null;
  pPeakSec: number | null;
  qrsOnsetSec: number | null;
  rPeakSec: number | null;
  jPointSec: number | null;
  tPeakSec: number | null;
  tEndSec: number | null;
  prMs: number | null;
  qrsMs: number | null;
  qtMs: number | null;
  conducted: boolean;
  isEscape?: boolean;
}

function buildBeatSchedule(
  params: EcgSynthesisParams,
  durationSec: number,
  rng: ReturnType<typeof createPrng>
): { events: BeatTimestamp[]; internalEvents: BeatEvent[]; rrIntervalsSec: number[]; realizedHr: number } {
  const { conditionId, heartRateBpm, qrsMs, qtcMs } = params;
  const qrsSec = qrsMs / 1000;
  const meanRr = 60 / heartRateBpm;
  const internalEvents: BeatEvent[] = [];
  const rrIntervalsSec: number[] = [];

  if (conditionId === 'av_block_2_mobitz1') {
    // 4:3 Wenckebach cycle: PR = 155, 225, 305, then dropped
    const ppSec = rng.range(0.68, 0.78);
    const prCycleMs = [155, 225, 305, null] as const;
    let pStart = 0.35;
    let idx = 0;
    const qrsStarts: number[] = [];
    while (pStart < durationSec - 0.18) {
      const prThis = prCycleMs[idx % prCycleMs.length];
      if (prThis === null) {
        internalEvents.push({
          pOnsetSec: pStart,
          pPeakSec: pStart + 0.045,
          qrsOnsetSec: null,
          rPeakSec: null,
          jPointSec: null,
          tPeakSec: null,
          tEndSec: null,
          prMs: null,
          qrsMs: null,
          qtMs: null,
          conducted: false,
        });
      } else {
        const prSec = prThis / 1000;
        const qrsStart = pStart + prSec;
        const qtSec = (qtcMs / 1000) * Math.sqrt(ppSec);
        const jPoint = qrsStart + qrsSec;
        const jtDur = Math.max(0.14, qtSec - qrsSec);
        internalEvents.push({
          pOnsetSec: pStart,
          pPeakSec: pStart + 0.045,
          qrsOnsetSec: qrsStart,
          rPeakSec: qrsStart + qrsSec * 0.45,
          jPointSec: jPoint,
          tPeakSec: jPoint + jtDur * 0.58,
          tEndSec: qrsStart + qtSec,
          prMs: prThis,
          qrsMs,
          qtMs: Math.round(qtSec * 1000),
          conducted: true,
        });
        qrsStarts.push(qrsStart);
      }
      pStart += ppSec;
      idx++;
    }
    for (let i = 1; i < qrsStarts.length; i++) rrIntervalsSec.push(qrsStarts[i] - qrsStarts[i - 1]);
    const realizedHr = Math.round((qrsStarts.length / durationSec) * 60);
    return {
      events: internalEvents.map(({ isEscape: _e, qtMs: _q, ...rest }) => rest),
      internalEvents,
      rrIntervalsSec,
      realizedHr,
    };
  }

  if (conditionId === 'av_block_2_mobitz2') {
    const ppSec = rng.range(0.68, 0.78);
    const fixedPr = params.prMs ?? 165;
    const prSec = fixedPr / 1000;
    const dropEvery = 3; // 3:2 or 4:3 drop
    let pStart = 0.35;
    let idx = 0;
    const qrsStarts: number[] = [];
    while (pStart < durationSec - 0.18) {
      const dropped = idx % dropEvery === dropEvery - 1;
      if (dropped) {
        internalEvents.push({
          pOnsetSec: pStart,
          pPeakSec: pStart + 0.045,
          qrsOnsetSec: null,
          rPeakSec: null,
          jPointSec: null,
          tPeakSec: null,
          tEndSec: null,
          prMs: null,
          qrsMs: null,
          qtMs: null,
          conducted: false,
        });
      } else {
        const qrsStart = pStart + prSec;
        const qtSec = (qtcMs / 1000) * Math.sqrt(ppSec);
        const jPoint = qrsStart + qrsSec;
        const jtDur = Math.max(0.14, qtSec - qrsSec);
        internalEvents.push({
          pOnsetSec: pStart,
          pPeakSec: pStart + 0.045,
          qrsOnsetSec: qrsStart,
          rPeakSec: qrsStart + qrsSec * 0.45,
          jPointSec: jPoint,
          tPeakSec: jPoint + jtDur * 0.58,
          tEndSec: qrsStart + qtSec,
          prMs: fixedPr,
          qrsMs,
          qtMs: Math.round(qtSec * 1000),
          conducted: true,
        });
        qrsStarts.push(qrsStart);
      }
      pStart += ppSec;
      idx++;
    }
    for (let i = 1; i < qrsStarts.length; i++) rrIntervalsSec.push(qrsStarts[i] - qrsStarts[i - 1]);
    const realizedHr = Math.round((qrsStarts.length / durationSec) * 60);
    return {
      events: internalEvents.map(({ isEscape: _e, qtMs: _q, ...rest }) => rest),
      internalEvents,
      rrIntervalsSec,
      realizedHr,
    };
  }

  if (conditionId === 'av_block_3') {
    // Independent atrial P waves (~82 bpm) and ventricular escape (~38 bpm)
    const ppSec = rng.range(0.68, 0.76);
    const vvSec = 60 / heartRateBpm;
    let pStart = 0.25;
    while (pStart < durationSec - 0.14) {
      internalEvents.push({
        pOnsetSec: pStart,
        pPeakSec: pStart + 0.045,
        qrsOnsetSec: null,
        rPeakSec: null,
        jPointSec: null,
        tPeakSec: null,
        tEndSec: null,
        prMs: null,
        qrsMs: null,
        qtMs: null,
        conducted: false,
      });
      pStart += ppSec;
    }
    let vStart = 0.48;
    const qrsStarts: number[] = [];
    while (vStart < durationSec - 0.35) {
      const qtSec = (qtcMs / 1000) * Math.sqrt(Math.min(1.3, vvSec));
      const jPoint = vStart + qrsSec;
      const jtDur = Math.max(0.18, qtSec - qrsSec);
      internalEvents.push({
        pOnsetSec: null,
        pPeakSec: null,
        qrsOnsetSec: vStart,
        rPeakSec: vStart + qrsSec * 0.45,
        jPointSec: jPoint,
        tPeakSec: jPoint + jtDur * 0.58,
        tEndSec: vStart + qtSec,
        prMs: null,
        qrsMs,
        qtMs: Math.round(qtSec * 1000),
        conducted: true,
        isEscape: true,
      });
      qrsStarts.push(vStart);
      vStart += vvSec;
    }
    internalEvents.sort((a, b) => (a.qrsOnsetSec ?? a.pOnsetSec ?? 0) - (b.qrsOnsetSec ?? b.pOnsetSec ?? 0));
    for (let i = 1; i < qrsStarts.length; i++) rrIntervalsSec.push(qrsStarts[i] - qrsStarts[i - 1]);
    return {
      events: internalEvents.map(({ isEscape: _e, qtMs: _q, ...rest }) => rest),
      internalEvents,
      rrIntervalsSec,
      realizedHr: Math.round(heartRateBpm),
    };
  }

  // Regular, AFib, Flutter, VTach
  const firstQrs = params.prMs !== null ? Math.max(0.32, params.prMs / 1000 + 0.16) : 0.36;
  let cursor = firstQrs;
  const qrsStarts: number[] = [];

  if (conditionId === 'afib') {
    const multipliers = [0.62, 1.38, 0.78, 1.15, 0.56, 1.48, 0.85, 0.68, 1.32, 0.92, 0.58, 1.42];
    const startPhase = rng.int(0, multipliers.length - 1);
    let step = 0;
    while (cursor < durationSec - 0.32) {
      qrsStarts.push(cursor);
      const mult = multipliers[(startPhase + step) % multipliers.length] * rng.range(0.92, 1.08);
      const nextRr = Math.max(0.36, Math.min(1.32, meanRr * mult));
      cursor += nextRr;
      step++;
    }
  } else {
    while (cursor < durationSec - 0.32) {
      qrsStarts.push(cursor);
      const jitter = params.noiseLevel && params.noiseLevel > 0 ? rng.range(-0.006, 0.006) : 0;
      cursor += meanRr + jitter;
    }
  }

  for (let i = 1; i < qrsStarts.length; i++) {
    rrIntervalsSec.push(qrsStarts[i] - qrsStarts[i - 1]);
  }

  const avgRr =
    rrIntervalsSec.length > 0
      ? rrIntervalsSec.reduce((a, b) => a + b, 0) / rrIntervalsSec.length
      : meanRr;
  const realizedHr = conditionId === 'afib' ? Math.round(60 / avgRr) : Math.round(heartRateBpm);

  for (const qStart of qrsStarts) {
    const prMs = params.pWavePresent && params.prMs !== null ? params.prMs : null;
    const pOnsetSec = prMs !== null ? qStart - prMs / 1000 : null;
    const pPeakSec = pOnsetSec !== null ? pOnsetSec + 0.045 : null;
    const qtSec = (qtcMs / 1000) * Math.sqrt(Math.min(1.25, avgRr));
    const jPoint = qStart + qrsSec;
    const jtDur = Math.max(0.14, qtSec - qrsSec);

    internalEvents.push({
      pOnsetSec,
      pPeakSec,
      qrsOnsetSec: qStart,
      rPeakSec: qStart + qrsSec * 0.45,
      jPointSec: jPoint,
      tPeakSec: jPoint + jtDur * 0.58,
      tEndSec: qStart + qtSec,
      prMs,
      qrsMs,
      qtMs: Math.round(qtSec * 1000),
      conducted: true,
    });
  }

  return {
    events: internalEvents.map(({ isEscape: _e, qtMs: _q, ...rest }) => rest),
    internalEvents,
    rrIntervalsSec,
    realizedHr,
  };
}

/**
 * Generates a realistic 12-lead ECG mathematically using a 2D frontal dipole
 * (enforcing Einthoven's Law and Goldberger equations) + anatomically anchored
 * precordial leads (V1-V6).
 */
export function synthesizeEcg(params: EcgSynthesisParams): EcgRecording {
  const durationSec = params.durationSec ?? DEFAULT_DURATION_SEC;
  const numSamples = Math.round(durationSec * SAMPLE_RATE_HZ);
  const rng = createPrng(params.seed);

  const { events, internalEvents, rrIntervalsSec, realizedHr } = buildBeatSchedule(
    params,
    durationSec,
    rng
  );

  const conditionId = params.conditionId;
  const meta = CONDITION_CATALOG[conditionId];
  const vScale = params.qrsVoltageScale ?? 1.0;

  // Frontal 2D dipole buffers (mV)
  const dx = new Float32Array(numSamples);
  const dy = new Float32Array(numSamples);

  // Precordial buffers (mV)
  const precordial: Record<'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6', Float32Array> = {
    V1: new Float32Array(numSamples),
    V2: new Float32Array(numSamples),
    V3: new Float32Array(numSamples),
    V4: new Float32Array(numSamples),
    V5: new Float32Array(numSamples),
    V6: new Float32Array(numSamples),
  };

  const pAxisRad = 55 * DEG_TO_RAD;
  const qrsAxisRad = params.axisDeg * DEG_TO_RAD;
  const qAxisRad = (params.axisDeg + 152) * DEG_TO_RAD;
  const sAxisRad = (params.axisDeg + 174) * DEG_TO_RAD;

  // T wave concordance: normally within ~15 deg of QRS axis; discordant in LBBB/LVH/VTach
  const isDiscordantT = conditionId === 'lbbb' || conditionId === 'lvh' || conditionId === 'vtach';
  const tAxisRad = isDiscordantT ? (params.axisDeg + 180) * DEG_TO_RAD : qrsAxisRad;

  // Frontal ST injury vector (preserves Einthoven's Law while creating authentic STEMI territories!)
  let frontalStMag = 0;
  let frontalStAngleRad = 0;
  let frontalStConcave = false;
  let frontalPrMag = 0;
  let frontalPrAngleRad = 55 * DEG_TO_RAD;

  if (conditionId === 'stemi_inferior') {
    frontalStMag = 0.34;
    frontalStAngleRad = 108 * DEG_TO_RAD; // Elevates II, III, aVF; depresses I & aVL
  } else if (conditionId === 'stemi_anterior') {
    frontalStMag = 0.14;
    frontalStAngleRad = -80 * DEG_TO_RAD; // Mild reciprocal depression in II, III, aVF
  } else if (conditionId === 'stemi_lateral') {
    frontalStMag = 0.32;
    frontalStAngleRad = -22 * DEG_TO_RAD; // Elevates I & aVL; depresses III & aVF
  } else if (conditionId === 'pericarditis') {
    frontalStMag = 0.22;
    frontalStAngleRad = 52 * DEG_TO_RAD; // Diffuse STE in I, II, III, aVF; STD in aVR
    frontalStConcave = true;
    frontalPrMag = -0.08; // PR depression in I, II, aVF; PR elevation in aVR
  } else if (conditionId === 'nstemi_ischemia') {
    frontalStMag = 0.18;
    frontalStAngleRad = -145 * DEG_TO_RAD; // Depression in I, II, aVF
  } else if (conditionId === 'lvh') {
    frontalStMag = 0.12;
    frontalStAngleRad = (params.axisDeg + 180) * DEG_TO_RAD; // Strain opposite QRS
  } else if (conditionId === 'lbbb') {
    frontalStMag = 0.11;
    frontalStAngleRad = (params.axisDeg + 180) * DEG_TO_RAD;
  }

  const pWeights = getBasePrecordialWeights(conditionId);
  const pAmp = conditionId === 'hyperkalemia' ? 0.055 : 0.14;

  // Render atrial baseline for AFib / AFlutter
  if (conditionId === 'afib') {
    const freqs = [5.1, 5.9, 6.6, 7.3, 8.1, 8.8];
    const phases = freqs.map(() => rng.range(0, Math.PI * 2));
    for (let n = 0; n < numSamples; n++) {
      const t = n / SAMPLE_RATE_HZ;
      let f = 0;
      for (let k = 0; k < freqs.length; k++) {
        f += Math.sin(2 * Math.PI * freqs[k] * t + phases[k]);
      }
      const wave = (f / freqs.length) * 0.075;
      dx[n] += wave * 0.45;
      dy[n] += wave * 0.9;
      precordial.V1[n] += wave * 1.35;
      precordial.V2[n] += wave * 0.65;
    }
  } else if (conditionId === 'aflutter') {
    // Classic 300 bpm (5.0 Hz) asymmetric sawtooth F-waves (negative in II/III/aVF, upright spikes in V1)
    const fFreq = 5.0;
    const phase0 = 0.15;
    for (let n = 0; n < numSamples; n++) {
      const t = n / SAMPLE_RATE_HZ;
      const cyc = ((t * fFreq + phase0) % 1 + 1) % 1;
      // Asymmetric sawtooth: quick drop then steady upward ramp -> negative sawtooth in inferior leads
      const saw = cyc < 0.22 ? 0.09 - (cyc / 0.22) * 0.22 : -0.13 + ((cyc - 0.22) / 0.78) * 0.22;
      const v1Spike = asymGauss(cyc - 0.16, 0.06, 0.09) * 0.14 - 0.04;
      dy[n] += saw;
      dx[n] += saw * 0.22;
      precordial.V1[n] += v1Spike;
      precordial.V2[n] += v1Spike * 0.45;
    }
  }

  // Render discrete P waves, QRS complexes, ST segments, and T waves
  for (const ev of internalEvents) {
    // 1. P wave (if present)
    if (ev.pPeakSec !== null) {
      const pCenter = ev.pPeakSec;
      const pSigL = conditionId === 'hyperkalemia' ? 0.028 : 0.021;
      const pSigR = conditionId === 'hyperkalemia' ? 0.028 : 0.023;
      const i0 = Math.max(0, Math.floor((pCenter - 0.1) * SAMPLE_RATE_HZ));
      const i1 = Math.min(numSamples - 1, Math.ceil((pCenter + 0.12) * SAMPLE_RATE_HZ));
      for (let n = i0; n <= i1; n++) {
        const t = n / SAMPLE_RATE_HZ;
        const pVal = asymGauss(t - pCenter, pSigL, pSigR);
        dx[n] += pAmp * Math.cos(pAxisRad) * pVal;
        dy[n] += pAmp * Math.sin(pAxisRad) * pVal;
        precordial.V1[n] += pWeights.V1.p * pVal;
        precordial.V2[n] += pWeights.V2.p * pVal;
        precordial.V3[n] += pWeights.V3.p * pVal;
        precordial.V4[n] += pWeights.V4.p * pVal;
        precordial.V5[n] += pWeights.V5.p * pVal;
        precordial.V6[n] += pWeights.V6.p * pVal;
      }

      // Pericarditis PR-segment depression
      if (frontalPrMag !== 0 && ev.qrsOnsetSec !== null) {
        const prMid = (pCenter + 0.03 + ev.qrsOnsetSec) * 0.5;
        const j0 = Math.max(0, Math.floor((pCenter + 0.01) * SAMPLE_RATE_HZ));
        const j1 = Math.min(numSamples - 1, Math.ceil(ev.qrsOnsetSec * SAMPLE_RATE_HZ));
        for (let n = j0; n <= j1; n++) {
          const t = n / SAMPLE_RATE_HZ;
          const env = asymGauss(t - prMid, 0.032, 0.026);
          dx[n] += frontalPrMag * Math.cos(frontalPrAngleRad) * env;
          dy[n] += frontalPrMag * Math.sin(frontalPrAngleRad) * env;
          precordial.V1[n] += pWeights.V1.prShift * env;
          precordial.V2[n] += pWeights.V2.prShift * env;
          precordial.V3[n] += pWeights.V3.prShift * env;
          precordial.V4[n] += pWeights.V4.prShift * env;
          precordial.V5[n] += pWeights.V5.prShift * env;
          precordial.V6[n] += pWeights.V6.prShift * env;
        }
      }
    }

    // 2. QRS, ST, and T (for conducted/escape beats)
    if (ev.conducted && ev.qrsOnsetSec !== null && ev.jPointSec !== null && ev.tPeakSec !== null && ev.tEndSec !== null) {
      const qStart = ev.qrsOnsetSec;
      const qDur = (ev.qrsMs ?? 90) / 1000;
      const jPt = ev.jPointSec;
      const tPk = ev.tPeakSec;
      const tEnd = ev.tEndSec;
      const jtDur = Math.max(0.14, tEnd - jPt);

      const i0 = Math.max(0, Math.floor((qStart - 0.02) * SAMPLE_RATE_HZ));
      const i1 = Math.min(numSamples - 1, Math.ceil((tEnd + 0.14) * SAMPLE_RATE_HZ));

      const rScale = (conditionId === 'lvh' ? 1.55 : 1.15) * vScale;
      const qScale = (conditionId === 'lbbb' || conditionId === 'wpw' || conditionId === 'vtach' ? 0 : 0.11) * vScale;
      const sScale = (conditionId === 'rbbb' ? 0.56 : 0.25) * vScale;

      const qCenter = qStart + qDur * 0.16;
      const rCenter =
        conditionId === 'wpw'
          ? qStart + qDur * 0.58
          : conditionId === 'lbbb'
            ? qStart + qDur * 0.36
            : conditionId === 'rbbb'
              ? qStart + qDur * 0.40
              : qStart + qDur * 0.44;
      const sCenter = conditionId === 'rbbb' ? qStart + qDur * 0.72 : qStart + qDur * 0.78;
      const notchCenter = qStart + qDur * 0.68;

      const qSig = qDur * 0.065;
      const rSigL = conditionId === 'wpw' ? qDur * 0.16 : conditionId === 'lbbb' || conditionId === 'vtach' ? qDur * 0.13 : qDur * 0.10;
      const rSigR = conditionId === 'lbbb' || conditionId === 'vtach' ? qDur * 0.15 : qDur * 0.10;
      const sSigL = conditionId === 'rbbb' ? qDur * 0.11 : qDur * 0.085;
      const sSigR = conditionId === 'rbbb' ? qDur * 0.13 : qDur * 0.085;

      const tSigL = conditionId === 'hyperkalemia' ? jtDur * 0.10 : jtDur * 0.23;
      const tSigR = conditionId === 'hyperkalemia' ? jtDur * 0.10 : jtDur * 0.16;
      const tBaseAmp =
        conditionId === 'hyperkalemia'
          ? 0.52
          : conditionId === 'nstemi_ischemia'
            ? -0.22
            : conditionId === 'lvh' || conditionId === 'lbbb'
              ? 0.26
              : conditionId === 'vtach'
                ? 0.34
                : 0.28;

      for (let n = i0; n <= i1; n++) {
        const t = n / SAMPLE_RATE_HZ;

        const qVal = qScale > 0 ? asymGauss(t - qCenter, qSig, qSig) : 0;
        const rVal = asymGauss(t - rCenter, rSigL, rSigR);
        const sVal = asymGauss(t - sCenter, sSigL, sSigR);
        const notchVal =
          conditionId === 'lbbb' || conditionId === 'vtach'
            ? asymGauss(t - notchCenter, qDur * 0.12, qDur * 0.12)
            : 0;
        const deltaVal =
          conditionId === 'wpw'
            ? asymGauss(t - (qStart + qDur * 0.25), qDur * 0.14, qDur * 0.13) * 0.38
            : 0;

        // Frontal QRS vector
        let fQrsX =
          qScale * Math.cos(qAxisRad) * qVal +
          rScale * Math.cos(qrsAxisRad) * (rVal + deltaVal + (conditionId === 'lbbb' ? 0.72 * notchVal : 0)) +
          sScale * Math.cos(sAxisRad) * sVal;
        let fQrsY =
          qScale * Math.sin(qAxisRad) * qVal +
          rScale * Math.sin(qrsAxisRad) * (rVal + deltaVal + (conditionId === 'lbbb' ? 0.72 * notchVal : 0)) +
          sScale * Math.sin(sAxisRad) * sVal;

        if (conditionId === 'rbbb') {
          // Terminal rightward R' vector (+140 deg) creates slurred S in Lead I/aVL
          fQrsX += 0.52 * Math.cos(145 * DEG_TO_RAD) * sVal;
          fQrsY += 0.52 * Math.sin(145 * DEG_TO_RAD) * sVal;
        }

        // ST segment envelope anchored at J-point
        const stCurve = frontalStConcave
          ? 0.62 * asymGauss(t - jPt, 0.014, 0.048) + 0.52 * asymGauss(t - (jPt + 0.085), 0.045, 0.055)
          : 0.92 * asymGauss(t - (jPt + 0.036), 0.022, 0.082) + 0.35 * asymGauss(t - (jPt + 0.095), 0.045, 0.055);

        const stValX = frontalStMag * Math.cos(frontalStAngleRad) * stCurve;
        const stValY = frontalStMag * Math.sin(frontalStAngleRad) * stCurve;

        // T wave
        const tWave = asymGauss(t - tPk, tSigL, tSigR);
        const tValX = tBaseAmp * Math.cos(tAxisRad) * tWave;
        const tValY = tBaseAmp * Math.sin(tAxisRad) * tWave;

        dx[n] += fQrsX + stValX + tValX;
        dy[n] += fQrsY + stValY + tValY;

        // Precordial V1-V6
        const vLeads: Array<'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6'> = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
        for (const v of vLeads) {
          const w = pWeights[v];
          let pQrs: number;
          if (conditionId === 'rbbb' && (v === 'V1' || v === 'V2')) {
            // Textbook triphasic r-S-R' ("bunny ears") in V1/V2
            const initR = w.r * asymGauss(t - (qStart + qDur * 0.18), qDur * 0.07, qDur * 0.07);
            const midS = w.s * asymGauss(t - (qStart + qDur * 0.43), qDur * 0.07, qDur * 0.07);
            const termRPrime = w.rPrime * asymGauss(t - (qStart + qDur * 0.74), qDur * 0.10, qDur * 0.12);
            pQrs = (initR + midS + termRPrime) * vScale;
          } else {
            pQrs =
              (w.q * qVal +
                w.r * (rVal + deltaVal) +
                w.s * sVal +
                w.rPrime * asymGauss(t - sCenter, qDur * 0.11, qDur * 0.12) +
                w.rNotch * notchVal) *
              vScale;
          }
          const pSt = w.st * stCurve;
          const pT = w.t * tWave;
          precordial[v][n] += pQrs + pSt + pT;
        }
      }
    }
  }

  // Optional realistic baseline wander & electrode contact noise
  const noiseLevel = params.noiseLevel ?? 0;
  const leads: Record<LeadName, Float32Array> = {
    I: new Float32Array(numSamples),
    II: new Float32Array(numSamples),
    III: new Float32Array(numSamples),
    aVR: new Float32Array(numSamples),
    aVL: new Float32Array(numSamples),
    aVF: new Float32Array(numSamples),
    V1: precordial.V1,
    V2: precordial.V2,
    V3: precordial.V3,
    V4: precordial.V4,
    V5: precordial.V5,
    V6: precordial.V6,
  };

  // Add subtle electrode-level noise (preserving Einthoven's Law exactly!)
  const wanderFreq1 = rng.range(0.18, 0.34);
  const wanderFreq2 = rng.range(0.22, 0.42);
  const p1 = rng.range(0, 6.28);
  const p2 = rng.range(0, 6.28);

  for (let n = 0; n < numSamples; n++) {
    const t = n / SAMPLE_RATE_HZ;
    let lx = dx[n];
    let ly = dy[n];

    if (noiseLevel > 0) {
      lx += noiseLevel * (0.045 * Math.sin(2 * Math.PI * wanderFreq1 * t + p1) + 0.015 * rng.gaussian());
      ly += noiseLevel * (0.045 * Math.sin(2 * Math.PI * wanderFreq2 * t + p2) + 0.015 * rng.gaussian());

      leads.V1[n] += noiseLevel * (0.04 * Math.sin(2 * Math.PI * wanderFreq1 * t + 1.1) + 0.015 * rng.gaussian());
      leads.V2[n] += noiseLevel * (0.04 * Math.sin(2 * Math.PI * wanderFreq2 * t + 2.2) + 0.015 * rng.gaussian());
      leads.V3[n] += noiseLevel * (0.04 * Math.sin(2 * Math.PI * wanderFreq1 * t + 3.3) + 0.015 * rng.gaussian());
      leads.V4[n] += noiseLevel * (0.04 * Math.sin(2 * Math.PI * wanderFreq2 * t + 4.4) + 0.015 * rng.gaussian());
      leads.V5[n] += noiseLevel * (0.04 * Math.sin(2 * Math.PI * wanderFreq1 * t + 5.5) + 0.015 * rng.gaussian());
      leads.V6[n] += noiseLevel * (0.04 * Math.sin(2 * Math.PI * wanderFreq2 * t + 0.7) + 0.015 * rng.gaussian());
    }

    // Exact Einthoven & Goldberger Equations
    const leadI = lx;
    const leadII = 0.5 * lx + SQRT3_2 * ly;
    const leadIII = -0.5 * lx + SQRT3_2 * ly;

    leads.I[n] = leadI;
    leads.II[n] = leadII;
    leads.III[n] = leadIII;
    leads.aVR[n] = -0.5 * (leadI + leadII);
    leads.aVL[n] = 0.5 * (leadI - leadIII);
    leads.aVF[n] = 0.5 * (leadII + leadIII);
  }

  // Compute representative QT
  const conductedWithQt = internalEvents.filter((e) => e.conducted && e.qtMs !== null);
  const avgQtMs =
    conductedWithQt.length > 0
      ? Math.round(conductedWithQt.reduce((sum, e) => sum + (e.qtMs ?? 0), 0) / conductedWithQt.length)
      : Math.round(params.qtcMs * Math.sqrt(60 / realizedHr));

  const truth: EcgGroundTruth = {
    conditionId,
    isNormal: conditionId === 'normal_sinus',
    heartRateBpm: realizedHr,
    rateCategory: classifyRate(realizedHr),
    rhythmRegular: params.rhythmRegular,
    isSinus: params.isSinus,
    prMs: params.prMs,
    prCategory: classifyPr(params.prMs),
    qrsMs: params.qrsMs,
    qrsCategory: classifyQrs(params.qrsMs),
    qtMs: avgQtMs,
    qtcMs: params.qtcMs,
    axisDeg: params.axisDeg,
    axisCategory: classifyAxis(params.axisDeg),
    keyLeads: meta.keyLeads,
    reciprocalLeads: meta.reciprocalLeads,
    beats: events,
    rrIntervalsSec,
  };

  // Sanity: make sure every lead exists
  for (const lead of ALL_LEADS) {
    if (!leads[lead]) throw new Error(`Missing synthesized lead ${lead}`);
  }

  return {
    sampleRateHz: SAMPLE_RATE_HZ,
    durationSec,
    leads,
    truth,
    params,
  };
}
