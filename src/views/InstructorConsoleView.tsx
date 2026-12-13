import React, { useEffect, useMemo, useState } from 'react';
import { CardiacConductionModel } from '../components/CardiacConductionModel';
import { CanvasToolMode, EcgPaperCanvas } from '../components/EcgPaperCanvas';
import { HeartTerritoryDiagram } from '../components/HeartTerritoryDiagram';
import { HexaxialCompass } from '../components/HexaxialCompass';
import { LeadVectorLab } from '../components/LeadVectorLab';
import { QrJoinModal } from '../components/QrJoinModal';
import { SyncSettingsModal } from '../components/SyncSettingsModal';
import {
  buildCustomClassroomCase,
  CLASSROOM_CASES,
  ClassroomCase,
  getShuffledCaseChoices,
} from '../classroom/classroomCases';
import {
  generateRoomCode,
  OrientTab,
  OrientWavePhase,
  roomSession,
  RoomSnapshot,
} from '../classroom/roomSession';
import {
  getInstructorPasscode,
  isDefaultPasscode,
  isInstructorAuthed,
  setInstructorAuthed,
} from '../classroom/syncConfig';
import { CONDITION_CATALOG, LEAD_TERRITORIES } from '../ecg/catalog';
import { buildParamsForCondition } from '../ecg/generators';
import { synthesizeEcg } from '../ecg/synthesizer';
import { ConditionId, EcgRecording, LeadName } from '../ecg/types';
import { ClassroomAnalyticsView } from './ClassroomAnalyticsView';

interface InstructorConsoleViewProps {
  theme: 'paper' | 'monitor';
  onSelectLead: (lead: LeadName, recording: EcgRecording) => void;
}

const ROOM_STORAGE_KEY = 'ekg_last_instructor_room';

const WAVE_PHASES: Array<{ id: OrientWavePhase; label: string }> = [
  { id: 'p', label: '1. P Wave (SA → Atria)' },
  { id: 'pr', label: '2. PR Interval (AV Delay)' },
  { id: 'qrs', label: '3. QRS (His-Purkinje)' },
  { id: 'st', label: '4. ST Segment (Plateau)' },
  { id: 't', label: '5. T Wave (Repol.)' },
  { id: 'qt', label: '6. QT Interval' },
];

export const InstructorConsoleView: React.FC<InstructorConsoleViewProps> = ({
  theme,
  onSelectLead,
}) => {
  const [authed, setAuthed] = useState<boolean>(() => isInstructorAuthed());
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [connError, setConnError] = useState('');

  const [tab, setTab] = useState<'classroom' | 'analytics'>('classroom');
  const [projectorMode, setProjectorMode] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [slideTool, setSlideTool] = useState<CanvasToolMode>('none');
  const [labelDraft, setLabelDraft] = useState('');
  const [snap, setSnap] = useState<RoomSnapshot>(() => roomSession.getSnapshot());

  useEffect(() => {
    const unsub = roomSession.subscribe(setSnap);
    return () => unsub();
  }, []);

  const connectInstructorRoom = async (forceNewCode = false) => {
    let code = '';
    if (!forceNewCode) {
      try {
        code = window.sessionStorage.getItem(ROOM_STORAGE_KEY) || '';
      } catch {
        // ignore
      }
    }
    if (!code) {
      code = generateRoomCode();
      try {
        window.sessionStorage.setItem(ROOM_STORAGE_KEY, code);
      } catch {
        // ignore
      }
    }
    try {
      setConnError('');
      await roomSession.connect(code, 'instructor', 'Instructor', true);
    } catch (err) {
      setConnError(err instanceof Error ? err.message : 'Could not connect classroom room.');
    }
  };

  useEffect(() => {
    if (!authed) return;
    if (roomSession.roomCode && roomSession.role === 'instructor') return;
    void connectInstructorRoom(false);
  }, [authed]);

  const rs = snap.state;

  const activeCase: ClassroomCase = useMemo(() => {
    if (rs.customConditionId) {
      return buildCustomClassroomCase(rs.customConditionId, rs.caseSeed);
    }
    return CLASSROOM_CASES.find((c) => c.id === rs.caseId) ?? CLASSROOM_CASES[0];
  }, [rs.customConditionId, rs.caseId, rs.caseSeed]);

  const shuffledChoices = useMemo(
    () => getShuffledCaseChoices(activeCase, snap.roomCode || activeCase.id),
    [activeCase, snap.roomCode]
  );

  const caseRecording = useMemo(
    () => synthesizeEcg(buildParamsForCondition(activeCase.conditionId, rs.caseSeed || activeCase.defaultSeed, 0.06)),
    [activeCase, rs.caseSeed]
  );

  const orientNormalEcg = useMemo(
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

  const activeTerritory = useMemo(
    () => LEAD_TERRITORIES.find((t) => t.id === rs.orientTerritoryId) ?? LEAD_TERRITORIES[0],
    [rs.orientTerritoryId]
  );

  const targetCanvasId =
    rs.mode === 'orient' ? `orient-${rs.orientTab}` : activeCase.id;

  const currentPointer =
    rs.livePointer && rs.livePointer.targetId === targetCanvasId ? rs.livePointer : null;
  const currentPins = rs.annotations?.[targetCanvasId] || [];

  const handleCanvasMark = (xPct: number, yPct: number) => {
    if (slideTool === 'point') {
      void roomSession.updateRoomState({
        livePointer: { xPct, yPct, targetId: targetCanvasId, ts: Date.now() },
      });
    } else if (slideTool === 'label') {
      const text = labelDraft.trim() || `Pin ${currentPins.length + 1}`;
      const nextPins = [
        ...currentPins,
        { id: `pin-${Date.now()}`, xPct, yPct, text },
      ];
      void roomSession.updateRoomState({
        annotations: { ...rs.annotations, [targetCanvasId]: nextPins },
      });
      setLabelDraft('');
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput.trim() === getInstructorPasscode()) {
      setInstructorAuthed(true);
      setAuthError('');
      setAuthed(true);
    } else {
      setAuthError('Incorrect passcode. Please try again.');
    }
  };

  if (!authed) {
    return (
      <section className="card auth-gate-card">
        <span className="badge badge-blue">Faculty Access</span>
        <h2>Instructor Teaching Console</h2>
        <p className="muted-text">
          Enter the instructor passcode to start a live synced classroom, point directly on 12-lead EKGs, launch class polls, and monitor student progress.
        </p>
        {isDefaultPasscode() && (
          <div className="teaching-callout neutral">
            <strong>Default Passcode: <code>EKG101</code></strong>
            <p>You can customize this passcode anytime inside Sync &amp; Settings once logged in.</p>
          </div>
        )}
        <form onSubmit={handleUnlock} className="inline-input-row">
          <input
            id="inst-passcode-input"
            name="instructorPasscode"
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder="Enter passcode..."
            className="text-input"
            autoFocus
          />
          <button type="submit" className="btn btn-primary">
            Unlock Console →
          </button>
        </form>
        {authError && <p className="neg-text">{authError}</p>}
      </section>
    );
  }

  const code = snap.roomCode || '…';
  const joinUrl = `${window.location.origin}${window.location.pathname}#/join/${encodeURIComponent(code)}`;
  const voteSummary = roomSession.getVoteSummary(activeCase.id, shuffledChoices);
  const trueMeta = CONDITION_CATALOG[activeCase.conditionId];
  const t = caseRecording.truth;

  // Pick dynamic talking points for wrong distractors that received votes
  const activeTalkingPoints = Object.entries(activeCase.talkingPoints)
    .filter(([choice]) => (voteSummary.counts[choice] || 0) > 0)
    .map(([choice, note]) => ({
      choice: CONDITION_CATALOG[choice as ConditionId]?.shortName || choice,
      count: voteSummary.counts[choice] || 0,
      note: note!,
    }));

  return (
    <div className={`module-stack ${projectorMode ? 'projector-mode' : ''}`}>
      {/* Classroom Session Bar */}
      <section className="card session-bar">
        <div className="session-bar-left">
          <span className="room-pill">ROOM {code}</span>
          <span className={`sync-badge ${snap.transport === 'firebase' ? '' : 'warn'}`}>
            <span className="sync-dot" />
            {snap.transport === 'firebase' ? 'Firebase Live' : 'Local Multi-Tab Sync'}
          </span>
          <span className="mono-id">
            {snap.studentCount} student{snap.studentCount === 1 ? '' : 's'} connected
          </span>
        </div>

        <div className="toolbar-actions">
          <button type="button" className="btn btn-sm btn-teal" onClick={() => setShowQrModal(true)}>
            QR Code
          </button>
          <a
            href={joinUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-outline"
          >
            Open Student Tab ↗
          </a>
          <button
            type="button"
            className="btn btn-sm btn-outline instructor-only"
            onClick={() => void connectInstructorRoom(true)}
          >
            New Room
          </button>
          <button
            type="button"
            className={`btn btn-sm ${projectorMode ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setProjectorMode((p) => !p)}
          >
            {projectorMode ? 'Exit Projector' : 'Projector Mode'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline instructor-only"
            onClick={() => setShowSettingsModal(true)}
          >
            Sync &amp; Settings
          </button>
        </div>
      </section>

      {connError && <div className="card fail-banner">{connError}</div>}

      {/* Console Sub-Tabs & Pacing Sync Toggle */}
      <div className="toolbar-row instructor-only">
        <div className="pill-tabs compact">
          <button
            type="button"
            className={`pill-tab ${tab === 'classroom' ? 'active' : ''}`}
            onClick={() => setTab('classroom')}
          >
            🎓 Live Classroom
          </button>
          <button
            type="button"
            className={`pill-tab ${tab === 'analytics' ? 'active' : ''}`}
            onClick={() => setTab('analytics')}
          >
            📊 Student Progress &amp; Analytics ({Object.keys(snap.analytics).length})
          </button>
        </div>

        {tab === 'classroom' && (
          <label className="sync-checkbox-label">
            <input
              id="inst-sync-students"
              name="syncStudents"
              type="checkbox"
              checked={rs.pacingMode === 'instructor'}
              onChange={(e) =>
                void roomSession.updateRoomState({
                  pacingMode: e.target.checked ? 'instructor' : 'free',
                })
              }
            />
            <span>Sync students to my screen</span>
          </label>
        )}
      </div>

      {tab === 'analytics' && <ClassroomAnalyticsView snapshot={snap} />}

      {tab === 'classroom' && (
        <>
          {/* Slide / Case Navigator */}
          <section className="card instructor-only">
            <div className="inst-nav-wrap">
              <div className="pill-tabs compact">
                <button
                  type="button"
                  className={`pill-tab ${rs.mode === 'orient' ? 'active' : ''}`}
                  onClick={() =>
                    void roomSession.updateRoomState({
                      mode: 'orient',
                      livePointer: null,
                    })
                  }
                >
                  🧭 Warm-Up Orientation
                </button>
                {CLASSROOM_CASES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`pill-tab ${rs.mode === 'case' && !rs.customConditionId && rs.caseId === c.id ? 'active' : ''}`}
                    onClick={() =>
                      void roomSession.updateRoomState({
                        mode: 'case',
                        caseId: c.id,
                        customConditionId: null,
                        caseSeed: c.defaultSeed,
                        caseStage: 0,
                        pollStatus: 'open',
                        highlightKeyLeads: false,
                        livePointer: null,
                        spotlightReasoningId: null,
                      })
                    }
                  >
                    {c.shortLabel}
                  </button>
                ))}
              </div>

              <div className="inline-input-row">
                <label htmlFor="inst-custom-cond" className="kv-label">
                  Custom:
                </label>
                <select
                  id="inst-custom-cond"
                  name="customCondition"
                  className="text-input select-compact"
                  value={rs.customConditionId || ''}
                  onChange={(e) => {
                    const val = e.target.value as ConditionId | '';
                    if (!val) return;
                    void roomSession.updateRoomState({
                      mode: 'case',
                      customConditionId: val,
                      caseSeed: (Date.now() & 0x7fffffff) || 1234,
                      caseStage: 0,
                      pollStatus: 'open',
                      highlightKeyLeads: false,
                      livePointer: null,
                      spotlightReasoningId: null,
                    });
                  }}
                >
                  <option value="">Push any of 21 EKGs…</option>
                  {(Object.keys(CONDITION_CATALOG) as ConditionId[]).map((id) => (
                    <option key={id} value={id}>
                      {CONDITION_CATALOG[id].shortName}
                    </option>
                  ))}
                </select>
                {rs.mode === 'case' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() =>
                      void roomSession.updateRoomState({
                        caseSeed: ((rs.caseSeed * 1664525 + 1013904223) >>> 0) || 5555,
                      })
                    }
                  >
                    ↻ New Trace Seed
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* LIVE POINTER & LABEL TOOLS BAR */}
          {(rs.mode === 'case' || rs.orientTab !== 'vector') && (
            <div className="inst-tools-bar instructor-only">
              <span className="tools-kicker">Slide Tools (Synced to Students):</span>
              <button
                type="button"
                className={`btn btn-sm ${slideTool === 'point' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSlideTool((tMode) => (tMode === 'point' ? 'none' : 'point'))}
              >
                🎯 Point Live
              </button>
              <button
                type="button"
                className={`btn btn-sm ${slideTool === 'label' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setSlideTool((tMode) => (tMode === 'label' ? 'none' : 'label'))}
              >
                🏷️ Pin Label
              </button>
              {slideTool === 'label' && (
                <input
                  id="inst-pin-label-text"
                  name="pinLabelText"
                  type="text"
                  value={labelDraft}
                  onChange={(e) => setLabelDraft(e.target.value)}
                  placeholder="Label text (then click ECG)…"
                  className="text-input input-sm"
                />
              )}
              {currentPointer && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => void roomSession.updateRoomState({ livePointer: null })}
                >
                  Clear Pointer
                </button>
              )}
              {currentPins.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline"
                  onClick={() => void roomSession.clearAnnotations(targetCanvasId)}
                >
                  Clear Pins ({currentPins.length})
                </button>
              )}
              {rs.mode === 'case' && (
                <button
                  type="button"
                  className={`btn btn-sm ${rs.highlightKeyLeads ? 'btn-teal' : 'btn-outline'}`}
                  onClick={() =>
                    void roomSession.updateRoomState({ highlightKeyLeads: !rs.highlightKeyLeads })
                  }
                >
                  {rs.highlightKeyLeads ? '✓ Key Leads Lit' : 'Highlight Key Leads'}
                </button>
              )}
              {slideTool !== 'none' && (
                <span className="muted-text">
                  {slideTool === 'point'
                    ? 'Click anywhere on the ECG below to move the live red laser dot.'
                    : 'Type a label and click anywhere on the ECG to drop a pin.'}
                </span>
              )}
            </div>
          )}

          {/* CLASSROOM ORIENTATION MODE */}
          {rs.mode === 'orient' && (
            <section className="card">
              <div className="module-top-row">
                <div>
                  <span className="badge badge-teal">Live Warm-Up Orientation (Synced)</span>
                  <h3>Teaching Heart Conduction, Vector Projection &amp; Lead Regions</h3>
                </div>
                <div className="pill-tabs compact">
                  {(
                    [
                      ['waves', 'Heart → Waves'],
                      ['vector', 'Unit Circle'],
                      ['territories', 'Lead Regions (F/L/R/Septal)'],
                    ] as Array<[OrientTab, string]>
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`pill-tab ${rs.orientTab === id ? 'active' : ''}`}
                      onClick={() =>
                        void roomSession.updateRoomState({ orientTab: id, livePointer: null })
                      }
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {rs.orientTab === 'waves' && (
                <div className="module-stack" style={{ marginTop: 12 }}>
                  <div className="pill-tabs compact">
                    {WAVE_PHASES.map((wp) => (
                      <button
                        key={wp.id}
                        type="button"
                        className={`pill-tab ${rs.orientWavePhase === wp.id ? 'active' : ''}`}
                        onClick={() => void roomSession.updateRoomState({ orientWavePhase: wp.id })}
                      >
                        {wp.label}
                      </button>
                    ))}
                  </div>
                  <div className="wave-heart-sync-grid">
                    <EcgPaperCanvas
                      recording={orientNormalEcg}
                      layout="single"
                      singleLead="II"
                      singleWindowSec={[0.25, 2.35]}
                      theme={theme}
                      highlightInterval={rs.orientWavePhase}
                      livePointer={currentPointer}
                      pinnedLabels={currentPins}
                      interactiveTool={slideTool}
                      onCanvasMark={handleCanvasMark}
                    />
                    <CardiacConductionModel phase={rs.orientWavePhase} />
                  </div>
                </div>
              )}

              {rs.orientTab === 'vector' && (
                <div style={{ marginTop: 12 }}>
                  <LeadVectorLab
                    controlledAngle={rs.orientVectorDeg}
                    onAngleChange={(deg) => void roomSession.updateRoomState({ orientVectorDeg: deg })}
                  />
                </div>
              )}

              {rs.orientTab === 'territories' && (
                <div className="module-stack" style={{ marginTop: 12 }}>
                  <div className="pill-tabs compact">
                    {LEAD_TERRITORIES.slice(0, 4).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`pill-tab ${rs.orientTerritoryId === item.id ? 'active' : ''}`}
                        onClick={() =>
                          void roomSession.updateRoomState({ orientTerritoryId: item.id })
                        }
                      >
                        {item.label} · {item.mnemonicBadge}
                      </button>
                    ))}
                  </div>
                  <div className="territory-grid">
                    <div className="territory-visuals">
                      <div className="visual-box">
                        <HeartTerritoryDiagram
                          highlightedLeads={activeTerritory.leads}
                          mnemonicLabel={activeTerritory.mnemonicBadge}
                        />
                      </div>
                      <div className="visual-box">
                        <HexaxialCompass
                          axisDeg={52}
                          highlightedLeads={activeTerritory.leads}
                          size={195}
                        />
                      </div>
                    </div>
                    <div className="teaching-callout">
                      <strong>
                        {activeTerritory.mnemonicBadge} — {activeTerritory.label}
                      </strong>
                      <p>{activeTerritory.whatCliniciansLookFor}</p>
                    </div>
                  </div>
                  <EcgPaperCanvas
                    recording={orientNormalEcg}
                    layout="12-lead"
                    theme={theme}
                    highlightedLeads={activeTerritory.leads}
                    livePointer={currentPointer}
                    pinnedLabels={currentPins}
                    interactiveTool={slideTool}
                    onCanvasMark={handleCanvasMark}
                    onSelectLead={
                      slideTool === 'none'
                        ? (lead) => onSelectLead(lead, orientNormalEcg)
                        : undefined
                    }
                  />
                </div>
              )}
            </section>
          )}

          {/* CLASSROOM CASE MODE */}
          {rs.mode === 'case' && (
            <>
              <section className="card">
                <div className="module-top-row">
                  <div>
                    <span className="badge badge-red">{activeCase.shortLabel} · Live Synced Case</span>
                    <h2>{activeCase.title}</h2>
                    <p className="muted-text">{activeCase.vignette}</p>
                  </div>
                  <div className="vitals-pill">{activeCase.vitals}</div>
                </div>

                <div style={{ marginTop: 14 }}>
                  <EcgPaperCanvas
                    recording={caseRecording}
                    layout="12-lead"
                    theme={theme}
                    showAnnotations={rs.caseStage === 2}
                    highlightedLeads={
                      rs.highlightKeyLeads || rs.caseStage === 2 ? trueMeta.keyLeads : []
                    }
                    reciprocalLeads={rs.caseStage === 2 ? trueMeta.reciprocalLeads : []}
                    livePointer={currentPointer}
                    pinnedLabels={currentPins}
                    interactiveTool={slideTool}
                    onCanvasMark={handleCanvasMark}
                    onSelectLead={
                      slideTool === 'none'
                        ? (lead) => onSelectLead(lead, caseRecording)
                        : undefined
                    }
                  />
                </div>
              </section>

              {/* LIVE POLLING & TEACHING CONTROL PANEL */}
              <section className="card">
                <div className="module-top-row">
                  <div>
                    <span className="badge badge-blue">Classroom Pacing &amp; Live Poll</span>
                    <h3>
                      Stage:{' '}
                      {rs.caseStage === 0
                        ? '0 · Inspect EKG Together'
                        : rs.caseStage === 1
                          ? '1 · Student Poll Open'
                          : '2 · Answer Revealed & Debrief'}
                    </h3>
                  </div>

                  <div className="toolbar-actions">
                    <button
                      type="button"
                      className={`btn btn-sm ${rs.caseStage === 0 ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() =>
                        void roomSession.updateRoomState({ caseStage: 0, pollStatus: 'closed' })
                      }
                    >
                      0. Inspect EKG
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${rs.caseStage === 1 && rs.pollStatus === 'open' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() =>
                        void roomSession.updateRoomState({ caseStage: 1, pollStatus: 'open' })
                      }
                    >
                      1. Open Poll
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${rs.caseStage === 2 ? 'btn-teal' : 'btn-outline'}`}
                      onClick={() =>
                        void roomSession.updateRoomState({
                          caseStage: 2,
                          pollStatus: 'revealed',
                          highlightKeyLeads: true,
                        })
                      }
                    >
                      2. Reveal &amp; Debrief
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline instructor-only"
                      onClick={() =>
                        void roomSession.simulateVotes(
                          activeCase.id,
                          activeCase.demoDistribution,
                          activeCase.demoReasonings
                        )
                      }
                    >
                      Simulate Class Votes
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline instructor-only"
                      onClick={() => void roomSession.resetPoll(activeCase.id)}
                    >
                      Reset Poll
                    </button>
                  </div>
                </div>

                {/* Live Vote Distribution Bars */}
                <div className="poll-bars-stack">
                  <div className="canvas-section-label">
                    <span>
                      Class Responses ({voteSummary.total} vote{voteSummary.total === 1 ? '' : 's'})
                    </span>
                  </div>
                  {shuffledChoices.map((choiceId, idx) => {
                    const count = voteSummary.counts[choiceId] || 0;
                    const pct =
                      voteSummary.total > 0 ? Math.round((count / voteSummary.total) * 100) : 0;
                    const isTrue = choiceId === activeCase.conditionId;
                    const showCorrect = rs.caseStage === 2;
                    return (
                      <div
                        key={choiceId}
                        className={`poll-bar-row ${showCorrect && isTrue ? 'is-true-bar' : ''}`}
                      >
                        <div className="poll-bar-label">
                          <span className="mcq-letter">{String.fromCharCode(65 + idx)}</span>
                          <strong>{CONDITION_CATALOG[choiceId].shortName}</strong>
                          {showCorrect && isTrue && <span className="mcq-tag ok">Correct</span>}
                        </div>
                        <div className="poll-track">
                          <div className="poll-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="mono-cell">
                          {pct}% ({count})
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Dynamic Talking Points + Student Reasoning Feed (hidden in Projector Mode) */}
                <div className="atlas-columns instructor-only" style={{ marginTop: 16 }}>
                  <div className="atlas-col">
                    <h4>Dynamic Talking Points (Based on Room Votes)</h4>
                    {activeTalkingPoints.length === 0 ? (
                      <p className="muted-text">
                        Once students vote for distractors, tailored discussion prompts appear here automatically.
                      </p>
                    ) : (
                      activeTalkingPoints.map((tp) => (
                        <div key={tp.choice} className="teaching-callout">
                          <strong>
                            Addressing {tp.choice} ({tp.count} votes):
                          </strong>
                          <p>{tp.note}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="atlas-col">
                    <h4>Student Reasoning Feed (Anonymized)</h4>
                    <div className="reasoning-feed">
                      {voteSummary.entries.filter((e) => e.reasoning).length === 0 ? (
                        <p className="muted-text">No written reasoning notes submitted for this case yet.</p>
                      ) : (
                        voteSummary.entries
                          .filter((e) => e.reasoning)
                          .map((e) => {
                            const isSpotlit = rs.spotlightReasoningId === e.id;
                            return (
                              <div key={e.id} className={`reasoning-item ${isSpotlit ? 'spotlit' : ''}`}>
                                <div className="reasoning-meta">
                                  <strong>{CONDITION_CATALOG[e.choice as ConditionId]?.shortName || e.choice}</strong>
                                  <button
                                    type="button"
                                    className={`btn btn-sm ${isSpotlit ? 'btn-teal' : 'btn-outline'}`}
                                    onClick={() =>
                                      void roomSession.updateRoomState({
                                        spotlightReasoningId: isSpotlit ? null : e.id,
                                      })
                                    }
                                  >
                                    {isSpotlit ? '✓ Spotlit on Screens' : 'Spotlight on Student Screens'}
                                  </button>
                                </div>
                                <p>“{e.reasoning}”</p>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                </div>

                {/* Debrief Readout + Heart Model when Revealed */}
                {rs.caseStage === 2 && (
                  <div className="result-banner pass" style={{ marginTop: 16 }}>
                    <div className="result-headline">
                      <div>
                        <span className={`urgency-badge urgency-${trueMeta.urgency}`}>
                          {trueMeta.urgencyLabel}
                        </span>
                        <h3>Diagnosis: {trueMeta.name}</h3>
                      </div>
                      <span className="step-chip">{trueMeta.systematicStep}</span>
                    </div>

                    <div className="systematic-readout-grid">
                      <div className="sys-cell"><span>1. Rate</span><strong>{t.heartRateBpm} bpm</strong></div>
                      <div className="sys-cell"><span>2. Rhythm</span><strong>{t.rhythmRegular ? 'Regular' : 'Irregular'}</strong></div>
                      <div className="sys-cell"><span>3. Axis</span><strong>{t.axisDeg}° ({t.axisCategory.toUpperCase()})</strong></div>
                      <div className="sys-cell"><span>4. PR</span><strong>{t.prMs ? `${t.prMs} ms` : 'Absent/Var'}</strong></div>
                      <div className="sys-cell"><span>5. QRS</span><strong>{t.qrsMs} ms ({t.qrsCategory})</strong></div>
                      <div className="sys-cell"><span>6. Key Leads</span><strong>{trueMeta.keyLeads.join(', ')}</strong></div>
                    </div>

                    <div className="atlas-columns-3">
                      <div className="atlas-col">
                        <h4>Criteria:</h4>
                        <ul className="criteria-list">
                          {trueMeta.criteria.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="atlas-col">
                        <div className="teaching-callout neutral">
                          <strong>Teaching Pearl</strong>
                          <p>{trueMeta.clinicalPearl}</p>
                        </div>
                      </div>
                      <div className="atlas-col">
                        <CardiacConductionModel conditionId={activeCase.conditionId} compact />
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}

      {showQrModal && (
        <QrJoinModal roomCode={code} onClose={() => setShowQrModal(false)} />
      )}
      {showSettingsModal && (
        <SyncSettingsModal
          onClose={() => setShowSettingsModal(false)}
          onReconnect={() => void connectInstructorRoom(false)}
        />
      )}
    </div>
  );
};
