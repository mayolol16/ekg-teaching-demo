export type LeadName =
  | 'I'
  | 'II'
  | 'III'
  | 'aVR'
  | 'aVL'
  | 'aVF'
  | 'V1'
  | 'V2'
  | 'V3'
  | 'V4'
  | 'V5'
  | 'V6';

export const ALL_LEADS: LeadName[] = [
  'I',
  'II',
  'III',
  'aVR',
  'aVL',
  'aVF',
  'V1',
  'V2',
  'V3',
  'V4',
  'V5',
  'V6',
];

export const LIMB_LEADS: LeadName[] = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
export const PRECORDIAL_LEADS: LeadName[] = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'];

export type AbnormalityChapter =
  | 'rhythm'
  | 'av_blocks'
  | 'qrs_conduction'
  | 'st_ischemia'
  | 'twave_qt';

export type ConditionId =
  | 'normal_sinus'
  | 'sinus_brady'
  | 'sinus_tachy'
  | 'afib'
  | 'aflutter'
  | 'vtach'
  | 'av_block_1'
  | 'av_block_2_mobitz1'
  | 'av_block_2_mobitz2'
  | 'av_block_3'
  | 'wpw'
  | 'rbbb'
  | 'lbbb'
  | 'lvh'
  | 'stemi_inferior'
  | 'stemi_anterior'
  | 'stemi_lateral'
  | 'pericarditis'
  | 'nstemi_ischemia'
  | 'hyperkalemia'
  | 'long_qt';

export type RateCategory = 'bradycardia' | 'normal' | 'tachycardia';
export type PrCategory = 'short' | 'normal' | 'prolonged' | 'absent_or_variable';
export type QrsCategory = 'narrow' | 'wide';
export type AxisCategory = 'normal' | 'lad' | 'rad' | 'extreme';

export interface BeatTimestamp {
  pOnsetSec: number | null;
  pPeakSec: number | null;
  qrsOnsetSec: number | null;
  rPeakSec: number | null;
  jPointSec: number | null;
  tPeakSec: number | null;
  tEndSec: number | null;
  prMs: number | null;
  qrsMs: number | null;
  conducted: boolean;
}

export interface EcgSynthesisParams {
  seed: number;
  conditionId: ConditionId;
  heartRateBpm: number;
  axisDeg: number;
  prMs: number | null;
  qrsMs: number;
  qtcMs: number;
  rhythmRegular: boolean;
  isSinus: boolean;
  pWavePresent: boolean;
  flutterRatio?: 3 | 4;
  qrsVoltageScale?: number;
  noiseLevel?: number;
  durationSec?: number;
}

export interface EcgGroundTruth {
  conditionId: ConditionId;
  isNormal: boolean;
  heartRateBpm: number;
  rateCategory: RateCategory;
  rhythmRegular: boolean;
  isSinus: boolean;
  prMs: number | null;
  prCategory: PrCategory;
  qrsMs: number;
  qrsCategory: QrsCategory;
  qtMs: number;
  qtcMs: number;
  axisDeg: number;
  axisCategory: AxisCategory;
  keyLeads: LeadName[];
  reciprocalLeads: LeadName[];
  beats: BeatTimestamp[];
  rrIntervalsSec: number[];
}

export interface EcgRecording {
  sampleRateHz: number;
  durationSec: number;
  leads: Record<LeadName, Float32Array>;
  truth: EcgGroundTruth;
  params: EcgSynthesisParams;
}

export type FundamentalsFocus = 'all' | 'rate' | 'rhythm' | 'pr' | 'qrs' | 'axis';
