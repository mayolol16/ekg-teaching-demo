import React, { useEffect, useMemo, useState } from 'react';
import { CardiacConductionModel } from '../components/CardiacConductionModel';
import { EcgPaperCanvas, WaveformHighlight } from '../components/EcgPaperCanvas';
import { HeartTerritoryDiagram } from '../components/HeartTerritoryDiagram';
import { HexaxialCompass } from '../components/HexaxialCompass';
import { LeadVectorLab } from '../components/LeadVectorLab';
import { INDIVIDUAL_LEAD_GUIDE, LEAD_TERRITORIES } from '../ecg/catalog';
import { createPrng } from '../ecg/prng';
import { synthesizeEcg } from '../ecg/synthesizer';
import { LeadName } from '../ecg/types';

function shuffleItemChoices<T extends { choices: string[]; correctIndex: number }>(item: T, seed: number): T {
  const rng = createPrng(seed);
  const indexed = item.choices.map((text, i) => ({ text, isCorrect: i === item.correctIndex }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return {
    ...item,
    choices: indexed.map((x) => x.text),
    correctIndex: indexed.findIndex((x) => x.isCorrect),
  };
}

interface LeadIntroModuleProps {
  theme: 'paper' | 'monitor';
  onSelectLead: (lead: LeadName, recording: ReturnType<typeof synthesizeEcg>) => void;
  onGoToFundamentals: () => void;
}

interface WaveAnatomyItem {
  id: Exclude<WaveformHighlight, null>;
  stepLabel: string;
  label: string;
  heartStructure: string;
  electricalEvent: string;
  mechanicalCorrelation: string;
  normalRange: string;
  watchOutFor: string;
}

const WAVEFORM_PARTS: WaveAnatomyItem[] = [
  {
    id: 'p',
    stepLabel: '1. P Wave',
    label: 'P Wave',
    heartStructure: 'SA Node → Right & Left Atria',
    electricalEvent: 'Atrial depolarization sweeping from the SA node across both atria.',
    mechanicalCorrelation: 'Atrial contraction ("atrial kick") topping off ventricular filling.',
    normalRange: 'Upright in I, II, aVF; inverted in aVR; < 120 ms wide & < 2.5 mm tall.',
    watchOutFor: 'Absent in AFib, sawtooth in Flutter, notched in LAE, peaked in RAE.',
  },
  {
    id: 'pr',
    stepLabel: '2. PR Interval',
    label: 'PR Interval',
    heartStructure: 'AV Node & Bundle of His',
    electricalEvent: 'Atrial depolarization + physiological AV nodal conduction delay.',
    mechanicalCorrelation: 'Gives ventricles time to fill completely before systole starts.',
    normalRange: '120–200 ms (3 to 5 small boxes / ≤ 1 large box).',
    watchOutFor: '> 200 ms = 1st-degree AV block; progressive lengthening = Mobitz I; < 120 ms + delta = WPW.',
  },
  {
    id: 'qrs',
    stepLabel: '3. QRS Complex',
    label: 'QRS Complex',
    heartStructure: 'Interventricular Septum (Q) → His-Purkinje & RV/LV (R & S)',
    electricalEvent: 'Rapid, synchronized depolarization of both ventricles.',
    mechanicalCorrelation: 'Triggers ventricular systole (S1 heart sound / blood ejection).',
    normalRange: 'Narrow: < 120 ms (< 3 small boxes).',
    watchOutFor: '≥ 120 ms = Bundle Branch Block (check V1 & V6), VTach, or severe hyperkalemia.',
  },
  {
    id: 'st',
    stepLabel: '4. ST Segment',
    label: 'ST Segment & J-Point',
    heartStructure: 'Entire Ventricular Myocardium (Plateau)',
    electricalEvent: 'Phase 2 Ca²⁺ plateau — all ventricular cells are depolarized with zero voltage gradient.',
    mechanicalCorrelation: 'Peak ventricular ejection while chambers remain uniformly depolarized.',
    normalRange: 'Isoelectric (flat within ±0.5 mm of the TP baseline).',
    watchOutFor: 'Elevation = STEMI (localized) or Pericarditis (diffuse); Depression = Subendocardial ischemia (NSTEMI).',
  },
  {
    id: 't',
    stepLabel: '5. T Wave',
    label: 'T Wave',
    heartStructure: 'Ventricular Myocardium (Epicardium → Endocardium)',
    electricalEvent: 'Ventricular repolarization (Phase 3 rapid K⁺ efflux restoring resting potential).',
    mechanicalCorrelation: 'Late systole transitioning into ventricular relaxation (diastole).',
    normalRange: 'Upright in I, II, V3–V6; inverted in aVR; smooth & asymmetric.',
    watchOutFor: 'Tall sharp tented T waves = Hyperkalemia; symmetric deep inversions = ischemia.',
  },
  {
    id: 'qt',
    stepLabel: '6. QT Interval',
    label: 'QT Interval',
    heartStructure: 'Total Ventricular Conduction & Recovery',
    electricalEvent: 'Complete ventricular electrical systole (depolarization + repolarization combined).',
    mechanicalCorrelation: 'Full duration of ventricular contraction and electrical recovery before the next beat.',
    normalRange: 'QTc ~360–450 ms (typically less than half of the R-R interval).',
    watchOutFor: 'QTc > 470–500 ms risks lethal Torsades de Pointes!',
  },
];

const CYCLE_ORDER: Array<Exclude<WaveformHighlight, null>> = ['p', 'pr', 'qrs', 'st', 't', 'qt'];

const LESSON_STEPS = [
  { id: 0, short: 'Heart → Waves', subtitle: 'How a heartbeat draws P-QRS-T' },
  { id: 1, short: 'Signal Direction', subtitle: 'Unit circle & up/down waves' },
  { id: 2, short: 'Lead Regions', subtitle: 'F, L, R & Middle Septal' },
  { id: 3, short: 'Boxes & Calipers', subtitle: 'Timing rules & 6-step order' },
  { id: 4, short: 'Readiness Quiz', subtitle: 'Test yourself on Steps 1–4' },
] as const;

interface QuickCheckConfig {
  question: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

const STEP_QUICK_CHECKS: Record<number, QuickCheckConfig> = {
  0: {
    question: 'Quick Check: Which heart structure pauses the electrical signal during the PR interval so the ventricles can finish filling?',
    choices: ['SA Node', 'AV Node', 'Purkinje Fibers'],
    correctIndex: 1,
    explanation: 'The AV Node slows conduction for ~120–200 ms (the PR interval) before passing the signal into the Bundle of His.',
  },
  1: {
    question: "Quick Check: If a depolarization wave travels directly AWAY from a lead's positive electrode (like normal flow moving away from aVR), what deflection appears?",
    choices: ['Tall upright R wave', 'Flat equiphasic line', 'Deep negative downward deflection'],
    correctIndex: 2,
    explanation: 'Moving away gives Δθ = 180° (cos 180° = -1.00), so the trace deflects downward.',
  },
  2: {
    question: 'Quick Check: Using the "F is for Floor" anchor, which leads look at the inferior wall of the heart?',
    choices: ['I, aVL, V5, V6', 'II, III, aVF', 'aVR, V1, V2', 'V3, V4'],
    correctIndex: 1,
    explanation: '"F is for Floor" — aVF points straight down toward the diaphragm/floor alongside inferior leads II and III.',
  },
  3: {
    question: 'Quick Check: If a QRS complex measures 4 small boxes wide (160 ms), is it normal or wide?',
    choices: ['Normal narrow (<120 ms)', 'Wide (≥120 ms — abnormal conduction)'],
    correctIndex: 1,
    explanation: 'Each small box is 40 ms, so 4 small boxes = 160 ms (≥120 ms), meaning ventricular conduction is abnormally widened.',
  },
};

interface OrientationQuestion {
  id: string;
  visualType: 'wave-ecg' | 'heart-phase' | 'text';
  waveHighlight?: Exclude<WaveformHighlight, null>;
  heartPhase?: Exclude<WaveformHighlight, null>;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

const ORIENTATION_QUIZ_BANK: OrientationQuestion[] = [
  {
    id: 'q-p-wave-ecg',
    visualType: 'wave-ecg',
    waveHighlight: 'p',
    prompt: 'Look at the highlighted wave on Lead II. Which heart structure and electrical event produces it?',
    choices: [
      'SA Node & Atria — atrial depolarization',
      'AV Node — physiological pause before ventricular contraction',
      'His-Purkinje & Ventricles — rapid ventricular depolarization',
      'Ventricular myocardium — Phase 3 K⁺ repolarization',
    ],
    correctIndex: 0,
    explanation: 'The P wave records electrical depolarization spreading from the SA node across the right and left atria.',
  },
  {
    id: 'q-pr-heart',
    visualType: 'heart-phase',
    heartPhase: 'pr',
    prompt: 'When conduction pauses briefly inside the highlighted AV Node (allowing ventricles to fill), which EKG interval is being traced?',
    choices: [
      'QT Interval',
      'PR Interval',
      'QRS Complex',
      'ST Segment',
    ],
    correctIndex: 1,
    explanation: 'The PR interval (3–5 small boxes, 120–200 ms) reflects atrial depolarization plus the crucial AV nodal delay.',
  },
  {
    id: 'q-qrs-ecg',
    visualType: 'wave-ecg',
    waveHighlight: 'qrs',
    prompt: 'The highlighted sharp complex on Lead II corresponds to which cardiac structure and event?',
    choices: [
      'SA Node automaticity only',
      'Atrial repolarization',
      'His-Purkinje network & ventricles — rapid ventricular depolarization',
      'Pericardial sac relaxation',
    ],
    correctIndex: 2,
    explanation: 'The QRS complex (<120 ms) represents fast ventricular depolarization via the Bundle of His, bundle branches, and Purkinje fibers.',
  },
  {
    id: 'q-st-heart',
    visualType: 'heart-phase',
    heartPhase: 'st',
    prompt: 'During the Phase 2 plateau when both ventricles are uniformly depolarized with zero voltage gradient, what should the EKG show?',
    choices: [
      'An inverted P wave',
      'An isoelectric (flat) ST segment',
      'A peaked tented T wave',
      'A wide notched R wave',
    ],
    correctIndex: 1,
    explanation: 'Because all ventricular cells are depolarized together during the ST plateau, there is no net electrical flow — keeping the ST segment flat on the baseline.',
  },
  {
    id: 'q-t-ecg',
    visualType: 'wave-ecg',
    waveHighlight: 't',
    prompt: 'Which physiological process produces the highlighted T wave on Lead II?',
    choices: [
      'Atrial contraction ("atrial kick")',
      'AV nodal conduction delay',
      'Ventricular repolarization (Phase 3 K⁺ efflux)',
      'Septal depolarization from left to right',
    ],
    correctIndex: 2,
    explanation: 'The T wave reflects ventricular repolarization. High extracellular K⁺ accelerates Phase 3 efflux, producing tall peaked T waves.',
  },
  {
    id: 'q-qt-ecg',
    visualType: 'wave-ecg',
    waveHighlight: 'qt',
    prompt: 'The highlighted span from QRS onset to the end of the T wave represents:',
    choices: [
      'Atrial depolarization + AV delay only',
      'Total ventricular electrical systole (depolarization + repolarization)',
      'Purely mechanical diastole',
      'SA node recovery time',
    ],
    correctIndex: 1,
    explanation: 'The QT interval captures total ventricular depolarization + repolarization. Prolongation (QTc > 500 ms) risks Torsades de Pointes.',
  },
  {
    id: 'q-floor',
    visualType: 'text',
    prompt: 'Using the "F is for Floor" mnemonic, which three leads view the Inferior wall of the heart?',
    choices: [
      'I, aVL, V5, V6',
      'aVR, V1, V2',
      'II, III, aVF',
      'V3, V4',
    ],
    correctIndex: 2,
    explanation: '"F is for Floor" — Lead aVF points straight down toward the feet/diaphragm, paired with inferior leads II and III.',
  },
  {
    id: 'q-left',
    visualType: 'text',
    prompt: 'Using the "L is for Left" mnemonic, which leads examine the Left Lateral wall?',
    choices: [
      'I, aVL, V5, V6',
      'II, III, aVF',
      'aVR, V1, V2',
      'V1, V2, V3',
    ],
    correctIndex: 0,
    explanation: '"L is for Left" — high lateral (I, aVL) and low lateral (V5, V6) leads all view the left lateral wall.',
  },
  {
    id: 'q-right',
    visualType: 'text',
    prompt: 'Using the "R is for Right" mnemonic, which leads look primarily at the Right heart / right sternal side?',
    choices: [
      'I, aVL, V5, V6',
      'V3, V4',
      'aVR, V1, V2',
      'II, III, aVF',
    ],
    correctIndex: 2,
    explanation: '"R is for Right" — aVR aims at the right shoulder cavity, while V1–V2 sit on the right-sided/parasternal chest.',
  },
  {
    id: 'q-septal',
    visualType: 'text',
    prompt: 'Which precordial leads sit directly over the middle interventricular septal / anterior wall (the R/S transition zone)?',
    choices: [
      'V1 and V2',
      'V3 and V4',
      'V5 and V6',
      'aVR and aVL',
    ],
    correctIndex: 1,
    explanation: 'Middle leads V3 and V4 sit directly over the septal/anterior wall, where the R wave normally overtakes S wave depth.',
  },
  {
    id: 'q-vector-toward',
    visualType: 'text',
    prompt: 'On the frontal unit circle, when ventricular depolarization travels directly TOWARD a lead’s positive electrode (Δθ = 0°), how does it appear?',
    choices: [
      'Flat / isoelectric line',
      'Equiphasic (equal R and S)',
      'Tall positive (upward) R-wave deflection',
      'Deep negative QS wave',
    ],
    correctIndex: 2,
    explanation: 'Amplitude scales with cos(Δθ). At Δθ = 0°, cos(0°) = +1.00, generating maximal upward deflection.',
  },
  {
    id: 'q-vector-perp',
    visualType: 'text',
    prompt: 'When an electrical wave travels PERPENDICULAR (90°) to a lead’s axis on the unit circle, what amplitude does that lead record?',
    choices: [
      'Maximal positive R wave',
      'Maximal negative S wave',
      'Equiphasic / near-zero net deflection (cos 90° = 0)',
      'ST-segment elevation',
    ],
    correctIndex: 2,
    explanation: 'Because cos(90°) = 0, a wave moving perpendicular to a lead produces a tiny or equally biphasic (R ≈ S) complex.',
  },
];

export const LeadIntroModule: React.FC<LeadIntroModuleProps> = ({
  theme,
  onSelectLead,
  onGoToFundamentals,
}) => {
  const [lessonStep, setLessonStep] = useState<number>(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [quickCheckAnswers, setQuickCheckAnswers] = useState<Record<number, number>>({});

  // Step 1: Wave <-> Heart state
  const [activeWavePart, setActiveWavePart] = useState<Exclude<WaveformHighlight, null>>('p');
  const [isPlayingCycle, setIsPlayingCycle] = useState(false);

  // Step 3: Lead Territories state
  const [selectedTerritoryId, setSelectedTerritoryId] = useState<string>('inferior');
  const [visitedTerritories, setVisitedTerritories] = useState<string[]>(['inferior']);
  const [showAllLeadsRef, setShowAllLeadsRef] = useState(false);

  // Step 4: Wave reference table toggle
  const [showWaveTable, setShowWaveTable] = useState(false);

  // Step 5: Readiness Quiz state
  const [quizSessionSeed] = useState<number>(() => (Date.now() ^ 0x314159) & 0x7fffffff);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizTotalCount, setQuizTotalCount] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);

  const shuffledQuickChecks = useMemo(() => {
    const out: Record<number, QuickCheckConfig> = {};
    for (const [k, v] of Object.entries(STEP_QUICK_CHECKS)) {
      const idx = Number(k);
      out[idx] = shuffleItemChoices(v, quizSessionSeed + idx * 101);
    }
    return out;
  }, [quizSessionSeed]);

  const shuffledQuizBank = useMemo(
    () => ORIENTATION_QUIZ_BANK.map((q, idx) => shuffleItemChoices(q, quizSessionSeed + 1000 + idx * 97)),
    [quizSessionSeed]
  );

  useEffect(() => {
    if (!isPlayingCycle || lessonStep !== 0) return;
    const timer = window.setInterval(() => {
      setActiveWavePart((prev) => {
        const idx = CYCLE_ORDER.indexOf(prev);
        return CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
      });
    }, 1700);
    return () => window.clearInterval(timer);
  }, [isPlayingCycle, lessonStep]);

  const demoNormalEcg = useMemo(
    () =>
      synthesizeEcg({
        seed: 2026,
        conditionId: 'normal_sinus',
        heartRateBpm: 75,
        axisDeg: 52,
        prMs: 164,
        qrsMs: 88,
        qtcMs: 410,
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel: 0,
      }),
    []
  );

  const territory = useMemo(
    () => LEAD_TERRITORIES.find((t) => t.id === selectedTerritoryId) ?? LEAD_TERRITORIES[0],
    [selectedTerritoryId]
  );

  const primaryAnchors = useMemo(
    () => LEAD_TERRITORIES.filter((t) => ['inferior', 'lateral', 'right', 'septal'].includes(t.id)),
    []
  );
  const secondaryViews = useMemo(
    () => LEAD_TERRITORIES.filter((t) => t.id === 'rhythm' || t.id === 'axis'),
    []
  );

  const waveInfo = useMemo(
    () => WAVEFORM_PARTS.find((w) => w.id === activeWavePart) ?? WAVEFORM_PARTS[0],
    [activeWavePart]
  );

  const goToStep = (next: number) => {
    setIsPlayingCycle(false);
    setLessonStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickCheck = (stepIdx: number, choiceIdx: number) => {
    if (quickCheckAnswers[stepIdx] !== undefined) return;
    setQuickCheckAnswers((prev) => ({ ...prev, [stepIdx]: choiceIdx }));
    if (!completedSteps.includes(stepIdx)) {
      setCompletedSteps((prev) => [...prev, stepIdx]);
    }
  };

  const handleSelectTerritory = (id: string) => {
    setSelectedTerritoryId(id);
    if (!visitedTerritories.includes(id)) {
      setVisitedTerritories((prev) => [...prev, id]);
    }
  };

  const currentQ = shuffledQuizBank[quizIndex % shuffledQuizBank.length];

  const handleSelectQuizChoice = (idx: number) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(idx);
    const isCorrect = idx === currentQ.correctIndex;
    setQuizTotalCount((n) => n + 1);
    if (isCorrect) {
      setQuizCorrectCount((c) => c + 1);
      setQuizStreak((s) => s + 1);
    } else {
      setQuizStreak(0);
    }
    if (!completedSteps.includes(4)) {
      setCompletedSteps((prev) => [...prev, 4]);
    }
  };

  const handleNextQuizQuestion = () => {
    setSelectedChoice(null);
    setQuizIndex((i) => (i + 1) % ORIENTATION_QUIZ_BANK.length);
  };

  const renderQuickCheck = (stepIdx: number) => {
    const qc = shuffledQuickChecks[stepIdx];
    if (!qc) return null;
    const picked = quickCheckAnswers[stepIdx];
    const isAnswered = picked !== undefined;
    const isRight = picked === qc.correctIndex;

    return (
      <div className={`quick-check-card ${isAnswered ? (isRight ? 'qc-pass' : 'qc-fail') : ''}`}>
        <div className="qc-header">
          <span className="badge badge-teal">Step {stepIdx + 1} Checkpoint</span>
          {isAnswered && (
            <strong className={isRight ? 'pos-text' : 'neg-text'}>
              {isRight ? '✓ Got it!' : '✗ Review note below'}
            </strong>
          )}
        </div>
        <p className="qc-question">{qc.question}</p>
        <div className="choice-row">
          {qc.choices.map((c, idx) => {
            const isChosen = picked === idx;
            const isTrue = isAnswered && idx === qc.correctIndex;
            const isWrongChosen = isAnswered && isChosen && idx !== qc.correctIndex;
            return (
              <button
                key={c}
                type="button"
                disabled={isAnswered}
                className={`choice-btn ${isTrue ? 'is-true-dx' : ''} ${isWrongChosen ? 'is-wrong-dx' : ''}`}
                onClick={() => handleQuickCheck(stepIdx, idx)}
              >
                {c}
              </button>
            );
          })}
        </div>
        {isAnswered && <p className="qc-explanation">{qc.explanation}</p>}
      </div>
    );
  };

  const progressPct = Math.round(((lessonStep + 1) / LESSON_STEPS.length) * 100);

  return (
    <div className="module-stack">
      {/* Guided Lesson Progress Header */}
      <section className="card lesson-stepper-card">
        <div className="lesson-top-row">
          <div>
            <span className="badge badge-red">
              Stage 1 · Guided Orientation — Lesson {lessonStep + 1} of {LESSON_STEPS.length}
            </span>
            <h2>{LESSON_STEPS[lessonStep].short}: {LESSON_STEPS[lessonStep].subtitle}</h2>
          </div>
          <div className="lesson-progress-meta">
            <span>{completedSteps.length}/{LESSON_STEPS.length} checkpoints completed</span>
            <div className="lesson-progress-track" aria-hidden="true">
              <div className="lesson-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>

        <div className="lesson-step-pills" role="tablist" aria-label="Orientation lessons">
          {LESSON_STEPS.map((s) => {
            const isDone = completedSteps.includes(s.id);
            const isActive = lessonStep === s.id;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`lesson-step-pill ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                onClick={() => goToStep(s.id)}
              >
                <span className="lsp-num">{isDone ? '✓' : s.id + 1}</span>
                <span className="lsp-label">
                  <strong>{s.short}</strong>
                  <small>{s.subtitle}</small>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* STEP 1: HEART -> WAVES */}
      {lessonStep === 0 && (
        <section className="card guided-lesson-card">
          <div className="guided-prompt-box">
            <strong>Lesson 1 Goal · Try This:</strong>
            <p>
              Every EKG trace is a map of one electrical heartbeat moving from top to bottom. Press{' '}
              <strong>▶ Play Cardiac Cycle</strong> — or click buttons <strong>1 through 6</strong> below — to watch
              each chamber and node light up alongside its matching wave on Lead II.
            </p>
          </div>

          <div className="cycle-controls-row">
            <div className="pill-tabs compact" role="tablist" aria-label="Waveform components">
              {WAVEFORM_PARTS.map((part) => (
                <button
                  key={part.id}
                  type="button"
                  role="tab"
                  aria-selected={part.id === activeWavePart}
                  className={`pill-tab ${part.id === activeWavePart ? 'active' : ''}`}
                  onClick={() => {
                    setIsPlayingCycle(false);
                    setActiveWavePart(part.id);
                  }}
                >
                  {part.stepLabel}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`btn btn-sm ${isPlayingCycle ? 'btn-primary' : 'btn-teal'}`}
              onClick={() => setIsPlayingCycle((p) => !p)}
            >
              {isPlayingCycle ? '⏸ Pause Cycle' : '▶ Play Cardiac Cycle'}
            </button>
          </div>

          <div className="wave-heart-sync-grid">
            <div className="sync-left-col">
              <EcgPaperCanvas
                recording={demoNormalEcg}
                layout="single"
                singleLead="II"
                singleWindowSec={[0.25, 2.35]}
                theme={theme}
                highlightInterval={activeWavePart}
                calipersEnabled={false}
              />

              <div className="waveform-info-panel">
                <div className="wave-struct-banner">
                  <span>Part of the Heart</span>
                  <strong>{waveInfo.heartStructure}</strong>
                </div>
                <p className="wave-phys">
                  <strong>What Happens:</strong> {waveInfo.electricalEvent} ({waveInfo.mechanicalCorrelation})
                </p>
                <div className="rule-box ok">
                  <span>Normal Range</span>
                  <strong>{waveInfo.normalRange}</strong>
                </div>
              </div>
            </div>

            <div className="sync-right-col">
              <CardiacConductionModel phase={activeWavePart} />
            </div>
          </div>

          {renderQuickCheck(0)}

          <div className="lesson-nav-footer">
            <span className="muted-text">Step 1 of 5 · Next you will learn why some leads point up and others point down.</span>
            <button type="button" className="btn btn-primary" onClick={() => goToStep(1)}>
              Next Step: Signal Direction (Unit Circle) →
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: SIGNAL DIRECTION & UNIT CIRCLE */}
      {lessonStep === 1 && (
        <section className="card guided-lesson-card">
          <div className="guided-prompt-box">
            <strong>Lesson 2 Goal · Try This:</strong>
            <p>
              Why is Lead II tall and upright while Lead aVR is upside-down? Each lead is a camera pointing from an
              angle on the unit circle. Click <strong>Normal (+55°)</strong>, then click <strong>LAD (-55°)</strong> or
              drag the slider to watch how waveform polarity flips as the electrical direction changes.
            </p>
          </div>

          <div className="direction-rules-grid">
            <div className="dir-rule-card dir-pos">
              <strong>1. Moving Toward Lead (0°)</strong>
              <span>Produces a tall <strong>Positive (Upward)</strong> R wave</span>
            </div>
            <div className="dir-rule-card dir-eq">
              <strong>2. Moving Perpendicular (90°)</strong>
              <span>Produces a small or <strong>Equiphasic (R ≈ S)</strong> wave</span>
            </div>
            <div className="dir-rule-card dir-neg">
              <strong>3. Moving Away (180°)</strong>
              <span>Produces a deep <strong>Negative (Downward)</strong> wave</span>
            </div>
          </div>

          <LeadVectorLab />

          {renderQuickCheck(1)}

          <div className="lesson-nav-footer">
            <button type="button" className="btn btn-outline" onClick={() => goToStep(0)}>
              ← Previous: Heart → Waves
            </button>
            <button type="button" className="btn btn-primary" onClick={() => goToStep(2)}>
              Next Step: Lead Regions (F, L, R &amp; Septal) →
            </button>
          </div>
        </section>
      )}

      {/* STEP 3: LEAD REGIONS & MNEMONICS */}
      {lessonStep === 2 && (
        <section className="card guided-lesson-card">
          <div className="guided-prompt-box">
            <strong>Lesson 3 Goal · Try This:</strong>
            <p>
              Clinicians group the 12 leads into <strong>4 easy memory anchors</strong>. Click each of the 4 cards below
              to see which wall of the heart it views and where those leads sit on a real 12-lead printout.
            </p>
          </div>

          {/* 4 Primary Memory Anchor Cards */}
          <div className="mnemonic-cards-grid" role="tablist" aria-label="4 primary lead memory anchors">
            {primaryAnchors.map((item) => {
              const isActive = selectedTerritoryId === item.id;
              const isVisited = visitedTerritories.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`mnemonic-anchor-card m-${item.mnemonicColor} ${isActive ? 'active' : ''}`}
                  onClick={() => handleSelectTerritory(item.id)}
                >
                  <div className="mac-top">
                    <span className="mac-badge">{item.mnemonicBadge}</span>
                    <span className="mac-seen">{isVisited ? '✓' : 'Explore'}</span>
                  </div>
                  <strong>{item.leads.join(', ')}</strong>
                  <small>{item.wall}</small>
                </button>
              );
            })}
          </div>

          <div className="secondary-views-row">
            <span className="muted-text">Also check on every EKG:</span>
            {secondaryViews.map((sv) => (
              <button
                key={sv.id}
                type="button"
                className={`pill-tab ${selectedTerritoryId === sv.id ? 'active' : ''}`}
                onClick={() => handleSelectTerritory(sv.id)}
              >
                {sv.label}
              </button>
            ))}
          </div>

          <div className="territory-grid">
            <div className="territory-visuals">
              <div className="visual-box">
                <HeartTerritoryDiagram
                  highlightedLeads={territory.leads}
                  mnemonicLabel={territory.mnemonicBadge}
                />
              </div>
              <div className="visual-box">
                <HexaxialCompass axisDeg={52} highlightedLeads={territory.leads} size={205} />
              </div>
            </div>

            <div className="territory-details">
              <div className="detail-header">
                <div>
                  <span className={`badge badge-${territory.mnemonicColor === 'amber' ? 'red' : territory.mnemonicColor}`}>
                    {territory.mnemonicBadge}
                  </span>
                  <h4>{territory.label}</h4>
                </div>
                <div className="lead-badge-list">
                  {territory.leads.map((lead) => (
                    <button
                      key={lead}
                      type="button"
                      className="lead-chip clickable"
                      onClick={() => onSelectLead(lead, demoNormalEcg)}
                      title={`Zoom into Lead ${lead}`}
                    >
                      Lead {lead} 🔍
                    </button>
                  ))}
                </div>
              </div>

              <div className="meta-kv-grid">
                <div className="meta-kv">
                  <span className="kv-label">Anatomical Wall</span>
                  <span className="kv-val">{territory.wall}</span>
                </div>
                <div className="meta-kv">
                  <span className="kv-label">Coronary Supply / Plane</span>
                  <span className="kv-val">
                    {territory.artery} · {territory.plane}
                  </span>
                </div>
              </div>

              <div className="teaching-callout">
                <strong>What Clinicians Look For:</strong>
                <p>{territory.whatCliniciansLookFor}</p>
              </div>
            </div>
          </div>

          <div className="canvas-section-label">
            <span>Highlighted on a Normal 12-Lead Printout (Click any lead to inspect up close)</span>
          </div>
          <EcgPaperCanvas
            recording={demoNormalEcg}
            layout="12-lead"
            theme={theme}
            highlightedLeads={territory.leads}
            onSelectLead={(lead) => onSelectLead(lead, demoNormalEcg)}
          />

          <div className="expand-ref-bar">
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={() => setShowAllLeadsRef((v) => !v)}
            >
              {showAllLeadsRef ? 'Hide All 12 Individual Leads Guide' : 'Show All 12 Individual Leads Guide (Optional)'}
            </button>
          </div>

          {showAllLeadsRef && (
            <div className="all-leads-grid">
              {INDIVIDUAL_LEAD_GUIDE.map((item) => (
                <button
                  key={item.lead}
                  type="button"
                  className={`lead-guide-card group-${item.groupKey}`}
                  onClick={() => onSelectLead(item.lead, demoNormalEcg)}
                >
                  <div className="lg-head">
                    <strong>Lead {item.lead}</strong>
                    <span className={`lg-tag tag-${item.groupKey}`}>{item.groupTag}</span>
                  </div>
                  <div className="lg-site">{item.angleOrSite}</div>
                  <p>{item.role}</p>
                </button>
              ))}
            </div>
          )}

          {renderQuickCheck(2)}

          <div className="lesson-nav-footer">
            <button type="button" className="btn btn-outline" onClick={() => goToStep(1)}>
              ← Previous: Signal Direction
            </button>
            <button type="button" className="btn btn-primary" onClick={() => goToStep(3)}>
              Next Step: Boxes &amp; Calipers →
            </button>
          </div>
        </section>
      )}

      {/* STEP 4: BOXES, CALIPERS & SYSTEMATIC ORDER */}
      {lessonStep === 3 && (
        <section className="card guided-lesson-card">
          <div className="guided-prompt-box">
            <strong>Lesson 4 Goal · Try This:</strong>
            <p>
              Drag Calipers <strong>A</strong> and <strong>B</strong> to span a <strong>PR interval</strong> (start of P
              to start of QRS) or a <strong>QRS complex</strong>, then drag the shaded middle band onto a dark 5 mm
              grid line to count the boxes yourself (40 ms per small box) — just like physical calipers on an exam.
            </p>
          </div>

          <div className="direction-rules-grid">
            <div className="dir-rule-card">
              <strong>1 Small Box (1 mm)</strong>
              <span><strong>40 ms</strong> (0.04 s) wide · 0.1 mV tall</span>
            </div>
            <div className="dir-rule-card">
              <strong>1 Large Box (5 mm)</strong>
              <span><strong>200 ms</strong> (0.20 s) wide · 0.5 mV tall</span>
            </div>
            <div className="dir-rule-card">
              <strong>Normal Cutoffs</strong>
              <span>PR: <strong>120–200 ms</strong> (3–5 sm) · QRS: <strong>&lt;120 ms</strong> (&lt;3 sm)</span>
            </div>
          </div>

          <EcgPaperCanvas
            recording={demoNormalEcg}
            layout="single"
            singleLead="II"
            singleWindowSec={[0.25, 2.55]}
            theme={theme}
            calipersEnabled={true}
            showAnnotations={false}
          />

          <div className="rate-cheat-box">
            <strong>Quick Rate Rule (Regular Rhythms): Divide 300 by Large Boxes Between R Waves</strong>
            <div className="box-rule-grid">
              <div><span>1 lg box</span><strong>300 bpm</strong></div>
              <div><span>2 lg boxes</span><strong>150 bpm</strong></div>
              <div><span>3 lg boxes</span><strong>100 bpm</strong></div>
              <div><span>4 lg boxes</span><strong>75 bpm</strong></div>
              <div><span>5 lg boxes</span><strong>60 bpm</strong></div>
              <div><span>6 lg boxes</span><strong>50 bpm</strong></div>
            </div>
          </div>

          <div className="systematic-order-box">
            <strong>Your Systematic 6-Step Reading Order (Used in Stages 2–4):</strong>
            <div className="systematic-pill-row">
              <span className="step-chip">1. Rate</span>
              <span className="step-chip">2. Rhythm</span>
              <span className="step-chip">3. Axis (I &amp; aVF)</span>
              <span className="step-chip">4. P Wave &amp; PR</span>
              <span className="step-chip">5. QRS Width</span>
              <span className="step-chip">6. ST, T &amp; QT</span>
            </div>
          </div>

          <div className="expand-ref-bar">
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={() => setShowWaveTable((v) => !v)}
            >
              {showWaveTable ? 'Hide Wave-to-Heart Summary Table' : 'Show Wave-to-Heart Summary Table'}
            </button>
          </div>

          {showWaveTable && (
            <div className="wave-table-wrap">
              <table className="wave-ref-table">
                <thead>
                  <tr>
                    <th>EKG Wave / Interval</th>
                    <th>Heart Structure</th>
                    <th>Electrical &amp; Mechanical Event</th>
                    <th>Normal Range</th>
                  </tr>
                </thead>
                <tbody>
                  {WAVEFORM_PARTS.map((w) => (
                    <tr key={w.id}>
                      <td><strong>{w.label}</strong></td>
                      <td>{w.heartStructure}</td>
                      <td>{w.electricalEvent}</td>
                      <td className="mono-cell">{w.normalRange.split(';')[0]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {renderQuickCheck(3)}

          <div className="lesson-nav-footer">
            <button type="button" className="btn btn-outline" onClick={() => goToStep(2)}>
              ← Previous: Lead Regions
            </button>
            <button type="button" className="btn btn-primary" onClick={() => goToStep(4)}>
              Final Orientation Step: Readiness Quiz →
            </button>
          </div>
        </section>
      )}

      {/* STEP 5: ORIENTATION READINESS QUIZ */}
      {lessonStep === 4 && (
        <section className="card guided-lesson-card orientation-quiz-card">
          <div className="module-top-row">
            <div>
              <span className="badge badge-teal">Lesson 5 · Orientation Active-Recall Quiz</span>
              <h3>Test Your Understanding Before Endless Practice</h3>
              <p className="muted-text">
                Verify you can connect EKG waves to heart structures, recall the F/L/R/Septal lead regions, and predict unit-circle deflections.
              </p>
            </div>
            <div className="stats-strip">
              <div className="stat-pill">
                <span>Streak</span>
                <strong>{quizStreak} 🔥</strong>
              </div>
              <div className="stat-pill">
                <span>Score</span>
                <strong>
                  {quizCorrectCount}/{quizTotalCount}
                </strong>
              </div>
              <div className="stat-pill">
                <span>Question</span>
                <strong>
                  {quizIndex + 1}/{ORIENTATION_QUIZ_BANK.length}
                </strong>
              </div>
            </div>
          </div>

          <div className="quiz-body-grid">
            {currentQ.visualType === 'wave-ecg' && currentQ.waveHighlight && (
              <div className="quiz-visual-pane">
                <EcgPaperCanvas
                  recording={demoNormalEcg}
                  layout="single"
                  singleLead="II"
                  singleWindowSec={[0.25, 2.35]}
                  theme={theme}
                  highlightInterval={currentQ.waveHighlight}
                  hideHighlightLabel={selectedChoice === null}
                />
              </div>
            )}

            {currentQ.visualType === 'heart-phase' && currentQ.heartPhase && (
              <div className="quiz-visual-pane">
                <CardiacConductionModel phase={currentQ.heartPhase} compact />
              </div>
            )}

            <div className="quiz-question-pane">
              <h4 className="quiz-prompt">{currentQ.prompt}</h4>

              <div className="mcq-list">
                {currentQ.choices.map((choice, idx) => {
                  const isAnswered = selectedChoice !== null;
                  const isSelected = selectedChoice === idx;
                  const isCorrect = idx === currentQ.correctIndex;
                  let stateClass = '';
                  if (isAnswered) {
                    if (isCorrect) stateClass = 'mcq-correct';
                    else if (isSelected) stateClass = 'mcq-wrong';
                  }
                  return (
                    <button
                      key={choice}
                      type="button"
                      disabled={isAnswered}
                      className={`mcq-option ${stateClass}`}
                      onClick={() => handleSelectQuizChoice(idx)}
                    >
                      <span className="mcq-letter">{String.fromCharCode(65 + idx)}</span>
                      <span className="mcq-text">{choice}</span>
                    </button>
                  );
                })}
              </div>

              {selectedChoice !== null && (
                <div className={`quiz-feedback ${selectedChoice === currentQ.correctIndex ? 'pass' : 'fail'}`}>
                  <strong>
                    {selectedChoice === currentQ.correctIndex ? '✓ Correct!' : '✗ Not quite — review this link:'}
                  </strong>
                  <p>{currentQ.explanation}</p>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleNextQuizQuestion}>
                    Next Orientation Question →
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="lesson-nav-footer">
            <button type="button" className="btn btn-outline" onClick={() => goToStep(3)}>
              ← Previous: Boxes &amp; Calipers
            </button>
            <button type="button" className="btn btn-teal btn-lg" onClick={onGoToFundamentals}>
              Ready! Start Stage 2: Endless Fundamentals →
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
