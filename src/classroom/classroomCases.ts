import { CONDITION_CATALOG } from '../ecg/catalog';
import { createPrng } from '../ecg/prng';
import { generateMcqOptions } from '../ecg/spacedRepetition';
import { ConditionId } from '../ecg/types';

export interface ClassroomCase {
  id: string;
  shortLabel: string;
  title: string;
  vignette: string;
  vitals: string;
  conditionId: ConditionId;
  defaultSeed: number;
  choices: ConditionId[];
  demoDistribution: Partial<Record<ConditionId, number>>;
  demoReasonings: Partial<Record<ConditionId, string>>;
  talkingPoints: Partial<Record<ConditionId, string>>;
}

function hashSalt(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 13579;
}

/**
 * Deterministically shuffles a case's MCQ options per room + case id so
 * Instructor and Students see identical randomized A/B/C/D order.
 */
export function getShuffledCaseChoices(c: ClassroomCase, salt: string): ConditionId[] {
  const rng = createPrng(hashSalt(`${salt}:${c.id}`));
  const arr = [...c.choices];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const CLASSROOM_CASES: ClassroomCase[] = [
  {
    id: 'case-1',
    shortLabel: 'Case 1',
    title: '62M Acute Chest Pain',
    vignette:
      'A 62-year-old man arrives with 45 minutes of heavy substernal chest pressure. Interpret the 12-lead EKG systematically.',
    vitals: 'BP 98/64 · SpO2 97% · RR 20',
    conditionId: 'stemi_inferior',
    defaultSeed: 4101,
    choices: ['pericarditis', 'stemi_anterior', 'stemi_inferior', 'nstemi_ischemia'],
    demoDistribution: {
      stemi_inferior: 55,
      pericarditis: 20,
      nstemi_ischemia: 15,
      stemi_anterior: 10,
    },
    demoReasonings: {
      stemi_inferior: 'Convex ST elevation in II, III, and aVF ("Floor" leads) with reciprocal ST depression in aVL.',
      pericarditis: 'I see ST elevation in the inferior leads so maybe diffuse pericarditis?',
      nstemi_ischemia: 'There is clear ST depression in lead aVL and I.',
    },
    talkingPoints: {
      pericarditis:
        'Great trap to discuss: Pericarditis causes diffuse concave ST elevation across multiple territories PLUS PR depression. Here STE respects one territory (II, III, aVF) and aVL has reciprocal depression — confirming Inferior STEMI.',
      nstemi_ischemia:
        'Notice why looking at ALL territories matters: the ST depression in I & aVL is reciprocal to the primary convex ST elevation in the Floor leads (II, III, aVF).',
      stemi_anterior:
        'Check which leads are elevated: V1–V4 are flat here, while II, III, and aVF ("F is for Floor") show the injury current.',
    },
  },
  {
    id: 'case-2',
    shortLabel: 'Case 2',
    title: '74F Palpitations & Exertional Dyspnea',
    vignette:
      'A 74-year-old woman presents with 2 days of fluttering palpitations, fatigue, and mild dyspnea on exertion. Interpret the 12-lead EKG systematically.',
    vitals: 'BP 126/78 · SpO2 96% · Temp 36.8°C',
    conditionId: 'afib',
    defaultSeed: 5202,
    choices: ['aflutter', 'afib', 'av_block_2_mobitz1', 'sinus_tachy'],
    demoDistribution: {
      afib: 60,
      aflutter: 20,
      av_block_2_mobitz1: 12,
      sinus_tachy: 8,
    },
    demoReasonings: {
      afib: 'Irregularly irregular R-R intervals on the 10s Lead II strip and no discrete P waves — shaky f-waves in V1.',
      aflutter: 'Fast narrow rhythm with bumpy atrial baseline.',
      av_block_2_mobitz1: 'R-R spacing varies across the rhythm strip.',
    },
    talkingPoints: {
      aflutter:
        'Point to II and V1: Atrial Flutter has uniform 300/min sawtooth F-waves (1 large box apart) and typically a regular R-R ratio. Here the R-R spacing is completely erratic and no sawtooth repeats.',
      av_block_2_mobitz1:
        'Both have irregular R-R intervals! The key discriminator is P waves: Wenckebach still has crisp upright P waves marching regularly with progressive PR lengthening, whereas AFib has zero discrete P waves.',
    },
  },
  {
    id: 'case-3',
    shortLabel: 'Case 3',
    title: '68M Near-Syncope & Weakness',
    vignette:
      'A 68-year-old man is brought in after nearly fainting while standing up from a chair. Interpret the 12-lead EKG systematically.',
    vitals: 'BP 88/54 · SpO2 95% · Temp 36.7°C',
    conditionId: 'av_block_3',
    defaultSeed: 6303,
    choices: ['sinus_brady', 'av_block_2_mobitz2', 'av_block_1', 'av_block_3'],
    demoDistribution: {
      av_block_3: 50,
      sinus_brady: 22,
      av_block_2_mobitz2: 18,
      av_block_1: 10,
    },
    demoReasonings: {
      av_block_3: 'Atrial P waves march regularly around ~80 bpm while wide ventricular escape beats fire independently around ~38 bpm.',
      sinus_brady: 'Heart rate is very slow under 40 bpm.',
      av_block_2_mobitz2: 'There are extra P waves not followed by a QRS.',
    },
    talkingPoints: {
      sinus_brady:
        'Use physical calipers on the P waves! In Sinus Bradycardia, there is only ONE P wave before each QRS. Here P waves keep marching fast (~80 bpm) right through QRS and T waves — complete AV dissociation.',
      av_block_2_mobitz2:
        'In Mobitz II, every conducted beat has the exact SAME PR interval. Here the PR interval changes randomly on every QRS because the ventricles are escaping on their own.',
    },
  },
  {
    id: 'case-4',
    shortLabel: 'Case 4',
    title: '28M Acute Central Chest Pain',
    vignette:
      'A 28-year-old man presents 1 week after a viral illness with acute central chest pain. Interpret the 12-lead EKG systematically.',
    vitals: 'BP 122/76 · SpO2 99% · Temp 37.9°C',
    conditionId: 'pericarditis',
    defaultSeed: 7404,
    choices: ['stemi_anterior', 'pericarditis', 'stemi_inferior', 'lvh'],
    demoDistribution: {
      pericarditis: 58,
      stemi_anterior: 24,
      stemi_inferior: 12,
      lvh: 6,
    },
    demoReasonings: {
      pericarditis: 'Diffuse concave ST elevation across limb + precordial leads, PR depression, and PR elevation / ST depression in aVR.',
      stemi_anterior: 'ST elevation across V2–V4 looks concerning for LAD STEMI.',
    },
    talkingPoints: {
      stemi_anterior:
        'Compare the two closely: (1) STE here crosses BOTH inferior (II, aVF) and lateral/anterior leads diffusely, (2) morphology is concave ("smiley face"), and (3) aVR shows PR-segment elevation.',
    },
  },
  {
    id: 'case-5',
    shortLabel: 'Case 5',
    title: '59M Generalized Weakness',
    vignette:
      'A 59-year-old man presents with progressive generalized muscle weakness and fatigue. Interpret the 12-lead EKG systematically.',
    vitals: 'BP 148/84 · SpO2 97% · Temp 36.6°C',
    conditionId: 'hyperkalemia',
    defaultSeed: 8505,
    choices: ['stemi_anterior', 'long_qt', 'hyperkalemia', 'nstemi_ischemia'],
    demoDistribution: {
      hyperkalemia: 62,
      stemi_anterior: 22,
      long_qt: 10,
      nstemi_ischemia: 6,
    },
    demoReasonings: {
      hyperkalemia: 'Tall, narrow, sharply tented symmetric T waves in V2–V5 with mild P-wave flattening and QRS widening.',
      stemi_anterior: 'Huge T waves in the anterior leads V2–V4.',
    },
    talkingPoints: {
      stemi_anterior:
        'Point to the base of the T wave in V3: hyperacute STEMI T waves are broad-based and bulky with J-point elevation; hyperkalemia T waves are narrow, symmetric, and sharply pointed like a tent.',
    },
  },
  {
    id: 'case-6',
    shortLabel: 'Case 6',
    title: '64F Preoperative Evaluation',
    vignette:
      'A 64-year-old woman with exertional dyspnea presents for routine preoperative clearance. Interpret the 12-lead EKG systematically.',
    vitals: 'BP 134/82 · SpO2 95% · Temp 36.8°C',
    conditionId: 'rbbb',
    defaultSeed: 9606,
    choices: ['lbbb', 'wpw', 'rbbb', 'vtach'],
    demoDistribution: {
      rbbb: 56,
      lbbb: 26,
      wpw: 10,
      vtach: 8,
    },
    demoReasonings: {
      rbbb: 'Wide QRS (≥120 ms) with classic rSR′ rabbit ears in V1–V2 and wide slurred S wave in V6 & I.',
      lbbb: 'Wide QRS > 3 small boxes.',
    },
    talkingPoints: {
      lbbb:
        'Check V1 and V6 side-by-side: MaRRoW (M in V1, W in V6) = RBBB. LBBB flips that to a deep negative QS ("W") in V1 and a broad notched R wave ("M") in V6.',
      vtach:
        'Rate and P waves separate them: this patient has upright P waves before every QRS at 76 bpm, whereas VTach is a fast ventricular rhythm (>120–180 bpm) with AV dissociation.',
    },
  },
];

export function buildCustomClassroomCase(conditionId: ConditionId, seed: number): ClassroomCase {
  const meta = CONDITION_CATALOG[conditionId];
  const allIds = Object.keys(CONDITION_CATALOG) as ConditionId[];
  const rng = createPrng(seed);
  const choices = generateMcqOptions(conditionId, allIds, rng, 4);
  return {
    id: `custom-${conditionId}-${seed}`,
    shortLabel: 'Custom Case',
    title: 'Live Custom Classroom EKG',
    vignette:
      'Live 12-lead trace generated by the instructor for systematic group analysis. Evaluate Rate, Rhythm, Axis, PR, QRS, and ST/T/QT.',
    vitals: 'Live Classroom Simulation',
    conditionId,
    defaultSeed: seed,
    choices,
    demoDistribution: { [conditionId]: 65 },
    demoReasonings: { [conditionId]: meta.criteria[0] },
    talkingPoints: {},
  };
}
