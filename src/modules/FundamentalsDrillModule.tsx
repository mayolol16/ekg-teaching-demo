import React, { useMemo, useState } from 'react';
import { EcgPaperCanvas } from '../components/EcgPaperCanvas';
import { HexaxialCompass } from '../components/HexaxialCompass';
import { generateFundamentalsCase } from '../ecg/generators';
import {
  AxisCategory,
  EcgRecording,
  FundamentalsFocus,
  LeadName,
  PrCategory,
  QrsCategory,
  RateCategory,
} from '../ecg/types';

interface FundamentalsDrillModuleProps {
  theme: 'paper' | 'monitor';
  onSelectLead: (lead: LeadName, recording: EcgRecording) => void;
  onGoToAtlas: () => void;
}

interface SkillStats {
  correct: number;
  total: number;
}

interface DrillFeedback {
  rateOk: boolean;
  rateBpmExactOk: boolean;
  rhythmOk: boolean;
  prOk: boolean;
  qrsOk: boolean;
  axisOk: boolean;
  allCheckedOk: boolean;
}

const FOCUS_OPTIONS: Array<{ id: FundamentalsFocus; label: string }> = [
  { id: 'all', label: 'Full 5-Step Assessment' },
  { id: 'rate', label: 'Rate Only' },
  { id: 'rhythm', label: 'Rhythm Only' },
  { id: 'pr', label: 'PR Interval' },
  { id: 'qrs', label: 'QRS Length' },
  { id: 'axis', label: 'Cardiac Axis' },
];

export const FundamentalsDrillModule: React.FC<FundamentalsDrillModuleProps> = ({
  theme,
  onSelectLead,
  onGoToAtlas,
}) => {
  const [focus, setFocus] = useState<FundamentalsFocus>('all');
  const [seed, setSeed] = useState<number>(() => Date.now() & 0x7fffffff);
  const [realisticNoise, setRealisticNoise] = useState(false);
  const [calipersOn, setCalipersOn] = useState(true);
  const [showFull12, setShowFull12] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);

  // User answers
  const [bpmInput, setBpmInput] = useState('');
  const [rateCat, setRateCat] = useState<RateCategory | null>(null);
  const [rhythmReg, setRhythmReg] = useState<'regular' | 'irregular' | null>(null);
  const [rhythmSinus, setRhythmSinus] = useState<'sinus' | 'non_sinus' | null>(null);
  const [prAnswer, setPrAnswer] = useState<PrCategory | null>(null);
  const [qrsAnswer, setQrsAnswer] = useState<QrsCategory | null>(null);
  const [axisAnswer, setAxisAnswer] = useState<AxisCategory | null>(null);

  const [feedback, setFeedback] = useState<DrillFeedback | null>(null);

  // Stats
  const [streak, setStreak] = useState(0);
  const [casesSolved, setCasesSolved] = useState(0);
  const [skillStats, setSkillStats] = useState<Record<'rate' | 'rhythm' | 'pr' | 'qrs' | 'axis', SkillStats>>({
    rate: { correct: 0, total: 0 },
    rhythm: { correct: 0, total: 0 },
    pr: { correct: 0, total: 0 },
    qrs: { correct: 0, total: 0 },
    axis: { correct: 0, total: 0 },
  });

  const recording = useMemo(
    () => generateFundamentalsCase(focus, seed, realisticNoise ? 0.14 : 0),
    [focus, seed, realisticNoise]
  );

  const resetFormForNext = (nextFocus: FundamentalsFocus = focus) => {
    setFocus(nextFocus);
    setSeed((prev) => (prev * 1664525 + 1013904223) >>> 0 || 424242);
    setBpmInput('');
    setRateCat(null);
    setRhythmReg(null);
    setRhythmSinus(null);
    setPrAnswer(null);
    setQrsAnswer(null);
    setAxisAnswer(null);
    setFeedback(null);
  };

  const askRate = focus === 'all' || focus === 'rate';
  const askRhythm = focus === 'all' || focus === 'rhythm';
  const askPr = focus === 'all' || focus === 'pr';
  const askQrs = focus === 'all' || focus === 'qrs';
  const askAxis = focus === 'all' || focus === 'axis';

  const canSubmit =
    (!askRate || rateCat !== null) &&
    (!askRhythm || (rhythmReg !== null && rhythmSinus !== null)) &&
    (!askPr || prAnswer !== null) &&
    (!askQrs || qrsAnswer !== null) &&
    (!askAxis || axisAnswer !== null);

  const handleCheck = () => {
    const t = recording.truth;
    const parsedBpm = Number(bpmInput.trim());
    const bpmTol = t.rhythmRegular ? 6 : 12;
    const rateBpmExactOk = bpmInput.trim() === '' || (!Number.isNaN(parsedBpm) && Math.abs(parsedBpm - t.heartRateBpm) <= bpmTol);
    const rateOk = rateCat === t.rateCategory && rateBpmExactOk;
    const rhythmOk =
      rhythmReg === (t.rhythmRegular ? 'regular' : 'irregular') &&
      rhythmSinus === (t.isSinus ? 'sinus' : 'non_sinus');
    const prOk = prAnswer === t.prCategory;
    const qrsOk = qrsAnswer === t.qrsCategory;
    const axisOk = axisAnswer === t.axisCategory;

    const allCheckedOk =
      (!askRate || rateOk) &&
      (!askRhythm || rhythmOk) &&
      (!askPr || prOk) &&
      (!askQrs || qrsOk) &&
      (!askAxis || axisOk);

    setFeedback({ rateOk, rateBpmExactOk, rhythmOk, prOk, qrsOk, axisOk, allCheckedOk });
    setCasesSolved((c) => c + 1);
    setStreak((s) => (allCheckedOk ? s + 1 : 0));

    setSkillStats((prev) => ({
      rate: askRate ? { correct: prev.rate.correct + (rateOk ? 1 : 0), total: prev.rate.total + 1 } : prev.rate,
      rhythm: askRhythm ? { correct: prev.rhythm.correct + (rhythmOk ? 1 : 0), total: prev.rhythm.total + 1 } : prev.rhythm,
      pr: askPr ? { correct: prev.pr.correct + (prOk ? 1 : 0), total: prev.pr.total + 1 } : prev.pr,
      qrs: askQrs ? { correct: prev.qrs.correct + (qrsOk ? 1 : 0), total: prev.qrs.total + 1 } : prev.qrs,
      axis: askAxis ? { correct: prev.axis.correct + (axisOk ? 1 : 0), total: prev.axis.total + 1 } : prev.axis,
    }));
  };

  const t = recording.truth;
  const meanRrMs =
    t.rrIntervalsSec.length > 0
      ? Math.round((t.rrIntervalsSec.reduce((a, b) => a + b, 0) / t.rrIntervalsSec.length) * 1000)
      : Math.round(60000 / t.heartRateBpm);
  const largeBoxesRr = (meanRrMs / 200).toFixed(2);

  const pct = (s: SkillStats) => (s.total === 0 ? '—' : `${Math.round((s.correct / s.total) * 100)}%`);

  return (
    <div className="module-stack">
      {/* Header & Live Stats */}
      <section className="card">
        <div className="module-top-row">
          <div>
            <span className="badge badge-blue">Stage 2 · Endless Mathematical Fundamentals Mode</span>
            <h2>Calculate Rate, Rhythm, PR Interval, QRS Length &amp; Axis</h2>
            <p className="muted-text">
              Every strip is freshly synthesized from physiological equations. Drag the calipers to measure small &amp; large boxes, then check your answers endlessly until effortless.
            </p>
          </div>
          <div className="stats-strip">
            <div className="stat-pill">
              <span>Streak</span>
              <strong>{streak} 🔥</strong>
            </div>
            <div className="stat-pill">
              <span>Solved</span>
              <strong>{casesSolved}</strong>
            </div>
            <div className="stat-pill">
              <span>Rate</span>
              <strong>{pct(skillStats.rate)}</strong>
            </div>
            <div className="stat-pill">
              <span>Axis</span>
              <strong>{pct(skillStats.axis)}</strong>
            </div>
          </div>
        </div>

        {/* Drill Controls */}
        <div className="toolbar-row">
          <div className="pill-tabs compact">
            {FOCUS_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pill-tab ${focus === opt.id ? 'active' : ''}`}
                onClick={() => resetFormForNext(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className={`btn btn-sm ${calipersOn ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setCalipersOn((v) => !v)}
            >
              {calipersOn ? '✓ Calipers' : 'Calipers'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${showFull12 ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setShowFull12((v) => !v)}
            >
              {showFull12 ? '12-Lead View' : 'Rhythm + 6 Limb'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${realisticNoise ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setRealisticNoise((v) => !v)}
            >
              {realisticNoise ? '✓ Baseline Wander' : 'Clean Trace'}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={() => setShowCheatSheet((v) => !v)}
            >
              {showCheatSheet ? 'Hide Rules' : 'Reference Cutoffs'}
            </button>
          </div>
        </div>

        {showCheatSheet && (
          <div className="cheat-sheet-banner">
            <div><strong>Rate:</strong> Brady &lt; 60 · Normal 60–100 · Tachy &gt; 100 bpm (300 ÷ large boxes)</div>
            <div><strong>PR Interval:</strong> Short &lt; 120 ms (&lt;3 sm) · Normal 120–200 ms (3–5 sm) · Prolonged &gt; 200 ms (&gt;1 lg)</div>
            <div><strong>QRS Width:</strong> Narrow &lt; 120 ms (&lt;3 sm) · Wide ≥ 120 ms (≥3 sm)</div>
            <div><strong>Axis (I &amp; aVF):</strong> I+ aVF+ = Normal · I+ aVF− (II−) = LAD · I− aVF+ = RAD · I− aVF− = Extreme</div>
          </div>
        )}

        {/* Live Procedural ECG Canvas */}
        <EcgPaperCanvas
          recording={recording}
          layout={showFull12 ? '12-lead' : 'fundamentals'}
          theme={theme}
          calipersEnabled={calipersOn}
          showAnnotations={feedback !== null}
          highlightedLeads={feedback ? ['I', 'aVF', 'II'] : []}
          onSelectLead={(lead) => onSelectLead(lead, recording)}
        />
        <div className="canvas-hint-bar">
          <span>Tip: Click any lead cell to open a 2.5× magnifying loupe. Use Lead II for intervals &amp; Leads I + aVF for Axis.</span>
          <span className="mono-id">Case Seed #{seed}</span>
        </div>
      </section>

      {/* Interactive Assessment Form + Diagnostic Breakdown */}
      <section className="card">
        <div className="drill-form-grid">
          {askRate && (
            <div className={`question-box ${feedback ? (feedback.rateOk ? 'is-correct' : 'is-wrong') : ''}`}>
              <div className="q-head">
                <h4>1. Heart Rate</h4>
                {feedback && <span className="q-badge">{feedback.rateOk ? '✓ Correct' : `✗ ${t.heartRateBpm} bpm`}</span>}
              </div>
              <div className="inline-input-row">
                <input
                  id="bpm-estimate"
                  name="bpmEstimate"
                  type="number"
                  min={20}
                  max={250}
                  placeholder="Optional BPM (e.g. 75)"
                  value={bpmInput}
                  disabled={feedback !== null}
                  onChange={(e) => setBpmInput(e.target.value)}
                  className="text-input"
                  aria-label="Estimated Heart Rate in BPM"
                />
                <span className="muted-text">bpm</span>
              </div>
              <div className="choice-row">
                {(
                  [
                    ['bradycardia', 'Bradycardia (<60)'],
                    ['normal', 'Normal (60–100)'],
                    ['tachycardia', 'Tachycardia (>100)'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    disabled={feedback !== null}
                    className={`choice-btn ${rateCat === val ? 'selected' : ''}`}
                    onClick={() => setRateCat(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {askRhythm && (
            <div className={`question-box ${feedback ? (feedback.rhythmOk ? 'is-correct' : 'is-wrong') : ''}`}>
              <div className="q-head">
                <h4>2. Rhythm &amp; Sinus Check</h4>
                {feedback && (
                  <span className="q-badge">
                    {feedback.rhythmOk
                      ? '✓ Correct'
                      : `✗ ${t.rhythmRegular ? 'Regular' : 'Irregular'} · ${t.isSinus ? 'Sinus' : 'Non-Sinus'}`}
                  </span>
                )}
              </div>
              <div className="choice-row">
                <button
                  type="button"
                  disabled={feedback !== null}
                  className={`choice-btn ${rhythmReg === 'regular' ? 'selected' : ''}`}
                  onClick={() => setRhythmReg('regular')}
                >
                  Regular R-R
                </button>
                <button
                  type="button"
                  disabled={feedback !== null}
                  className={`choice-btn ${rhythmReg === 'irregular' ? 'selected' : ''}`}
                  onClick={() => setRhythmReg('irregular')}
                >
                  Irregular R-R
                </button>
              </div>
              <div className="choice-row">
                <button
                  type="button"
                  disabled={feedback !== null}
                  className={`choice-btn ${rhythmSinus === 'sinus' ? 'selected' : ''}`}
                  onClick={() => setRhythmSinus('sinus')}
                >
                  Sinus (Upright P → every QRS)
                </button>
                <button
                  type="button"
                  disabled={feedback !== null}
                  className={`choice-btn ${rhythmSinus === 'non_sinus' ? 'selected' : ''}`}
                  onClick={() => setRhythmSinus('non_sinus')}
                >
                  Non-Sinus / Dropped Beats
                </button>
              </div>
            </div>
          )}

          {askPr && (
            <div className={`question-box ${feedback ? (feedback.prOk ? 'is-correct' : 'is-wrong') : ''}`}>
              <div className="q-head">
                <h4>3. PR Interval</h4>
                {feedback && (
                  <span className="q-badge">
                    {feedback.prOk ? '✓ Correct' : `✗ ${t.prMs ? `${t.prMs} ms` : 'Absent / Variable'}`}
                  </span>
                )}
              </div>
              <div className="choice-row">
                {(
                  [
                    ['short', 'Short (<120 ms)'],
                    ['normal', 'Normal (120–200 ms)'],
                    ['prolonged', 'Prolonged (>200 ms)'],
                    ['absent_or_variable', 'Absent / Variable'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    disabled={feedback !== null}
                    className={`choice-btn ${prAnswer === val ? 'selected' : ''}`}
                    onClick={() => setPrAnswer(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {askQrs && (
            <div className={`question-box ${feedback ? (feedback.qrsOk ? 'is-correct' : 'is-wrong') : ''}`}>
              <div className="q-head">
                <h4>4. QRS Length</h4>
                {feedback && <span className="q-badge">{feedback.qrsOk ? '✓ Correct' : `✗ ${t.qrsMs} ms (${t.qrsCategory})`}</span>}
              </div>
              <div className="choice-row">
                <button
                  type="button"
                  disabled={feedback !== null}
                  className={`choice-btn ${qrsAnswer === 'narrow' ? 'selected' : ''}`}
                  onClick={() => setQrsAnswer('narrow')}
                >
                  Narrow (&lt;120 ms / &lt;3 small boxes)
                </button>
                <button
                  type="button"
                  disabled={feedback !== null}
                  className={`choice-btn ${qrsAnswer === 'wide' ? 'selected' : ''}`}
                  onClick={() => setQrsAnswer('wide')}
                >
                  Wide (≥120 ms / ≥3 small boxes)
                </button>
              </div>
            </div>
          )}

          {askAxis && (
            <div className={`question-box ${feedback ? (feedback.axisOk ? 'is-correct' : 'is-wrong') : ''}`}>
              <div className="q-head">
                <h4>5. Cardiac Axis (Check Leads I &amp; aVF)</h4>
                {feedback && (
                  <span className="q-badge">
                    {feedback.axisOk ? '✓ Correct' : `✗ ${t.axisCategory.toUpperCase()} (${t.axisDeg}°)`}
                  </span>
                )}
              </div>
              <div className="choice-row">
                {(
                  [
                    ['normal', 'Normal (-30° to +90°)'],
                    ['lad', 'Left Axis Deviation (LAD)'],
                    ['rad', 'Right Axis Deviation (RAD)'],
                    ['extreme', 'Extreme Axis'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    disabled={feedback !== null}
                    className={`choice-btn ${axisAnswer === val ? 'selected' : ''}`}
                    onClick={() => setAxisAnswer(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="drill-action-bar">
          {feedback === null ? (
            <button type="button" className="btn btn-primary btn-lg" disabled={!canSubmit} onClick={handleCheck}>
              Check Answers
            </button>
          ) : (
            <button type="button" className="btn btn-primary btn-lg" onClick={() => resetFormForNext()}>
              Next Endless Procedural EKG →
            </button>
          )}
          <button type="button" className="btn btn-outline" onClick={() => resetFormForNext()}>
            Skip / New Random EKG
          </button>
        </div>

        {/* Mathematical Explanation Panel after Submission */}
        {feedback && (
          <div className="explanation-panel">
            <div className="explanation-text">
              <h4>
                {feedback.allCheckedOk ? '🎉 Nailed it! Exact Mathematical Breakdown' : '📐 Step-by-Step Mathematical Breakdown'}
              </h4>
              <ul className="math-list">
                <li>
                  <strong>Rate:</strong>{' '}
                  {t.rhythmRegular
                    ? `R-R = ${meanRrMs} ms (${largeBoxesRr} large boxes) → 300 ÷ ${largeBoxesRr} = ${t.heartRateBpm} bpm (${t.rateCategory}).`
                    : `Irregular rhythm across 10s strip → average ventricular rate ≈ ${t.heartRateBpm} bpm (${t.rateCategory}).`}
                </li>
                <li>
                  <strong>Rhythm:</strong> {t.rhythmRegular ? 'Regular R-R intervals' : 'Irregular R-R intervals'},{' '}
                  {t.isSinus ? 'every QRS is preceded by a normal upright P wave (Sinus).' : 'non-sinus conduction (missing P waves or dropped beats).'}
                </li>
                <li>
                  <strong>PR Interval:</strong>{' '}
                  {t.prMs !== null
                    ? `${t.prMs} ms = ${(t.prMs / 40).toFixed(1)} small boxes (${t.prCategory.toUpperCase()}).`
                    : 'Absent or progressively changing / dissociated PR interval.'}
                </li>
                <li>
                  <strong>QRS Length:</strong> {t.qrsMs} ms = {(t.qrsMs / 40).toFixed(1)} small boxes (
                  {t.qrsCategory === 'narrow' ? 'Normal < 120 ms' : 'Wide ≥ 120 ms'}).
                </li>
                <li>
                  <strong>Cardiac Axis:</strong> Mean vector at <strong>{t.axisDeg}°</strong> ({t.axisCategory.toUpperCase()}).{' '}
                  {t.axisCategory === 'normal' && 'Lead I is positive (+) and Lead aVF is positive (+).'}
                  {t.axisCategory === 'lad' && 'Lead I is positive (+), Lead aVF is negative (−), and Lead II is negative (−).'}
                  {t.axisCategory === 'rad' && 'Lead I is negative (−) and Lead aVF is positive (+).'}
                  {t.axisCategory === 'extreme' && 'Both Lead I and Lead aVF are negative (−).'}
                </li>
              </ul>
            </div>
            <div className="explanation-compass">
              <HexaxialCompass axisDeg={t.axisDeg} highlightedLeads={['I', 'aVF', 'II']} size={200} />
            </div>
          </div>
        )}
      </section>

      <div className="stage-cta-bar">
        <div>
          <strong>Comfortable measuring intervals &amp; axis?</strong>
          <span className="muted-text"> Move to Stage 3 to learn every hallmark EKG abnormality and inspect representative 12-lead models.</span>
        </div>
        <button type="button" className="btn btn-teal btn-lg" onClick={onGoToAtlas}>
          Explore Abnormalities Atlas →
        </button>
      </div>
    </div>
  );
};
