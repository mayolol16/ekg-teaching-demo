import { describe, expect, it } from 'vitest';
import { CONDITION_CATALOG } from '../catalog';
import { generateAbnormalityChallengeCase, generateFundamentalsCase, generateRepresentativeCase } from '../generators';
import { SAMPLE_RATE_HZ, synthesizeEcg } from '../synthesizer';
import { ALL_LEADS, ConditionId } from '../types';

function measureNetQrsArea(signal: Float32Array, qrsOnsetSec: number, jPointSec: number): number {
  const i0 = Math.max(0, Math.floor(qrsOnsetSec * SAMPLE_RATE_HZ));
  const i1 = Math.min(signal.length - 1, Math.ceil(jPointSec * SAMPLE_RATE_HZ));
  let sum = 0;
  for (let i = i0; i <= i1; i++) sum += signal[i];
  return sum / SAMPLE_RATE_HZ;
}

function measureStOffsetAtJPlus(signal: Float32Array, jPointSec: number, offsetSec = 0.04): number {
  const idx = Math.min(signal.length - 1, Math.round((jPointSec + offsetSec) * SAMPLE_RATE_HZ));
  return signal[idx];
}

function minMaxInWindow(signal: Float32Array, t0: number, t1: number): { min: number; max: number } {
  const i0 = Math.max(0, Math.floor(t0 * SAMPLE_RATE_HZ));
  const i1 = Math.min(signal.length - 1, Math.ceil(t1 * SAMPLE_RATE_HZ));
  let min = Infinity;
  let max = -Infinity;
  for (let i = i0; i <= i1; i++) {
    if (signal[i] < min) min = signal[i];
    if (signal[i] > max) max = signal[i];
  }
  return { min, max };
}

describe('Mathematical 12-Lead ECG Engine', () => {
  it("satisfies Einthoven's Law and Goldberger equations even with baseline noise", () => {
    const conditions: ConditionId[] = ['normal_sinus', 'stemi_inferior', 'stemi_lateral', 'rbbb', 'lvh'];
    for (const conditionId of conditions) {
      const rec = generateRepresentativeCase(conditionId, 42, 0.25);
      const { I, II, III, aVR, aVL, aVF } = rec.leads;
      let maxEinthovenErr = 0;
      let maxAvrErr = 0;
      let maxAvlErr = 0;
      let maxAvfErr = 0;
      for (let i = 0; i < I.length; i++) {
        maxEinthovenErr = Math.max(maxEinthovenErr, Math.abs(I[i] + III[i] - II[i]));
        maxAvrErr = Math.max(maxAvrErr, Math.abs(aVR[i] + 0.5 * (I[i] + II[i])));
        maxAvlErr = Math.max(maxAvlErr, Math.abs(aVL[i] - 0.5 * (I[i] - III[i])));
        maxAvfErr = Math.max(maxAvfErr, Math.abs(aVF[i] - 0.5 * (II[i] + III[i])));
      }
      expect(maxEinthovenErr).toBeLessThan(1e-5);
      expect(maxAvrErr).toBeLessThan(1e-5);
      expect(maxAvlErr).toBeLessThan(1e-5);
      expect(maxAvfErr).toBeLessThan(1e-5);
    }
  });

  it('generates finite 5000-sample arrays for all 21 catalog conditions', () => {
    for (const id of Object.keys(CONDITION_CATALOG) as ConditionId[]) {
      const rec = generateRepresentativeCase(id, 123, 0.1);
      expect(rec.truth.conditionId).toBe(id);
      for (const lead of ALL_LEADS) {
        const arr = rec.leads[lead];
        expect(arr.length).toBe(5000);
        for (let i = 0; i < arr.length; i += 25) {
          expect(Number.isFinite(arr[i])).toBe(true);
        }
      }
    }
  });

  it('matches target heart rate from synthesized R-R intervals across brady/normal/tachy', () => {
    for (const targetHr of [42, 75, 130]) {
      const rec = synthesizeEcg({
        seed: targetHr,
        conditionId: targetHr < 60 ? 'sinus_brady' : targetHr > 100 ? 'sinus_tachy' : 'normal_sinus',
        heartRateBpm: targetHr,
        axisDeg: 55,
        prMs: 160,
        qrsMs: 88,
        qtcMs: 410,
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel: 0,
      });
      const avgRr = rec.truth.rrIntervalsSec.reduce((a, b) => a + b, 0) / rec.truth.rrIntervalsSec.length;
      const computedHr = 60 / avgRr;
      expect(Math.abs(computedHr - rec.truth.heartRateBpm)).toBeLessThan(2);
    }
  });

  it('produces unambiguous net QRS polarities for all 4 axis quadrants', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rec = generateFundamentalsCase('axis', seed * 97, 0);
      const beat = rec.truth.beats.find((b) => b.conducted && b.qrsOnsetSec !== null && b.jPointSec !== null)!;
      const netI = measureNetQrsArea(rec.leads.I, beat.qrsOnsetSec!, beat.jPointSec!);
      const netAvf = measureNetQrsArea(rec.leads.aVF, beat.qrsOnsetSec!, beat.jPointSec!);
      const netII = measureNetQrsArea(rec.leads.II, beat.qrsOnsetSec!, beat.jPointSec!);

      if (rec.truth.axisCategory === 'normal') {
        expect(netI).toBeGreaterThan(0);
        expect(netAvf).toBeGreaterThan(0);
      } else if (rec.truth.axisCategory === 'lad') {
        expect(netI).toBeGreaterThan(0);
        expect(netAvf).toBeLessThan(0);
        expect(netII).toBeLessThan(0);
      } else if (rec.truth.axisCategory === 'rad') {
        expect(netI).toBeLessThan(0);
        expect(netAvf).toBeGreaterThan(0);
      } else {
        expect(netI).toBeLessThan(0);
        expect(netAvf).toBeLessThan(0);
      }
    }
  });

  it('verifies STEMI and Pericarditis ST-segment localization and reciprocal depression', () => {
    const inf = generateRepresentativeCase('stemi_inferior', 10, 0);
    const infBeat = inf.truth.beats[1];
    expect(measureStOffsetAtJPlus(inf.leads.II, infBeat.jPointSec!)).toBeGreaterThan(0.15);
    expect(measureStOffsetAtJPlus(inf.leads.III, infBeat.jPointSec!)).toBeGreaterThan(0.20);
    expect(measureStOffsetAtJPlus(inf.leads.aVF, infBeat.jPointSec!)).toBeGreaterThan(0.18);
    expect(measureStOffsetAtJPlus(inf.leads.aVL, infBeat.jPointSec!)).toBeLessThan(-0.12);

    const ant = generateRepresentativeCase('stemi_anterior', 10, 0);
    const antBeat = ant.truth.beats[1];
    expect(measureStOffsetAtJPlus(ant.leads.V2, antBeat.jPointSec!)).toBeGreaterThan(0.22);
    expect(measureStOffsetAtJPlus(ant.leads.V3, antBeat.jPointSec!)).toBeGreaterThan(0.25);
    expect(measureStOffsetAtJPlus(ant.leads.V4, antBeat.jPointSec!)).toBeGreaterThan(0.20);

    const lat = generateRepresentativeCase('stemi_lateral', 10, 0);
    const latBeat = lat.truth.beats[1];
    expect(measureStOffsetAtJPlus(lat.leads.I, latBeat.jPointSec!)).toBeGreaterThan(0.15);
    expect(measureStOffsetAtJPlus(lat.leads.aVL, latBeat.jPointSec!)).toBeGreaterThan(0.15);
    expect(measureStOffsetAtJPlus(lat.leads.V6, latBeat.jPointSec!)).toBeGreaterThan(0.15);
    expect(measureStOffsetAtJPlus(lat.leads.III, latBeat.jPointSec!)).toBeLessThan(-0.12);

    const peri = generateRepresentativeCase('pericarditis', 10, 0);
    const periBeat = peri.truth.beats[1];
    expect(measureStOffsetAtJPlus(peri.leads.II, periBeat.jPointSec!)).toBeGreaterThan(0.10);
    expect(measureStOffsetAtJPlus(peri.leads.V5, periBeat.jPointSec!)).toBeGreaterThan(0.10);
    expect(measureStOffsetAtJPlus(peri.leads.aVR, periBeat.jPointSec!)).toBeLessThan(-0.08);
  });

  it('verifies RBBB, LBBB, LVH voltage, Hyperkalemia T-waves, and AV blocks/AFib', () => {
    const rbbb = generateRepresentativeCase('rbbb', 11, 0);
    expect(rbbb.truth.qrsMs).toBeGreaterThanOrEqual(120);
    const rbBeat = rbbb.truth.beats[1];
    const v1Rbbb = minMaxInWindow(rbbb.leads.V1, rbBeat.qrsOnsetSec!, rbBeat.jPointSec!);
    const v6Rbbb = minMaxInWindow(rbbb.leads.V6, rbBeat.qrsOnsetSec!, rbBeat.jPointSec!);
    expect(v1Rbbb.max).toBeGreaterThan(0.65); // Bunny ear R'
    expect(v6Rbbb.min).toBeLessThan(-0.35); // Slurred lateral S wave

    const lbbb = generateRepresentativeCase('lbbb', 11, 0);
    expect(lbbb.truth.qrsMs).toBeGreaterThanOrEqual(120);
    const lbBeat = lbbb.truth.beats[1];
    const v1Lbbb = minMaxInWindow(lbbb.leads.V1, lbBeat.qrsOnsetSec!, lbBeat.jPointSec!);
    const v6Lbbb = minMaxInWindow(lbbb.leads.V6, lbBeat.qrsOnsetSec!, lbBeat.jPointSec!);
    expect(v1Lbbb.min).toBeLessThan(-1.0); // Deep QS in V1
    expect(v6Lbbb.max).toBeGreaterThan(0.8); // Broad notched R in V6

    const lvh = generateRepresentativeCase('lvh', 11, 0);
    const lvhBeat = lvh.truth.beats[1];
    const sV1 = Math.abs(minMaxInWindow(lvh.leads.V1, lvhBeat.qrsOnsetSec!, lvhBeat.jPointSec!).min);
    const rV5 = minMaxInWindow(lvh.leads.V5, lvhBeat.qrsOnsetSec!, lvhBeat.jPointSec!).max;
    expect(sV1 + rV5).toBeGreaterThanOrEqual(3.5); // Sokolow-Lyon >= 35 mm

    const hyperK = generateRepresentativeCase('hyperkalemia', 11, 0);
    const hkBeat = hyperK.truth.beats[1];
    const tV3 = minMaxInWindow(hyperK.leads.V3, hkBeat.jPointSec!, hkBeat.tEndSec!).max;
    expect(tV3).toBeGreaterThanOrEqual(0.70);

    const afib = generateRepresentativeCase('afib', 11, 0);
    expect(afib.params.pWavePresent).toBe(false);
    expect(afib.truth.rhythmRegular).toBe(false);
    const meanRr = afib.truth.rrIntervalsSec.reduce((a, b) => a + b, 0) / afib.truth.rrIntervalsSec.length;
    const stdRr = Math.sqrt(
      afib.truth.rrIntervalsSec.reduce((a, r) => a + (r - meanRr) ** 2, 0) / afib.truth.rrIntervalsSec.length
    );
    expect(stdRr).toBeGreaterThan(0.06);

    const mobitz1 = generateRepresentativeCase('av_block_2_mobitz1', 11, 0);
    expect(mobitz1.truth.beats.some((b) => !b.conducted && b.pOnsetSec !== null)).toBe(true);

    const mobitz2 = generateRepresentativeCase('av_block_2_mobitz2', 11, 0);
    expect(mobitz2.truth.beats.some((b) => !b.conducted && b.pOnsetSec !== null)).toBe(true);

    const challenge = generateAbnormalityChallengeCase(['rhythm', 'st_ischemia'], true, 999);
    expect(challenge.leads.II.length).toBe(5000);
  });
});
