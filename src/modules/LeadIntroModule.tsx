import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CardiacConductionModel } from '../components/CardiacConductionModel';
import { EcgPaperCanvas, WaveformHighlight } from '../components/EcgPaperCanvas';
import { HeartTerritoryDiagram } from '../components/HeartTerritoryDiagram';
import { HexaxialCompass } from '../components/HexaxialCompass';
import { LeadVectorLab } from '../components/LeadVectorLab';
import { INDIVIDUAL_LEAD_GUIDE, LEAD_TERRITORIES } from '../ecg/catalog';
import { synthesizeEcg } from '../ecg/synthesizer';
import { LeadName } from '../ecg/types';

interface LeadIntroModuleProps {
  theme: 'paper' | 'monitor';
  onSelectLead: (lead: LeadName, recording: ReturnType<typeof synthesizeEcg>) => void;
  onGoToFundamentals: () => void;
}

interface WaveAnatomyItem {
  id: Exclude<WaveformHighlight, null>;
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
    label: 'P Wave',
    heartStructure: 'SA Node → Right & Left Atria',
    electricalEvent: 'Atrial depolarization sweeping from the SA node across both atria.',
    mechanicalCorrelation: 'Atrial contraction ("atrial kick") topping off ventricular filling.',
    normalRange: 'Upright in I, II, aVF; inverted in aVR; < 120 ms wide & < 2.5 mm tall.',
    watchOutFor: 'Absent in AFib, sawtooth in Flutter, notched in LAE, peaked in RAE.',
  },
  {
    id: 'pr',
    label: 'PR Interval',
    heartStructure: 'AV Node & Bundle of His',
    electricalEvent: 'Atrial depolarization + physiological AV nodal conduction delay.',
    mechanicalCorrelation: 'Gives ventricles time to fill completely before systole starts.',
    normalRange: '120–200 ms (3 to 5 small boxes / ≤ 1 large box).',
    watchOutFor: '> 200 ms = 1st-degree AV block; progressive lengthening = Mobitz I; < 120 ms + delta = WPW.',
  },
  {
    id: 'qrs',
    label: 'QRS Complex',
    heartStructure: 'Interventricular Septum (Q) → His-Purkinje & RV/LV (R & S)',
    electricalEvent: 'Rapid, synchronized depolarization of both ventricles.',
    mechanicalCorrelation: 'Triggers ventricular systole (S1 heart sound / blood ejection).',
    normalRange: 'Narrow: < 120 ms (< 3 small boxes).',
    watchOutFor: '≥ 120 ms = Bundle Branch Block (check V1 & V6), VTach, or severe hyperkalemia.',
  },
  {
    id: 'st',
    label: 'ST Segment & J-Point',
    heartStructure: 'Entire Ventricular Myocardium (Plateau)',
    electricalEvent: 'Phase 2 Ca²⁺ plateau — all ventricular cells are depolarized with zero voltage gradient.',
    mechanicalCorrelation: 'Peak ventricular ejection while chambers remain uniformly depolarized.',
    normalRange: 'Isoelectric (flat within ±0.5 mm of the TP baseline).',
    watchOutFor: 'Elevation = STEMI (localized) or Pericarditis (diffuse); Depression = Subendocardial ischemia (NSTEMI).',
  },
  {
    id: 't',
    label: 'T Wave',
    heartStructure: 'Ventricular Myocardium (Epicardium → Endocardium)',
    electricalEvent: 'Ventricular repolarization (Phase 3 rapid K⁺ efflux restoring resting potential).',
    mechanicalCorrelation: 'Late systole transitioning into ventricular relaxation (diastole).',
    normalRange: 'Upright in I, II, V3–V6; inverted in aVR; smooth & asymmetric.',
    watchOutFor: 'Tall sharp tented T waves = Hyperkalemia; symmetric deep inversions = ischemia.',
  },
  {
    id: 'qt',
    label: 'QT Interval',
    heartStructure: 'Total Ventricular Conduction & Recovery',
    electricalEvent: 'Complete ventricular electrical systole (depolarization + repolarization combined).',
    mechanicalCorrelation: 'Full duration of ventricular contraction and electrical recovery before the next beat.',
    normalRange: 'QTc ~360–450 ms (typically less than half of the R-R interval).',
    watchOutFor: 'QTc > 470–500 ms risks lethal Torsades de Pointes!',
  },
];

const CYCLE_ORDER: Array<Exclude<WaveformHighlight, null>> = ['p', 'pr', 'qrs', 'st', 't', 'qt'];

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
      'PR Interval (normal 120–200 ms)',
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
  const [selectedTerritoryId, setSelectedTerritoryId] = useState<string>('inferior');
  const [activeWavePart, setActiveWavePart] = useState<Exclude<WaveformHighlight, null>>('p');
  const [isPlayingCycle, setIsPlayingCycle] = useState(false);

  // Orientation Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);
  const [quizTotalCount, setQuizTotalCount] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);
  const quizRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isPlayingCycle) return;
    const timer = window.setInterval(() => {
      setActiveWavePart((prev) => {
        const idx = CYCLE_ORDER.indexOf(prev);
        return CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
      });
    }, 1700);
    return () => window.clearInterval(timer);
  }, [isPlayingCycle]);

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

  const waveInfo = useMemo(
    () => WAVEFORM_PARTS.find((w) => w.id === activeWavePart) ?? WAVEFORM_PARTS[0],
    [activeWavePart]
  );

  const currentQ = ORIENTATION_QUIZ_BANK[quizIndex % ORIENTATION_QUIZ_BANK.length];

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
  };

  const handleNextQuizQuestion = () => {
    setSelectedChoice(null);
    setQuizIndex((i) => (i + 1) % ORIENTATION_QUIZ_BANK.length);
  };

  return (
    <div className="module-stack">
      {/* Intro Hero Banner */}
      <section className="card hero-card">
        <div className="hero-top-flex">
          <div className="hero-content">
            <span className="badge badge-red">Stage 1 · Active Learning Orientation</span>
            <h2>Leads, Signal Vectors &amp; Heart Conduction Anatomy</h2>
            <p>
              A 12-lead EKG captures the same heartbeat from <strong>12 anatomical camera angles</strong>. Master the
              four lead-region mnemonics (<strong>F = Floor</strong>, <strong>L = Left</strong>, <strong>R = Right</strong>,{' '}
              <strong>Middle = Septal</strong>), explore how electrical propagation projects onto the unit circle, map every
              wave to its exact heart structure, and test yourself right below.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-teal"
            onClick={() => quizRef.current?.scrollIntoView({ behavior: 'smooth' })}
          >
            Jump to Orientation Quiz ↓
          </button>
        </div>
        <div className="systematic-pill-row">
          <span className="step-chip mnemonic-red">F = Floor (II, III, aVF)</span>
          <span className="step-chip mnemonic-blue">L = Left (I, aVL, V5, V6)</span>
          <span className="step-chip mnemonic-amber">R = Right (aVR, V1, V2)</span>
          <span className="step-chip mnemonic-teal">Middle = Septal (V3, V4)</span>
        </div>
      </section>

      {/* Section 1: Interactive Lead Territory Explorer + All 12 Leads */}
      <section className="card">
        <div className="section-header">
          <div>
            <h3>1. What Each Lead Looks At (Territory Mnemonics &amp; 12-Lead Guide)</h3>
            <p className="muted-text">
              Select any anatomical territory to highlight its leads on the heart diagram, hexaxial compass, and live 12-lead EKG.
            </p>
          </div>
        </div>

        <div className="pill-tabs" role="tablist" aria-label="Lead territories">
          {LEAD_TERRITORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={item.id === selectedTerritoryId}
              className={`pill-tab ${item.id === selectedTerritoryId ? 'active' : ''}`}
              onClick={() => setSelectedTerritoryId(item.id)}
            >
              <span>{item.label}</span>
              <span className={`mini-mnemonic m-${item.mnemonicColor}`}>{item.mnemonicBadge}</span>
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
              <HexaxialCompass axisDeg={52} highlightedLeads={territory.leads} size={220} />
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

            <div className="teaching-callout neutral">
              <strong>Normal Baseline Rule:</strong>
              <p>{territory.normalRule}</p>
            </div>
          </div>
        </div>

        <div className="canvas-section-label">
          <span>Normal Baseline 12-Lead Reference (75 bpm · Axis +52° · Click any lead to zoom)</span>
        </div>
        <EcgPaperCanvas
          recording={demoNormalEcg}
          layout="12-lead"
          theme={theme}
          highlightedLeads={territory.leads}
          onSelectLead={(lead) => onSelectLead(lead, demoNormalEcg)}
        />

        {/* All 12 Leads at a Glance */}
        <div className="all-leads-section">
          <h4>All 12 Leads at a Glance (Click any lead to zoom &amp; measure)</h4>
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
        </div>
      </section>

      {/* Section 2: Unit Circle & Signal Propagation Lab */}
      <section className="card">
        <div className="section-header">
          <div>
            <h3>2. Unit Circle &amp; Signal Propagation Amplitude Lab</h3>
            <p className="muted-text">
              Why is Lead II tall and positive while aVR is deeply negative? Drag the depolarization vector on the unit
              circle to see how signal direction dictates waveform amplitude across all 6 limb leads.
            </p>
          </div>
        </div>
        <LeadVectorLab />
      </section>

      {/* Section 3: ECG Waves <-> Heart Anatomy & Conduction Model */}
      <section className="card">
        <div className="section-header cycle-header-row">
          <div>
            <h3>3. How Each EKG Wave Maps to the Heart (Synchronized Conduction Model)</h3>
            <p className="muted-text">
              Click any wave or interval — or press <strong>Play Cardiac Cycle</strong> — to watch what happens in the
              heart’s chambers and conduction system at that exact instant.
            </p>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${isPlayingCycle ? 'btn-primary' : 'btn-teal'}`}
            onClick={() => setIsPlayingCycle((p) => !p)}
          >
            {isPlayingCycle ? '⏸ Pause Cycle' : '▶ Play Cardiac Cycle'}
          </button>
        </div>

        <div className="pill-tabs" role="tablist" aria-label="Waveform components">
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
              {part.label}
            </button>
          ))}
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
                <span>Part of the Heart:</span>
                <strong>{waveInfo.heartStructure}</strong>
              </div>
              <p className="wave-phys">
                <strong>Electrical Event:</strong> {waveInfo.electricalEvent}
              </p>
              <p className="wave-phys">
                <strong>Mechanical Correlation:</strong> {waveInfo.mechanicalCorrelation}
              </p>
              <div className="rule-box ok">
                <span>Normal Threshold</span>
                <strong>{waveInfo.normalRange}</strong>
              </div>
              <div className="rule-box warn">
                <span>Abnormal Red Flags</span>
                <strong>{waveInfo.watchOutFor}</strong>
              </div>
            </div>
          </div>

          <div className="sync-right-col">
            <CardiacConductionModel phase={activeWavePart} />

            <div className="rate-cheat-box">
              <strong>300-Box Rate Rule (Regular Rhythms · 25 mm/s)</strong>
              <div className="box-rule-grid">
                <div><span>1 lg box</span><strong>300 bpm</strong></div>
                <div><span>2 lg boxes</span><strong>150 bpm</strong></div>
                <div><span>3 lg boxes</span><strong>100 bpm</strong></div>
                <div><span>4 lg boxes</span><strong>75 bpm</strong></div>
                <div><span>5 lg boxes</span><strong>60 bpm</strong></div>
                <div><span>6 lg boxes</span><strong>50 bpm</strong></div>
              </div>
              <small className="muted-text">
                1 small box = 40 ms (0.04 s) · 1 large box = 200 ms (0.20 s). Irregular rhythm? Count beats in 6s × 10.
              </small>
            </div>
          </div>
        </div>

        {/* Wave-to-Heart Quick Reference Table */}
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
                <tr
                  key={w.id}
                  className={w.id === activeWavePart ? 'active-row' : ''}
                  onClick={() => {
                    setIsPlayingCycle(false);
                    setActiveWavePart(w.id);
                  }}
                >
                  <td><strong>{w.label}</strong></td>
                  <td>{w.heartStructure}</td>
                  <td>{w.electricalEvent}</td>
                  <td className="mono-cell">{w.normalRange.split(';')[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 4: Orientation Active-Recall Quiz Mode */}
      <section ref={quizRef} className="card orientation-quiz-card">
        <div className="module-top-row">
          <div>
            <span className="badge badge-teal">Orientation Active Recall · Wave-to-Heart &amp; Leads Quiz</span>
            <h3>4. Test Yourself on Wave Physiology, Leads &amp; Signal Propagation</h3>
            <p className="muted-text">
              Lock in which heart structures generate each wave, what the F/L/R/Septal leads view, and how vector angle sets deflection polarity.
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
      </section>

      <div className="stage-cta-bar">
        <div>
          <strong>Ready to calculate intervals &amp; axis on live strips?</strong>
          <span className="muted-text"> Practice endless procedurally generated Rate, Rhythm, PR, QRS &amp; Axis drills.</span>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={onGoToFundamentals}>
          Start Endless Fundamentals Practice →
        </button>
      </div>
    </div>
  );
};
