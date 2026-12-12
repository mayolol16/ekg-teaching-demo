import React, { useMemo, useState } from 'react';
import { CardiacConductionModel } from '../components/CardiacConductionModel';
import { EcgPaperCanvas } from '../components/EcgPaperCanvas';
import { ABNORMALITY_CHAPTERS, CONDITION_CATALOG } from '../ecg/catalog';
import { buildParamsForCondition } from '../ecg/generators';
import { createPrng } from '../ecg/prng';
import {
  BOX_INTERVALS,
  createInitialSrsState,
  generateMcqOptions,
  getCandidatePool,
  loadSrsState,
  recordSrsAnswer,
  saveSrsState,
  selectNextSrsCondition,
  SelectionReason,
  SpacedRepetitionState,
} from '../ecg/spacedRepetition';
import { synthesizeEcg } from '../ecg/synthesizer';
import { AbnormalityChapter, ConditionId, EcgRecording, LeadName } from '../ecg/types';

interface AbnormalityChallengeModuleProps {
  theme: 'paper' | 'monitor';
  onSelectLead: (lead: LeadName, recording: EcgRecording) => void;
}

const REASON_LABELS: Record<SelectionReason, { label: string; cls: string }> = {
  new: { label: '🆕 New Condition', cls: 'badge-blue' },
  review_missed: { label: '🔁 Spaced Review (Missed Earlier)', cls: 'badge-red' },
  spaced_check: { label: '📈 Mastery Check', cls: 'badge-teal' },
  missed_drill: { label: '🎯 Missed Focus Drill', cls: 'badge-red' },
};

export const AbnormalityChallengeModule: React.FC<AbnormalityChallengeModuleProps> = ({
  theme,
  onSelectLead,
}) => {
  const [srsState, setSrsState] = useState<SpacedRepetitionState>(() => loadSrsState());
  const [enabledChapters, setEnabledChapters] = useState<AbnormalityChapter[]>(
    ABNORMALITY_CHAPTERS.map((c) => c.id)
  );
  const [includeNormal, setIncludeNormal] = useState(true);
  const [drillMissedOnly, setDrillMissedOnly] = useState(false);
  const [showTracker, setShowTracker] = useState(false);

  const [seed, setSeed] = useState<number>(() => (Date.now() ^ 0x5a5a5a) & 0x7fffffff);
  const [calipersOn, setCalipersOn] = useState(false);
  const [hintActive, setHintActive] = useState(false);

  // Pick the active case & MCQ options deterministically from seed + snapshot of srsState at case start
  const [caseSnapshot, setCaseSnapshot] = useState<SpacedRepetitionState>(() => loadSrsState());

  const candidatePool = useMemo(
    () => getCandidatePool(enabledChapters, includeNormal),
    [enabledChapters, includeNormal]
  );

  const activeCase = useMemo(() => {
    const rng = createPrng(seed);
    const { conditionId, reason } = selectNextSrsCondition(
      caseSnapshot,
      candidatePool,
      rng,
      drillMissedOnly
    );
    const mcqOptions = generateMcqOptions(conditionId, candidatePool, rng, 5);
    const recording = synthesizeEcg(buildParamsForCondition(conditionId, seed, 0.08));
    return { conditionId, reason, mcqOptions, recording };
  }, [seed, caseSnapshot, candidatePool, drillMissedOnly]);

  const [selectedChoice, setSelectedChoice] = useState<ConditionId | null>(null);
  const [srsFeedback, setSrsFeedback] = useState<{
    isCorrect: boolean;
    nextBox: number;
    intervalCases: number;
  } | null>(null);

  const startNextCase = (nextStateSnapshot: SpacedRepetitionState = srsState) => {
    setCaseSnapshot(nextStateSnapshot);
    setSeed((s) => (s * 1664525 + 1013904223) >>> 0 || 777777);
    setSelectedChoice(null);
    setSrsFeedback(null);
    setHintActive(false);
  };

  const toggleChapter = (id: AbnormalityChapter) => {
    setEnabledChapters((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((c) => c !== id);
      }
      return [...prev, id];
    });
    startNextCase();
  };

  const handleSelectMcq = (chosenId: ConditionId) => {
    if (srsFeedback !== null) return;
    setSelectedChoice(chosenId);
    const isCorrect = chosenId === activeCase.conditionId;
    const { nextState, nextBox, intervalCases } = recordSrsAnswer(
      srsState,
      activeCase.conditionId,
      isCorrect
    );
    setSrsState(nextState);
    saveSrsState(nextState);
    setSrsFeedback({ isCorrect, nextBox, intervalCases });
  };

  const handleResetSrs = () => {
    const fresh = createInitialSrsState();
    setSrsState(fresh);
    saveSrsState(fresh);
    startNextCase(fresh);
  };

  const t = activeCase.recording.truth;
  const trueMeta = CONDITION_CATALOG[t.conditionId];
  const reasonBadge = REASON_LABELS[activeCase.reason];

  // Derived SRS summary counts
  const allConditions = Object.keys(CONDITION_CATALOG) as ConditionId[];
  const missedCount = allConditions.filter(
    (id) => srsState.mastery[id].wrong > 0 && srsState.mastery[id].box <= 2
  ).length;
  const masteredCount = allConditions.filter(
    (id) => srsState.mastery[id].attempts > 0 && srsState.mastery[id].box >= 4
  ).length;
  const accuracyPct =
    srsState.totalAnswered === 0
      ? '—'
      : `${Math.round((srsState.totalCorrect / srsState.totalAnswered) * 100)}%`;

  return (
    <div className="module-stack">
      {/* Header & Spaced Repetition Dashboard */}
      <section className="card">
        <div className="module-top-row">
          <div>
            <div className="badge-row">
              <span className="badge badge-red">Stage 4 · Spaced-Repetition MCQ Mastery</span>
              <span className={`badge ${reasonBadge.cls}`}>{reasonBadge.label}</span>
            </div>
            <h2>Identify the 12-Lead EKG Diagnosis (Multiple Choice)</h2>
            <p className="muted-text">
              Every missed EKG is dropped to Box 1 and re-generated with a fresh mathematical trace in 2 cases; correct answers advance through Leitner Boxes 1–5 with expanding review intervals.
            </p>
          </div>
          <div className="stats-strip">
            <div className="stat-pill">
              <span>Streak</span>
              <strong>{srsState.streak} 🔥</strong>
            </div>
            <div className="stat-pill">
              <span>Answered</span>
              <strong>{srsState.totalAnswered}</strong>
            </div>
            <div className="stat-pill">
              <span>Accuracy</span>
              <strong>{accuracyPct}</strong>
            </div>
            <div className="stat-pill">
              <span>Review Queue</span>
              <strong>{missedCount}</strong>
            </div>
            <div className="stat-pill">
              <span>Mastered</span>
              <strong>{masteredCount}/21</strong>
            </div>
          </div>
        </div>

        {/* Chapter Filter & SRS Controls */}
        <div className="toolbar-row">
          <div className="pill-tabs compact">
            {ABNORMALITY_CHAPTERS.map((ch) => {
              const active = enabledChapters.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={`pill-tab ${active ? 'active' : ''}`}
                  onClick={() => toggleChapter(ch.id)}
                >
                  {active ? '✓ ' : ''}
                  {ch.title}
                </button>
              );
            })}
          </div>

          <div className="toolbar-actions">
            <button
              type="button"
              className={`btn btn-sm ${drillMissedOnly ? 'btn-primary' : 'btn-outline'}`}
              disabled={missedCount === 0 && !drillMissedOnly}
              onClick={() => {
                setDrillMissedOnly((v) => !v);
                startNextCase();
              }}
              title="Prioritize only conditions you missed recently"
            >
              {drillMissedOnly ? `✓ Drilling Missed (${missedCount})` : `Drill Missed (${missedCount})`}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${includeNormal ? 'btn-teal' : 'btn-outline'}`}
              onClick={() => {
                setIncludeNormal((v) => !v);
                startNextCase();
              }}
            >
              {includeNormal ? '✓ Normal Included' : 'Abnormal Only'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${calipersOn ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setCalipersOn((v) => !v)}
            >
              {calipersOn ? '✓ Calipers' : 'Calipers'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${hintActive ? 'btn-primary' : 'btn-outline'}`}
              disabled={srsFeedback !== null}
              onClick={() => setHintActive((v) => !v)}
            >
              {hintActive ? 'Hint On' : 'Hint: Key Leads'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${showTracker ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setShowTracker((v) => !v)}
            >
              {showTracker ? 'Hide Mastery Tracker' : '📊 Mastery Tracker'}
            </button>
          </div>
        </div>

        {/* Collapsible Per-Condition Spaced Repetition Tracker */}
        {showTracker && (
          <div className="srs-tracker-drawer">
            <div className="srs-drawer-head">
              <div>
                <strong>Spaced Repetition Mastery Tracker (Leitner Boxes 1–5)</strong>
                <p className="muted-text">
                  Box intervals: Box 1 = {BOX_INTERVALS[1]} cases · Box 2 = {BOX_INTERVALS[2]} · Box 3 ={' '}
                  {BOX_INTERVALS[3]} · Box 4 = {BOX_INTERVALS[4]} · Box 5 = {BOX_INTERVALS[5]} cases.
                </p>
              </div>
              <button type="button" className="btn btn-sm btn-outline" onClick={handleResetSrs}>
                Reset Progress
              </button>
            </div>
            <div className="srs-grid">
              {allConditions.map((id) => {
                const m = srsState.mastery[id];
                const meta = CONDITION_CATALOG[id];
                const isDue = m.attempts > 0 && m.dueAtIndex <= srsState.caseIndex;
                return (
                  <div
                    key={id}
                    className={`srs-item ${m.lastResult === 'wrong' ? 'is-missed' : ''} ${
                      m.box >= 4 && m.attempts > 0 ? 'is-mastered' : ''
                    }`}
                  >
                    <div className="srs-item-top">
                      <strong>{meta.shortName}</strong>
                      <span className="srs-box-pill">Box {m.box}</span>
                    </div>
                    <div className="srs-item-stats">
                      <span className="pos-text">✓ {m.correct}</span>
                      <span className="neg-text">✗ {m.wrong}</span>
                      <span className="muted-text">
                        {m.attempts === 0 ? 'Unseen' : isDue ? 'Due now' : `Due in ${m.dueAtIndex - srsState.caseIndex}`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Live 12-Lead Challenge Strip */}
        <EcgPaperCanvas
          recording={activeCase.recording}
          layout="12-lead"
          theme={theme}
          calipersEnabled={calipersOn}
          showAnnotations={srsFeedback !== null}
          highlightedLeads={srsFeedback !== null || hintActive ? trueMeta.keyLeads : []}
          reciprocalLeads={srsFeedback !== null ? trueMeta.reciprocalLeads : []}
          onSelectLead={(lead) => onSelectLead(lead, activeCase.recording)}
        />
        <div className="canvas-hint-bar">
          <span>Click any of the 12 leads to inspect at 2.5× magnification with a Normal Sinus overlay.</span>
          <span className="mono-id">Case #{srsState.caseIndex + 1} · Seed #{seed}</span>
        </div>
      </section>

      {/* Multiple-Choice Answer Section & Post-Answer Heart + Readout */}
      <section className="card">
        <div className="mcq-header-row">
          <div>
            <h4>Select the Best Diagnosis (Multiple Choice)</h4>
            <p className="muted-text">
              Read systematically: Rate → Rhythm → Axis → PR → QRS → ST/T/QT.
            </p>
          </div>
          <div className="challenge-submit-actions">
            {srsFeedback !== null ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={() => startNextCase()}>
                Next Spaced-Repetition Case →
              </button>
            ) : (
              <button type="button" className="btn btn-outline" onClick={() => startNextCase()}>
                Skip Case
              </button>
            )}
          </div>
        </div>

        <div className="mcq-list challenge-mcq-grid">
          {activeCase.mcqOptions.map((optionId, idx) => {
            const meta = CONDITION_CATALOG[optionId];
            const isAnswered = srsFeedback !== null;
            const isSelected = selectedChoice === optionId;
            const isTrue = optionId === activeCase.conditionId;
            let stateClass = '';
            if (isAnswered) {
              if (isTrue) stateClass = 'mcq-correct';
              else if (isSelected) stateClass = 'mcq-wrong';
            }

            return (
              <button
                key={optionId}
                type="button"
                disabled={isAnswered}
                className={`mcq-option ${stateClass}`}
                onClick={() => handleSelectMcq(optionId)}
              >
                <span className="mcq-letter">{String.fromCharCode(65 + idx)}</span>
                <span className="mcq-text">
                  <strong>{meta.name}</strong>
                </span>
                {isAnswered && isTrue && <span className="mcq-tag ok">Correct Answer</span>}
                {isAnswered && isSelected && !isTrue && <span className="mcq-tag bad">Your Pick</span>}
              </button>
            );
          })}
        </div>

        {/* Post-Answer Systematic Readout + Heart Model */}
        {srsFeedback && (
          <div className={`result-banner ${srsFeedback.isCorrect ? 'pass' : 'fail'}`}>
            <div className="result-headline">
              <div>
                <div className="badge-row">
                  <span className={`urgency-badge urgency-${trueMeta.urgency}`}>{trueMeta.urgencyLabel}</span>
                  <span className="step-chip">
                    {srsFeedback.isCorrect
                      ? `SRS: Promoted to Box ${srsFeedback.nextBox} (review in ${srsFeedback.intervalCases} cases)`
                      : `SRS: Dropped to Box 1 (re-queued in ${srsFeedback.intervalCases} cases)`}
                  </span>
                </div>
                <h3>
                  {srsFeedback.isCorrect
                    ? `✓ Correct: ${trueMeta.name}`
                    : `✗ Correct Diagnosis: ${trueMeta.name}`}
                </h3>
              </div>
              <div className="step-chip">{trueMeta.systematicStep}</div>
            </div>

            <div className="systematic-readout-grid">
              <div className="sys-cell">
                <span>1. Rate</span>
                <strong>
                  {t.heartRateBpm} bpm ({t.rateCategory})
                </strong>
              </div>
              <div className="sys-cell">
                <span>2. Rhythm</span>
                <strong>
                  {t.rhythmRegular ? 'Regular' : 'Irregular'} · {t.isSinus ? 'Sinus' : 'Non-Sinus'}
                </strong>
              </div>
              <div className="sys-cell">
                <span>3. Axis</span>
                <strong>
                  {t.axisDeg}° ({t.axisCategory.toUpperCase()})
                </strong>
              </div>
              <div className="sys-cell">
                <span>4. PR Interval</span>
                <strong>{t.prMs ? `${t.prMs} ms` : 'Absent / Variable'}</strong>
              </div>
              <div className="sys-cell">
                <span>5. QRS Width</span>
                <strong>
                  {t.qrsMs} ms ({t.qrsCategory})
                </strong>
              </div>
              <div className="sys-cell">
                <span>6. QTc &amp; Key Leads</span>
                <strong>
                  {t.qtcMs} ms · {trueMeta.keyLeads.join(', ')}
                </strong>
              </div>
            </div>

            <div className="atlas-columns-3">
              <div className="atlas-col">
                <h4>Why this fits {trueMeta.shortName}:</h4>
                <ul className="criteria-list">
                  {trueMeta.criteria.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              <div className="atlas-col">
                <div className="teaching-callout neutral">
                  <strong>Clinical Pearl</strong>
                  <p>{trueMeta.clinicalPearl}</p>
                </div>
              </div>
              <div className="atlas-col">
                <CardiacConductionModel conditionId={t.conditionId} compact />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
