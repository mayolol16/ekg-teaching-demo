import { AbnormalityChapter, ConditionId, LeadName } from './types';

export interface ConditionMeta {
  id: ConditionId;
  name: string;
  shortName: string;
  chapter: AbnormalityChapter;
  urgency: 'normal' | 'routine' | 'urgent' | 'emergent';
  urgencyLabel: string;
  keyLeads: LeadName[];
  reciprocalLeads: LeadName[];
  criteria: string[];
  mechanism: string;
  clinicalPearl: string;
  systematicStep: string;
}

export interface ChapterMeta {
  id: AbnormalityChapter;
  title: string;
  subtitle: string;
  stepBadge: string;
}

export const ABNORMALITY_CHAPTERS: ChapterMeta[] = [
  {
    id: 'rhythm',
    title: 'Rate & Rhythm',
    subtitle: 'Sinus variants, AFib, Flutter, and VTach',
    stepBadge: 'Step 1–2',
  },
  {
    id: 'av_blocks',
    title: 'P Wave & PR / AV Blocks',
    subtitle: '1st, 2nd (Mobitz I & II), 3rd-degree blocks & WPW',
    stepBadge: 'Step 3',
  },
  {
    id: 'qrs_conduction',
    title: 'QRS & Conduction',
    subtitle: 'RBBB, LBBB, and Left Ventricular Hypertrophy',
    stepBadge: 'Step 4',
  },
  {
    id: 'st_ischemia',
    title: 'ST Segment & Ischemia',
    subtitle: 'STEMI localization, Pericarditis, and NSTEMI',
    stepBadge: 'Step 5',
  },
  {
    id: 'twave_qt',
    title: 'T Wave & QT Interval',
    subtitle: 'Hyperkalemia peaked T waves & Long QT',
    stepBadge: 'Step 5–6',
  },
];

export const CONDITION_CATALOG: Record<ConditionId, ConditionMeta> = {
  normal_sinus: {
    id: 'normal_sinus',
    name: 'Normal Sinus Rhythm',
    shortName: 'Normal Sinus Rhythm',
    chapter: 'rhythm',
    urgency: 'normal',
    urgencyLabel: 'Normal Baseline',
    keyLeads: ['II', 'I', 'aVF', 'V1', 'V5'],
    reciprocalLeads: [],
    criteria: [
      'Rate 60–100 bpm with regular R-R intervals',
      'Upright P wave in I, II, aVF (inverted in aVR) before every QRS',
      'PR interval 120–200 ms (3–5 small boxes); QRS < 120 ms (< 3 small boxes)',
      'Normal axis (-30° to +90°) and isoelectric ST segments',
    ],
    mechanism:
      'Impulse originates in the SA node, conducts normally across the atria, pauses briefly in the AV node, and depolarizes both ventricles symmetrically via the His-Purkinje system.',
    clinicalPearl:
      'Always establish what normal looks like first — Lead II gives the cleanest P wave and rhythm overview, while V1–V6 show smooth R-wave progression.',
    systematicStep: 'Baseline Check: Rate, Rhythm, Axis, Intervals & ST/T all normal',
  },
  sinus_brady: {
    id: 'sinus_brady',
    name: 'Sinus Bradycardia',
    shortName: 'Sinus Bradycardia',
    chapter: 'rhythm',
    urgency: 'routine',
    urgencyLabel: 'Monitor / Context-Dependent',
    keyLeads: ['II', 'V1'],
    reciprocalLeads: [],
    criteria: [
      'Heart rate < 60 bpm (> 5 large boxes between consecutive R waves)',
      'Regular R-R intervals with normal upright P wave before every QRS',
      'Normal PR interval (120–200 ms) and narrow QRS (< 120 ms)',
    ],
    mechanism:
      'Slowed SA node automaticity due to high vagal tone (athletes, sleep), beta-blockers/CCBs, hypothyroidism, or inferior ischemia affecting the SA nodal artery.',
    clinicalPearl:
      'Physiologic in conditioned athletes; treat urgently only if symptomatic (hypotension, altered mental status, chest pain).',
    systematicStep: 'Step 1 (Rate & Rhythm): HR < 60 bpm, every P still conducts normally',
  },
  sinus_tachy: {
    id: 'sinus_tachy',
    name: 'Sinus Tachycardia',
    shortName: 'Sinus Tachycardia',
    chapter: 'rhythm',
    urgency: 'routine',
    urgencyLabel: 'Find Underlying Cause',
    keyLeads: ['II', 'V1'],
    reciprocalLeads: [],
    criteria: [
      'Heart rate > 100 bpm (< 3 large boxes between consecutive R waves)',
      'Regular R-R intervals with visible upright P wave preceding each QRS',
      'Narrow QRS (< 120 ms); at high rates P waves may sit close to the preceding T wave',
    ],
    mechanism:
      'Increased sympathetic drive or decreased vagal tone accelerating SA node firing (fever, hypovolemia, pain, PE, sepsis, thyrotoxicosis).',
    clinicalPearl:
      'Sinus tachycardia is a symptom, not a primary arrhythmia — never beta-block a compensatory sinus tachycardia before checking volume status, hypoxia, or fever.',
    systematicStep: 'Step 1 (Rate & Rhythm): HR > 100 bpm with 1:1 P-to-QRS conduction',
  },
  afib: {
    id: 'afib',
    name: 'Atrial Fibrillation',
    shortName: 'Atrial Fibrillation (AFib)',
    chapter: 'rhythm',
    urgency: 'urgent',
    urgencyLabel: 'Urgent — Rate/Stroke Risk',
    keyLeads: ['II', 'V1'],
    reciprocalLeads: [],
    criteria: [
      'Irregularly irregular R-R intervals (no repeating pattern)',
      'Absent discrete P waves',
      'Chaotic undulating fibrillatory ("f") baseline waves, best seen in V1 and II',
    ],
    mechanism:
      'Multiple chaotic micro-reentrant wavelets firing across the atria at 350–600/min; the AV node filters impulses irregularly into the ventricles.',
    clinicalPearl:
      'Classic diagnostic rule: irregularly irregular R-R intervals with NO P waves equals AFib. Always inspect V1 where fibrillatory baseline waves are sharpest.',
    systematicStep: 'Step 1 (Rate & Rhythm): Irregularly irregular R-R with absent P waves',
  },
  aflutter: {
    id: 'aflutter',
    name: 'Atrial Flutter',
    shortName: 'Atrial Flutter',
    chapter: 'rhythm',
    urgency: 'urgent',
    urgencyLabel: 'Urgent — Arrhythmia',
    keyLeads: ['II', 'III', 'aVF', 'V1'],
    reciprocalLeads: [],
    criteria: [
      'Classic continuous "sawtooth" flutter (F) waves at ~300 bpm (every 1 large box)',
      'Best visualized as negative sawtooth waves in inferior leads (II, III, aVF) and upright spikes in V1',
      'Fixed AV block ratio (e.g., 4:1 gives ~75 bpm; 3:1 gives ~100 bpm; 2:1 gives ~150 bpm)',
    ],
    mechanism:
      'Single macro-reentrant circuit spinning around the tricuspid annulus in the right atrium at ~300 bpm.',
    clinicalPearl:
      'Whenever you see a regular narrow tachycardia right around 150 bpm (or 75 / 100 bpm), scan inferior leads (II, III, aVF) and V1 for hidden sawtooth flutter waves.',
    systematicStep: 'Step 1 (Rate & Rhythm): 300 bpm sawtooth atrial baseline in II, III, aVF',
  },
  vtach: {
    id: 'vtach',
    name: 'Ventricular Tachycardia (Monomorphic)',
    shortName: 'Ventricular Tachycardia',
    chapter: 'rhythm',
    urgency: 'emergent',
    urgencyLabel: 'Emergent / Life-Threatening',
    keyLeads: ['II', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'],
    reciprocalLeads: [],
    criteria: [
      'Wide QRS complexes (≥ 120 ms, typically 150–190 ms) at rate > 120–180+ bpm',
      'Regular or near-regular monomorphic ventricular complexes',
      'AV dissociation (independent P waves marching silently) and precordial concordance',
    ],
    mechanism:
      'Reentrant circuit or triggered focus inside diseased ventricular myocardium (often post-MI scar) bypassing the fast His-Purkinje highway.',
    clinicalPearl:
      'Any wide-complex tachycardia in an adult is VTach until proven otherwise — check for pulse immediately.',
    systematicStep: 'Step 1 & 4: Fast, regular, wide-complex rhythm originating below the AV node',
  },
  av_block_1: {
    id: 'av_block_1',
    name: 'First-Degree AV Block',
    shortName: '1st-Degree AV Block',
    chapter: 'av_blocks',
    urgency: 'routine',
    urgencyLabel: 'Benign / Monitor',
    keyLeads: ['II', 'V1'],
    reciprocalLeads: [],
    criteria: [
      'Constant prolonged PR interval > 200 ms (> 5 small boxes / > 1 large box)',
      'Every single P wave is conducted (1:1 P-to-QRS ratio, zero dropped beats)',
      'Regular R-R intervals',
    ],
    mechanism:
      'Delayed conduction through the AV node without any missed beats — often benign vagal tone, aging, or nodal-blocking medications.',
    clinicalPearl:
      'First-degree block is really a conduction delay, not a dropped beat: check Lead II to see the PR gap exceeding one full 5 mm big box.',
    systematicStep: 'Step 3 (P Wave & PR): PR > 200 ms (> 1 large box), constant, 1:1 conduction',
  },
  av_block_2_mobitz1: {
    id: 'av_block_2_mobitz1',
    name: 'Second-Degree AV Block — Mobitz Type I (Wenckebach)',
    shortName: '2nd-Degree Mobitz I (Wenckebach)',
    chapter: 'av_blocks',
    urgency: 'routine',
    urgencyLabel: 'Monitor — Usually AV Nodal',
    keyLeads: ['II', 'V1'],
    reciprocalLeads: [],
    criteria: [
      'Progressive PR prolongation beat after beat ("longer, longer, longer, drop!")',
      'A non-conducted P wave (P wave without a following QRS)',
      'PR resets shorter on the next conducted beat, producing "grouped beating"',
    ],
    mechanism:
      'Progressive fatigue/refractoriness within the AV node itself until one atrial impulse fails to pass, giving the node one cycle to recover.',
    clinicalPearl:
      'Compare the PR interval BEFORE the dropped beat to the PR interval AFTER the pause — if the post-pause PR shrinks, it is Wenckebach!',
    systematicStep: 'Step 3 (PR Interval): Progressive PR lengthening culminating in a dropped QRS',
  },
  av_block_2_mobitz2: {
    id: 'av_block_2_mobitz2',
    name: 'Second-Degree AV Block — Mobitz Type II',
    shortName: '2nd-Degree Mobitz II',
    chapter: 'av_blocks',
    urgency: 'emergent',
    urgencyLabel: 'Emergent — Pacemaker Risk',
    keyLeads: ['II', 'V1'],
    reciprocalLeads: [],
    criteria: [
      'Constant, unchanging PR interval on all conducted beats',
      'Sudden unexpected non-conducted P wave (dropped QRS without prior PR lengthening)',
      'Regular P-P intervals; often associated with His-Purkinje disease',
    ],
    mechanism:
      'Intermittent all-or-nothing conduction failure below the AV node (Bundle of His or bundle branches); carries high risk of sudden progression to complete heart block.',
    clinicalPearl:
      'Unlike Mobitz I, the PR interval right before and right after the dropped beat stays identical. Mobitz II requires urgent pacing preparation.',
    systematicStep: 'Step 3 (PR Interval): Fixed PR intervals with sudden unexplained dropped QRS',
  },
  av_block_3: {
    id: 'av_block_3',
    name: 'Third-Degree (Complete) AV Block',
    shortName: '3rd-Degree (Complete) AV Block',
    chapter: 'av_blocks',
    urgency: 'emergent',
    urgencyLabel: 'Emergent — Requires Pacing',
    keyLeads: ['II', 'V1'],
    reciprocalLeads: [],
    criteria: [
      'Complete AV dissociation: atrial P waves and ventricular QRS complexes beat independently',
      'Regular P-P intervals (faster, e.g., 75–90 bpm) AND regular R-R intervals (slower escape, 30–45 bpm)',
      'PR interval appears completely random because P waves march right through QRS and T waves',
    ],
    mechanism:
      'Zero atrial impulses reach the ventricles; life is sustained only by a slower junctional or ventricular escape pacemaker.',
    clinicalPearl:
      'March out the P waves across the 10-second Lead II strip — they stay steady while a slow, independent escape rhythm marches at its own rate.',
    systematicStep: 'Step 3 (PR Interval): Total AV dissociation — P waves & QRS march independently',
  },
  wpw: {
    id: 'wpw',
    name: 'Wolff-Parkinson-White (WPW) Pre-excitation',
    shortName: 'WPW Syndrome',
    chapter: 'av_blocks',
    urgency: 'urgent',
    urgencyLabel: 'Urgent — Accessory Pathway',
    keyLeads: ['II', 'V2', 'V3', 'V4', 'V5', 'I'],
    reciprocalLeads: [],
    criteria: [
      'Short PR interval < 120 ms (< 3 small boxes)',
      'Slurred upstroke at the start of the QRS ("Delta wave")',
      'Slightly widened QRS (≥ 120 ms) caused by early ventricular pre-excitation',
    ],
    mechanism:
      'An accessory muscle bridge (Bundle of Kent) bypasses the normal AV nodal delay, prematurely depolarizing a portion of ventricular myocardium.',
    clinicalPearl:
      'Look for the triad: Short PR + Delta wave + Wide QRS. Avoid AV-nodal blockers if the patient develops pre-excited AFib.',
    systematicStep: 'Step 3 & 4: PR < 120 ms with slurred delta wave blending into QRS',
  },
  rbbb: {
    id: 'rbbb',
    name: 'Right Bundle Branch Block (RBBB)',
    shortName: 'Right Bundle Branch Block',
    chapter: 'qrs_conduction',
    urgency: 'routine',
    urgencyLabel: 'Assess Underlying Cause',
    keyLeads: ['V1', 'V2', 'I', 'V6'],
    reciprocalLeads: [],
    criteria: [
      'Wide QRS duration ≥ 120 ms (≥ 3 small boxes)',
      'Triphasic rSR′ ("M-shaped" / rabbit ears) pattern in V1 and V2',
      'Wide, slurred S wave in lateral leads I, aVL, V5, and V6',
      'Secondary discordant ST depression / T-wave inversion in V1–V2',
    ],
    mechanism:
      'Right bundle block forces the right ventricle to depolarize late via cell-to-cell spread from the left ventricle, creating a late rightward terminal vector toward V1.',
    clinicalPearl:
      'Use the "WiLLiaM MaRRoW" mnemonic: MaRRoW -> M in V1, W in V6 = RBBB. Zoom V1 to inspect the tall second R′ rabbit ear.',
    systematicStep: 'Step 4 (QRS): QRS ≥ 120 ms + rSR′ bunny ears in V1 + slurred S in V6',
  },
  lbbb: {
    id: 'lbbb',
    name: 'Left Bundle Branch Block (LBBB)',
    shortName: 'Left Bundle Branch Block',
    chapter: 'qrs_conduction',
    urgency: 'urgent',
    urgencyLabel: 'Urgent if New / Chest Pain',
    keyLeads: ['V1', 'V2', 'I', 'aVL', 'V5', 'V6'],
    reciprocalLeads: [],
    criteria: [
      'Wide QRS duration ≥ 120 ms (≥ 3 small boxes)',
      'Deep, broad rS or QS ("W-shaped") wave in V1–V2',
      'Broad, notched monomorphic R wave ("M-shaped", absent septal Q) in I, aVL, V5, V6',
      'Appropriate discordant ST-T changes (opposite direction of main QRS deflection)',
    ],
    mechanism:
      'Blocked left bundle forces right-to-left trans-septal depolarization of the entire left ventricle, prolonging LV activation and flipping normal septal Q waves.',
    clinicalPearl:
      'WiLLiaM -> W in V1, M in V6 = LBBB. New LBBB with chest pain is a STEMI-equivalent until proven otherwise (apply Sgarbossa criteria).',
    systematicStep: 'Step 4 (QRS): QRS ≥ 120 ms + deep QS in V1 + broad notched R in V5–V6',
  },
  lvh: {
    id: 'lvh',
    name: 'Left Ventricular Hypertrophy (LVH) with Strain',
    shortName: 'LVH with Strain Pattern',
    chapter: 'qrs_conduction',
    urgency: 'routine',
    urgencyLabel: 'Chronic Structural Finding',
    keyLeads: ['V1', 'V5', 'V6', 'I', 'aVL'],
    reciprocalLeads: [],
    criteria: [
      'Sokolow-Lyon voltage criteria: |S in V1| + (R in V5 or V6) ≥ 35 mm (3.5 mV)',
      'Leftward axis shift (often LAD) with tall R waves in I, aVL, V5, V6',
      'LV "strain" pattern: downsloping ST depression & asymmetric T-wave inversion in lateral leads (I, aVL, V5, V6)',
    ],
    mechanism:
      'Thickened left ventricular wall (from chronic hypertension or aortic stenosis) generates giant leftward electrical potentials and subendocardial repolarization delay.',
    clinicalPearl:
      'Do not confuse LVH strain in V5–V6/aVL with acute ischemia — check the massive QRS voltage across V1 and V5/V6 first.',
    systematicStep: 'Step 4 (QRS Voltage): Huge S in V1 + tall R in V5/V6 ≥ 35 mm + lateral strain',
  },
  stemi_inferior: {
    id: 'stemi_inferior',
    name: 'Inferior STEMI (RCA Territory)',
    shortName: 'Inferior STEMI',
    chapter: 'st_ischemia',
    urgency: 'emergent',
    urgencyLabel: 'EMERGENT — Cath Lab',
    keyLeads: ['II', 'III', 'aVF'],
    reciprocalLeads: ['I', 'aVL'],
    criteria: [
      'Convex/dome ST-segment elevation ≥ 1 mm in ≥ 2 contiguous inferior ("Floor") leads (II, III, aVF)',
      'Reciprocal ST-segment depression in high lateral ("Left") leads (I and especially aVL)',
      'Often RCA occlusion (ST elevation III > II) or LCx occlusion',
    ],
    mechanism:
      'Transmural ischemia/infarction of the inferior myocardial wall sends an injury current pointing inferiorly toward II, III, and aVF and away from aVL/I.',
    clinicalPearl:
      'Reciprocal ST depression in aVL is often the earliest and most sensitive confirmation of a true inferior STEMI. Also check right-sided V4R and avoid nitrates if RV infarct is suspected.',
    systematicStep: 'Step 5 (ST Segment): STE in II, III, aVF with reciprocal STD in I & aVL',
  },
  stemi_anterior: {
    id: 'stemi_anterior',
    name: 'Anterior / Septal STEMI (LAD Territory)',
    shortName: 'Anterior STEMI',
    chapter: 'st_ischemia',
    urgency: 'emergent',
    urgencyLabel: 'EMERGENT — Cath Lab ("Widowmaker")',
    keyLeads: ['V1', 'V2', 'V3', 'V4'],
    reciprocalLeads: ['II', 'III', 'aVF'],
    criteria: [
      'ST-segment elevation ≥ 2 mm in contiguous precordial leads V1–V4 (maximal in middle septal/anterior leads V3–V4)',
      'Tombstone/convex ST elevation merging into tall hyperacute T waves',
      'Reciprocal ST depression often visible in inferior leads (II, III, aVF)',
    ],
    mechanism:
      'Acute occlusion of the Left Anterior Descending (LAD) coronary artery compromising the interventricular septum and anterior LV wall.',
    clinicalPearl:
      'LAD occlusion endangers a large portion of the left ventricle — look straight across V1–V4 for contiguous convex J-point elevation.',
    systematicStep: 'Step 5 (ST Segment): Prominent STE across precordial leads V1–V4',
  },
  stemi_lateral: {
    id: 'stemi_lateral',
    name: 'Lateral STEMI (LCx / Diagonal Territory)',
    shortName: 'Lateral STEMI',
    chapter: 'st_ischemia',
    urgency: 'emergent',
    urgencyLabel: 'EMERGENT — Cath Lab',
    keyLeads: ['I', 'aVL', 'V5', 'V6'],
    reciprocalLeads: ['II', 'III', 'aVF'],
    criteria: [
      'ST-segment elevation ≥ 1 mm in Left-sided high lateral (I, aVL) and/or low lateral (V5, V6) leads',
      'Reciprocal ST depression in inferior ("Floor") leads (II, III, aVF)',
    ],
    mechanism:
      'Acute occlusion of the Left Circumflex (LCx) or a diagonal branch of the LAD affecting the lateral wall of the left ventricle.',
    clinicalPearl:
      'Remember "L is for Left": pair high lateral (I, aVL) with low lateral (V5, V6), and scan III/aVF for reciprocal depression.',
    systematicStep: 'Step 5 (ST Segment): STE in I, aVL, V5, V6 with inferior reciprocal STD',
  },
  pericarditis: {
    id: 'pericarditis',
    name: 'Acute Pericarditis',
    shortName: 'Acute Pericarditis',
    chapter: 'st_ischemia',
    urgency: 'urgent',
    urgencyLabel: 'Urgent — Anti-inflammatory Tx',
    keyLeads: ['I', 'II', 'aVF', 'V2', 'V3', 'V4', 'V5', 'V6'],
    reciprocalLeads: ['aVR', 'V1'],
    criteria: [
      'Diffuse, concave-upward ("smiley face") ST elevation across multiple territories (not respecting one artery)',
      'PR-segment depression in limb/precordial leads',
      'Classic reciprocal PR-segment elevation + ST depression in lead aVR',
    ],
    mechanism:
      'Inflammation of the pericardial sac irritates the outer epicardial layer globally (including the atria -> PR depression), rather than a single coronary territory.',
    clinicalPearl:
      'Two key discriminators from STEMI: (1) Diffuse concave ST elevation crossing coronary territories, and (2) PR depression everywhere EXCEPT aVR (which shows PR elevation)!',
    systematicStep: 'Step 5 (ST & PR): Diffuse concave STE + PR depression + aVR PR elevation',
  },
  nstemi_ischemia: {
    id: 'nstemi_ischemia',
    name: 'Subendocardial Ischemia (NSTEMI / Unstable Angina)',
    shortName: 'NSTEMI / Subendocardial Ischemia',
    chapter: 'st_ischemia',
    urgency: 'emergent',
    urgencyLabel: 'Emergent ACS Workup',
    keyLeads: ['V3', 'V4', 'V5', 'V6', 'I', 'aVL'],
    reciprocalLeads: [],
    criteria: [
      'Horizontal or downsloping ST-segment depression ≥ 0.5–1.0 mm in ≥ 2 contiguous leads',
      'Often accompanied by flattened or symmetrically inverted T waves',
      'No persistent ST-segment elevation (outside aVR)',
    ],
    mechanism:
      'Partial/subtotal coronary narrowing causes subendocardial ischemia — the innermost myocardial layer farthest from epicardial arteries — pulling the ST vector away from overlying leads.',
    clinicalPearl:
      'Horizontal or downsloping ST depression is much more specific for true ischemia than upsloping J-junctional depression seen in rapid tachycardia.',
    systematicStep: 'Step 5 (ST Segment): Horizontal/downsloping ST depression in contiguous leads',
  },
  hyperkalemia: {
    id: 'hyperkalemia',
    name: 'Hyperkalemia (Peaked T Waves)',
    shortName: 'Hyperkalemia',
    chapter: 'twave_qt',
    urgency: 'emergent',
    urgencyLabel: 'Emergent — Membrane Stabilization',
    keyLeads: ['V2', 'V3', 'V4', 'V5', 'II'],
    reciprocalLeads: [],
    criteria: [
      'Tall, narrow, sharply symmetric "peaked / tented" T waves (earliest sign, best in V2–V5)',
      'As K+ rises: P waves flatten/broaden and QRS begins to widen (> 110–120 ms)',
      'Shortened or normal QT (unlike hyperacute STEMI T waves which are broad-based)',
    ],
    mechanism:
      'Elevated extracellular K+ accelerates phase 3 potassium efflux (IKr), shortening repolarization synchronously -> tall, narrow, pointy T waves while resting depolarization slows phase 0 conduction.',
    clinicalPearl:
      'Compare T-wave base width: Hyperkalemia T waves look narrow and tented like a sharp steeple; hyperacute STEMI T waves are broad and bulky.',
    systematicStep: 'Step 5 (T Wave): Narrow-based, symmetric, tented T waves + widening QRS',
  },
  long_qt: {
    id: 'long_qt',
    name: 'Prolonged QT Syndrome (Long QTc)',
    shortName: 'Prolonged QT Interval',
    chapter: 'twave_qt',
    urgency: 'urgent',
    urgencyLabel: 'Urgent — Torsades Risk',
    keyLeads: ['II', 'V3', 'V4', 'V5'],
    reciprocalLeads: [],
    criteria: [
      'QTc > 470–500 ms (Bazett formula: QTc = QT / √RR)',
      'Quick eyeball rule: T wave extends past the halfway mark of the R-R interval',
      'High risk for R-on-T premature beats triggering Torsades de Pointes',
    ],
    mechanism:
      'Delayed ventricular repolarization caused by congenital channelopathies, hypokalemia/hypomagnesemia/hypocalcemia, or QT-prolonging drugs (amiodarone, macrolides, haloperidol, ondansetron).',
    clinicalPearl:
      'Quick eyeball check: draw an imaginary midpoint between two R waves — if the T wave finishes past halfway, measure QTc immediately.',
    systematicStep: 'Step 6 (QT Interval): T wave finishes past half the R-R interval (QTc > 500 ms)',
  },
};

export interface LeadTerritoryInfo {
  id: 'inferior' | 'lateral' | 'right' | 'septal' | 'rhythm' | 'axis';
  label: string;
  mnemonicBadge: string;
  mnemonicColor: 'red' | 'blue' | 'teal' | 'amber';
  leads: LeadName[];
  artery: string;
  wall: string;
  plane: 'Frontal (Limb)' | 'Horizontal (Precordial)' | 'Mixed';
  whatCliniciansLookFor: string;
  normalRule: string;
}

export const LEAD_TERRITORIES: LeadTerritoryInfo[] = [
  {
    id: 'inferior',
    label: 'Inferior (II, III, aVF)',
    mnemonicBadge: 'F is for Floor',
    mnemonicColor: 'red',
    leads: ['II', 'III', 'aVF'],
    artery: 'RCA (~80%) or LCx (~20%)',
    wall: 'Inferior / Diaphragmatic Floor of Heart',
    plane: 'Frontal (Limb)',
    whatCliniciansLookFor:
      'Think "F is for Floor" (aVF points straight down toward the diaphragm/floor). Look across II, III, and aVF for Inferior STEMI, pathologic Q waves, or negative sawtooth Atrial Flutter waves.',
    normalRule: 'Isoelectric ST segments; upright P and T waves in II & aVF (pair with I/aVL for reciprocal changes).',
  },
  {
    id: 'lateral',
    label: 'Lateral (I, aVL, V5, V6)',
    mnemonicBadge: 'L is for Left',
    mnemonicColor: 'blue',
    leads: ['I', 'aVL', 'V5', 'V6'],
    artery: 'LCx or Diagonal LAD',
    wall: 'Left Lateral Wall (High I/aVL + Low V5/V6)',
    plane: 'Mixed',
    whatCliniciansLookFor:
      'Think "L is for Left" (aVL looks directly at the left lateral wall, paired with Lead I and low lateral V5–V6). Check here for Lateral STEMI, broad notched R waves in LBBB, slurred S waves in RBBB, and tall R + strain in LVH.',
    normalRule: 'Tall upright R waves with small or absent Q waves; upright T waves.',
  },
  {
    id: 'right',
    label: 'Right Side (aVR, V1, V2)',
    mnemonicBadge: 'R is for Right',
    mnemonicColor: 'amber',
    leads: ['aVR', 'V1', 'V2'],
    artery: 'Right Coronary / Proximal LAD Septal',
    wall: 'Right Atrium, RV & Right Sternum',
    plane: 'Mixed',
    whatCliniciansLookFor:
      'Think "R is for Right" (aVR aims at the right shoulder cavity; V1–V2 sit on the right-sided/parasternal chest). aVR shows normally inverted P/QRS/T (PR elevation = Pericarditis). V1–V2 reveal RBBB bunny ears, LBBB deep QS, AFib f-waves, and Septal injury.',
    normalRule: 'aVR is normally negative; V1–V2 show small initial r and deep S wave (rS).',
  },
  {
    id: 'septal',
    label: 'Middle / Septal (V3, V4)',
    mnemonicBadge: 'Middle = Septal Wall',
    mnemonicColor: 'teal',
    leads: ['V3', 'V4'],
    artery: 'LAD (Left Anterior Descending)',
    wall: 'Middle Interventricular Septal / Anterior Wall',
    plane: 'Horizontal (Precordial)',
    whatCliniciansLookFor:
      'V3 and V4 sit right over the middle septal/anterior ventricular wall — the R/S transition zone. Prime leads for Anterior/Septal STEMI ("widowmaker" LAD occlusion) and tall peaked T waves in Hyperkalemia.',
    normalRule: 'R wave grows to equal or exceed S wave depth around V3–V4 (normal R-wave progression).',
  },
  {
    id: 'rhythm',
    label: 'Rhythm Strip (Lead II)',
    mnemonicBadge: '10s Timing Standard',
    mnemonicColor: 'red',
    leads: ['II'],
    artery: 'SA → AV Nodal Conduction Axis (+60°)',
    wall: 'Global Rhythm & Interval Timing',
    plane: 'Frontal (Limb)',
    whatCliniciansLookFor:
      'Runs continuously for 10 seconds at the bottom of every 12-lead EKG. Aligned along the heart’s normal depolarization vector (+60°), producing crisp upright P waves and tall R waves.',
    normalRule: 'First stop for Rate, Regularity, P waves, PR interval (120–200 ms), and QT.',
  },
  {
    id: 'axis',
    label: 'Axis Quadrant (I & aVF)',
    mnemonicBadge: '0° & +90° Compass',
    mnemonicColor: 'blue',
    leads: ['I', 'aVF', 'II'],
    artery: 'Frontal Plane Axes (0° & +90°)',
    wall: 'Global Ventricular Vector',
    plane: 'Frontal (Limb)',
    whatCliniciansLookFor:
      'Lead I looks from the left (0°) and Lead aVF looks straight down (+90°). Checking whether QRS is net positive or negative in I & aVF places the axis into Normal, LAD, RAD, or Extreme.',
    normalRule: 'I (+) and aVF (+) = Normal Axis (-30° to +90°). Check Lead II if aVF is negative.',
  },
];

export interface IndividualLeadGuideItem {
  lead: LeadName;
  groupTag: 'F · Floor (Inferior)' | 'L · Left (Lateral)' | 'R · Right' | 'Middle · Septal';
  groupKey: 'inferior' | 'lateral' | 'right' | 'septal';
  angleOrSite: string;
  role: string;
}

export const INDIVIDUAL_LEAD_GUIDE: IndividualLeadGuideItem[] = [
  { lead: 'I', groupTag: 'L · Left (Lateral)', groupKey: 'lateral', angleOrSite: '0° (Left Arm)', role: 'High lateral view & horizontal axis check; positive in Normal & LAD.' },
  { lead: 'II', groupTag: 'F · Floor (Inferior)', groupKey: 'inferior', angleOrSite: '+60° (Inferior Left)', role: 'Gold-standard 10s Rhythm Strip for P waves, PR, QRS & QT.' },
  { lead: 'III', groupTag: 'F · Floor (Inferior)', groupKey: 'inferior', angleOrSite: '+120° (Inferior Right)', role: 'Sensitive to Inferior STEMI (RCA) & sawtooth flutter waves.' },
  { lead: 'aVR', groupTag: 'R · Right', groupKey: 'right', angleOrSite: '-150° (Right Shoulder)', role: 'Normally all negative; PR elevation signals Pericarditis.' },
  { lead: 'aVL', groupTag: 'L · Left (Lateral)', groupKey: 'lateral', angleOrSite: '-30° (High Left)', role: 'High lateral wall; earliest reciprocal ST depression in Inferior STEMI.' },
  { lead: 'aVF', groupTag: 'F · Floor (Inferior)', groupKey: 'inferior', angleOrSite: '+90° (Floor / Feet)', role: '"F is for Floor" — Inferior wall & vertical Axis Quadrant partner.' },
  { lead: 'V1', groupTag: 'R · Right', groupKey: 'right', angleOrSite: '4th ICS Right Sternum', role: 'Right ventricle & septum: RBBB bunny ears, LBBB QS, AFib f-waves.' },
  { lead: 'V2', groupTag: 'R · Right', groupKey: 'right', angleOrSite: '4th ICS Left Sternum', role: 'Right/anterior septum; key for Anterior/Septal STEMI & Hyperkalemia.' },
  { lead: 'V3', groupTag: 'Middle · Septal', groupKey: 'septal', angleOrSite: 'Between V2 & V4', role: 'Middle septal/anterior wall & R/S transition zone.' },
  { lead: 'V4', groupTag: 'Middle · Septal', groupKey: 'septal', angleOrSite: '5th ICS Midclavicular', role: 'Anterior-apical septum; R wave overtakes S wave here normally.' },
  { lead: 'V5', groupTag: 'L · Left (Lateral)', groupKey: 'lateral', angleOrSite: '5th ICS Ant. Axillary', role: 'Low left lateral LV; LVH Sokolow-Lyon tall R & Lateral STEMI.' },
  { lead: 'V6', groupTag: 'L · Left (Lateral)', groupKey: 'lateral', angleOrSite: '5th ICS Midaxillary', role: 'Pure left lateral LV; LBBB broad notched R & RBBB slurred S.' },
];

export const LEAD_DESCRIPTIONS: Record<LeadName, string> = {
  I: 'L is for Left (0°, left arm). High lateral limb lead — key for Cardiac Axis and Lateral STEMI.',
  II: 'F is for Floor (+60°, inferior). Aligned with normal SA-to-AV depolarization — gold standard for Rhythm, P waves, PR, and QT.',
  III: 'F is for Floor (+120°, inferior). Sensitive to inferior wall ischemia (RCA) and sawtooth Atrial Flutter.',
  aVR: 'R is for Right (-150°, right shoulder). Normally negative P/QRS/T; PR elevation signals Pericarditis.',
  aVL: 'L is for Left (-30°, high lateral). First lead to show reciprocal ST depression during an Inferior STEMI.',
  aVF: 'F is for Floor (+90°, straight down). Paired with Lead I for the 2-lead Cardiac Axis Quadrant check.',
  V1: 'R is for Right (4th ICS right sternal border). Prime lead for RBBB (rSR′), LBBB (deep QS), LVH S-wave, and AFib f-waves.',
  V2: 'R is for Right / parasternal (4th ICS left sternal border). Key for Septal/Anterior STEMI and peaked hyperkalemic T waves.',
  V3: 'Middle / Septal wall (between V2 and V4). Anterior-septal LV & R/S transition zone — key for Anterior STEMI.',
  V4: 'Middle / Septal wall (5th ICS midclavicular line). Anterior-apical LV — R wave normally surpasses S wave here.',
  V5: 'L is for Left (5th ICS anterior axillary line). Low lateral LV — Sokolow-Lyon LVH criteria, LBBB broad R waves, Lateral STEMI.',
  V6: 'L is for Left (5th ICS midaxillary line). Pure lateral LV — classic site for LBBB "M" wave, RBBB slurred S wave, and LVH strain.',
};
