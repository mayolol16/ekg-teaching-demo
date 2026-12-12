import React, { useMemo, useState } from 'react';
import { CardiacConductionModel } from '../components/CardiacConductionModel';
import { EcgPaperCanvas } from '../components/EcgPaperCanvas';
import { ABNORMALITY_CHAPTERS, CONDITION_CATALOG } from '../ecg/catalog';
import { generateRepresentativeCase } from '../ecg/generators';
import { AbnormalityChapter, ConditionId, EcgRecording, LeadName } from '../ecg/types';

interface AbnormalitiesAtlasModuleProps {
  theme: 'paper' | 'monitor';
  onSelectLead: (lead: LeadName, recording: EcgRecording) => void;
  onGoToChallenge: () => void;
}

const CHAPTER_CONDITIONS: Record<AbnormalityChapter, ConditionId[]> = {
  rhythm: ['sinus_brady', 'sinus_tachy', 'afib', 'aflutter', 'vtach'],
  av_blocks: ['av_block_1', 'av_block_2_mobitz1', 'av_block_2_mobitz2', 'av_block_3', 'wpw'],
  qrs_conduction: ['rbbb', 'lbbb', 'lvh'],
  st_ischemia: ['stemi_inferior', 'stemi_anterior', 'stemi_lateral', 'pericarditis', 'nstemi_ischemia'],
  twave_qt: ['hyperkalemia', 'long_qt'],
};

export const AbnormalitiesAtlasModule: React.FC<AbnormalitiesAtlasModuleProps> = ({
  theme,
  onSelectLead,
  onGoToChallenge,
}) => {
  const [chapter, setChapter] = useState<AbnormalityChapter>('st_ischemia');
  const [conditionId, setConditionId] = useState<ConditionId>('stemi_inferior');
  const [seed, setSeed] = useState(101);
  const [highlightKeyLeads, setHighlightKeyLeads] = useState(true);
  const [showBrackets, setShowBrackets] = useState(false);
  const [calipersOn, setCalipersOn] = useState(false);

  const recording = useMemo(
    () => generateRepresentativeCase(conditionId, seed, 0.04),
    [conditionId, seed]
  );

  const meta = CONDITION_CATALOG[conditionId];
  const chapterMeta = ABNORMALITY_CHAPTERS.find((c) => c.id === chapter)!;

  const handleSelectChapter = (nextChapter: AbnormalityChapter) => {
    setChapter(nextChapter);
    setConditionId(CHAPTER_CONDITIONS[nextChapter][0]);
    setSeed((s) => s + 17);
  };

  const handleSelectCondition = (id: ConditionId) => {
    setConditionId(id);
    setSeed((s) => s + 17);
  };

  const t = recording.truth;

  return (
    <div className="module-stack">
      <section className="card">
        <div className="module-top-row">
          <div>
            <span className="badge badge-teal">Stage 3 · Representative Pathology Atlas (20 Conditions)</span>
            <h2>Hallmark EKG Abnormalities &amp; Live Mathematical Models</h2>
            <p className="muted-text">
              Explore every major abnormality in the systematic 12-lead workflow. Each trace is generated live from mathematical models — click <strong>Regenerate Variation</strong> to inspect fresh variations or click any lead to compare against a normal beat.
            </p>
          </div>
        </div>

        {/* Chapter Tabs */}
        <div className="chapter-tab-grid" role="tablist" aria-label="Abnormality chapters">
          {ABNORMALITY_CHAPTERS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={chapter === ch.id}
              className={`chapter-tab ${chapter === ch.id ? 'active' : ''}`}
              onClick={() => handleSelectChapter(ch.id)}
            >
              <div className="ch-top">
                <strong>{ch.title}</strong>
                <span className="ch-time">{ch.stepBadge}</span>
              </div>
              <small>{ch.subtitle}</small>
            </button>
          ))}
        </div>

        {/* Condition Selector Pills inside Chapter */}
        <div className="pill-tabs" role="tablist" aria-label="Conditions in chapter">
          {CHAPTER_CONDITIONS[chapter].map((id) => {
            const c = CONDITION_CATALOG[id];
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={conditionId === id}
                className={`pill-tab ${conditionId === id ? 'active' : ''}`}
                onClick={() => handleSelectCondition(id)}
              >
                {c.shortName}
              </button>
            );
          })}
        </div>

        {/* Atlas Canvas Toolbar */}
        <div className="toolbar-row">
          <div className="toolbar-actions">
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => setSeed((s) => (s * 1664525 + 1013904223) >>> 0 || 999)}
            >
              ↻ Regenerate Variation
            </button>
            <button
              type="button"
              className={`btn btn-sm ${highlightKeyLeads ? 'btn-teal' : 'btn-outline'}`}
              onClick={() => setHighlightKeyLeads((v) => !v)}
            >
              {highlightKeyLeads ? '✓ Highlight Key Leads' : 'Highlight Key Leads'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${showBrackets ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setShowBrackets((v) => !v)}
            >
              {showBrackets ? '✓ Interval Brackets' : 'Interval Brackets'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${calipersOn ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setCalipersOn((v) => !v)}
            >
              {calipersOn ? '✓ Calipers' : 'Calipers'}
            </button>
          </div>

          <div className="key-lead-zooms">
            <span className="muted-text">Inspect key lead:</span>
            {meta.keyLeads.slice(0, 4).map((lead) => (
              <button
                key={lead}
                type="button"
                className="lead-chip clickable"
                onClick={() => onSelectLead(lead, recording)}
              >
                {lead} 🔍
              </button>
            ))}
          </div>
        </div>

        {/* Live 12-Lead Canvas */}
        <EcgPaperCanvas
          recording={recording}
          layout="12-lead"
          theme={theme}
          calipersEnabled={calipersOn}
          showAnnotations={showBrackets}
          highlightedLeads={highlightKeyLeads ? meta.keyLeads : []}
          reciprocalLeads={highlightKeyLeads ? meta.reciprocalLeads : []}
          onSelectLead={(lead) => onSelectLead(lead, recording)}
        />
        <div className="canvas-hint-bar">
          <span>
            {highlightKeyLeads && (
              <>
                <strong style={{ color: '#DC2626' }}>Solid boxes</strong> = Primary diagnostic leads
                {meta.reciprocalLeads.length > 0 && (
                  <>
                    {' · '}
                    <strong style={{ color: '#D97706' }}>Dashed boxes</strong> = Reciprocal leads
                  </>
                )}
                {' · '}
              </>
            )}
            Click any lead to compare directly against a Normal Sinus beat.
          </span>
          <span className="mono-id">
            {chapterMeta.title} · Seed #{seed}
          </span>
        </div>
      </section>

      {/* Clinical Teaching Breakdown Card */}
      <section className="card atlas-detail-card">
        <div className="atlas-head">
          <div>
            <div className="badge-row">
              <span className={`urgency-badge urgency-${meta.urgency}`}>{meta.urgencyLabel}</span>
              <span className="step-chip">{meta.systematicStep}</span>
            </div>
            <h3>{meta.name}</h3>
          </div>

          <div className="telemetry-grid">
            <div className="tele-item">
              <span>Rate</span>
              <strong>{t.heartRateBpm} bpm</strong>
            </div>
            <div className="tele-item">
              <span>Rhythm</span>
              <strong>{t.rhythmRegular ? 'Regular' : 'Irregular'}</strong>
            </div>
            <div className="tele-item">
              <span>PR</span>
              <strong>{t.prMs ? `${t.prMs} ms` : 'Absent/Var'}</strong>
            </div>
            <div className="tele-item">
              <span>QRS</span>
              <strong>{t.qrsMs} ms</strong>
            </div>
            <div className="tele-item">
              <span>QTc</span>
              <strong>{t.qtcMs} ms</strong>
            </div>
            <div className="tele-item">
              <span>Axis</span>
              <strong>{t.axisDeg}°</strong>
            </div>
          </div>
        </div>

        <div className="atlas-columns-3">
          <div className="atlas-col">
            <h4>Hallmark Diagnostic Criteria</h4>
            <ul className="criteria-list">
              {meta.criteria.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="atlas-col">
            <div className="teaching-callout">
              <strong>Electrophysiology Mechanism</strong>
              <p>{meta.mechanism}</p>
            </div>
            <div className="teaching-callout neutral">
              <strong>Clinical &amp; Systematic Pearl</strong>
              <p>{meta.clinicalPearl}</p>
            </div>
          </div>

          <div className="atlas-col">
            <CardiacConductionModel conditionId={conditionId} />
          </div>
        </div>
      </section>

      <div className="stage-cta-bar">
        <div>
          <strong>Ready for the final endless diagnostic test?</strong>
          <span className="muted-text"> Identify normal vs. abnormal 12-lead EKGs across randomized procedural cases.</span>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={onGoToChallenge}>
          Launch Endless Abnormality Challenge →
        </button>
      </div>
    </div>
  );
};
