import React, { useEffect, useMemo, useState } from 'react';
import { CardiacConductionModel } from '../components/CardiacConductionModel';
import { EcgPaperCanvas } from '../components/EcgPaperCanvas';
import { HeartTerritoryDiagram } from '../components/HeartTerritoryDiagram';
import { HexaxialCompass } from '../components/HexaxialCompass';
import { LeadVectorLab } from '../components/LeadVectorLab';
import {
  buildCustomClassroomCase,
  CLASSROOM_CASES,
  ClassroomCase,
  getShuffledCaseChoices,
} from '../classroom/classroomCases';
import { roomSession, RoomSnapshot } from '../classroom/roomSession';
import { CONDITION_CATALOG, LEAD_TERRITORIES } from '../ecg/catalog';
import { buildParamsForCondition } from '../ecg/generators';
import { synthesizeEcg } from '../ecg/synthesizer';
import { ConditionId, EcgRecording, LeadName } from '../ecg/types';

interface StudentClassroomViewProps {
  theme: 'paper' | 'monitor';
  initialJoinCode?: string | null;
  onSelectLead: (lead: LeadName, recording: EcgRecording) => void;
  onGoToTakeHome: () => void;
}

export const StudentClassroomView: React.FC<StudentClassroomViewProps> = ({
  theme,
  initialJoinCode = null,
  onSelectLead,
  onGoToTakeHome,
}) => {
  const [snap, setSnap] = useState<RoomSnapshot>(() => roomSession.getSnapshot());
  const [nameInput, setNameInput] = useState(() => {
    try {
      return window.localStorage.getItem('ekg_student_name') || '';
    } catch {
      return '';
    }
  });
  const [codeInput, setCodeInput] = useState(initialJoinCode || '');
  const [joinError, setJoinError] = useState('');
  const [calipersOn, setCalipersOn] = useState(false);

  // Vote inputs
  const [pickedChoice, setPickedChoice] = useState<ConditionId | null>(null);
  const [reasoningInput, setReasoningInput] = useState('');
  const [voteSavedToast, setVoteSavedToast] = useState(false);

  // Local override when instructor allows free browsing
  const [freeCaseId, setFreeCaseId] = useState<string>('case-1');

  useEffect(() => {
    const unsub = roomSession.subscribe(setSnap);
    return () => unsub();
  }, []);

  // Auto-join if opened from QR / #/join/<CODE>
  useEffect(() => {
    if (!initialJoinCode) return;
    const clean = initialJoinCode.trim().toUpperCase();
    setCodeInput(clean);
    const savedName = nameInput.trim() || 'Student';
    void roomSession.connect(clean, 'student', savedName, false).catch((err) => {
      setJoinError(err instanceof Error ? err.message : 'Unable to join room.');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialJoinCode]);

  const rs = snap.state;
  const followingInstructor = rs.pacingMode === 'instructor';

  const activeCase: ClassroomCase = useMemo(() => {
    if (!followingInstructor) {
      return CLASSROOM_CASES.find((c) => c.id === freeCaseId) ?? CLASSROOM_CASES[0];
    }
    if (rs.customConditionId) {
      return buildCustomClassroomCase(rs.customConditionId, rs.caseSeed);
    }
    return CLASSROOM_CASES.find((c) => c.id === rs.caseId) ?? CLASSROOM_CASES[0];
  }, [followingInstructor, freeCaseId, rs.customConditionId, rs.caseId, rs.caseSeed]);

  const shuffledChoices = useMemo(
    () => getShuffledCaseChoices(activeCase, snap.roomCode || activeCase.id),
    [activeCase, snap.roomCode]
  );

  const caseRecording = useMemo(
    () =>
      synthesizeEcg(
        buildParamsForCondition(
          activeCase.conditionId,
          followingInstructor ? rs.caseSeed || activeCase.defaultSeed : activeCase.defaultSeed,
          0.06
        )
      ),
    [activeCase, followingInstructor, rs.caseSeed]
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

  const voteSummary = roomSession.getVoteSummary(activeCase.id, shuffledChoices);

  // Sync vote inputs when switching cases
  useEffect(() => {
    if (voteSummary.myVote) {
      setPickedChoice(voteSummary.myVote.choice as ConditionId);
      setReasoningInput(voteSummary.myVote.reasoning || '');
    } else {
      setPickedChoice(null);
      setReasoningInput('');
    }
    setVoteSavedToast(false);
  }, [activeCase.id, voteSummary.myVote?.choice, voteSummary.myVote?.reasoning]);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = codeInput.trim().toUpperCase();
    if (!cleanCode) {
      setJoinError('Enter the 6-character room code shown on the instructor screen.');
      return;
    }
    const studentName = nameInput.trim() || 'Student';
    try {
      window.localStorage.setItem('ekg_student_name', studentName);
    } catch {
      // ignore
    }
    try {
      setJoinError('');
      await roomSession.connect(cleanCode, 'student', studentName, false);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Could not join room.');
    }
  };

  const handleVoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickedChoice) return;
    const isCorrect = pickedChoice === activeCase.conditionId;
    await roomSession.submitVote(
      activeCase.id,
      pickedChoice,
      reasoningInput,
      roomSession.displayName,
      isCorrect
    );
    setVoteSavedToast(true);
  };

  const handleStudentLeadZoom = (lead: LeadName, rec: EcgRecording) => {
    void roomSession.recordLeadZoom(lead);
    onSelectLead(lead, rec);
  };

  if (!snap.connected || roomSession.role !== 'student') {
    return (
      <div className="module-stack">
        <section className="card hero-card join-card">
          <span className="badge badge-teal">Live Classroom Student View</span>
          <h2>Join Your Instructor’s Live EKG Session</h2>
          <p className="muted-text">
            Enter your name and the 6-character room code from the classroom screen to see your instructor’s live pointer, pinned annotations, and class polls in real time.
          </p>

          <form onSubmit={handleJoinSubmit} className="join-form">
            <div className="join-fields">
              <div className="settings-field">
                <label htmlFor="stu-display-name" className="kv-label">
                  Your Name
                </label>
                <input
                  id="stu-display-name"
                  name="studentName"
                  type="text"
                  maxLength={32}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Jordan P."
                  className="text-input"
                />
              </div>

              <div className="settings-field">
                <label htmlFor="stu-room-code" className="kv-label">
                  Room Code
                </label>
                <input
                  id="stu-room-code"
                  name="roomCode"
                  type="text"
                  maxLength={8}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. ABC123"
                  className="text-input room-code-input"
                />
              </div>
            </div>

            {joinError && <p className="neg-text">{joinError}</p>}

            <div className="toolbar-actions">
              <button type="submit" className="btn btn-primary btn-lg">
                Join Live Classroom →
              </button>
              <button type="button" className="btn btn-outline" onClick={onGoToTakeHome}>
                Open Self-Paced Take-Home Studio
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  const targetCanvasId =
    rs.mode === 'orient' ? `orient-${rs.orientTab}` : activeCase.id;
  const currentPointer =
    rs.livePointer && rs.livePointer.targetId === targetCanvasId ? rs.livePointer : null;
  const currentPins = rs.annotations?.[targetCanvasId] || [];

  const activeTerritory =
    LEAD_TERRITORIES.find((t) => t.id === rs.orientTerritoryId) ?? LEAD_TERRITORIES[0];

  const trueMeta = CONDITION_CATALOG[activeCase.conditionId];
  const t = caseRecording.truth;
  const spotlitEntry = rs.spotlightReasoningId
    ? voteSummary.entries.find((e) => e.id === rs.spotlightReasoningId)
    : null;

  return (
    <div className="module-stack">
      {/* Live Student Room Bar */}
      <section className="card session-bar">
        <div className="session-bar-left">
          <span className="room-pill">ROOM {snap.roomCode}</span>
          <span className="sync-badge">
            <span className="sync-dot" />
            {followingInstructor ? 'Synced to Instructor Screen' : 'Free Browse Mode'}
          </span>
          <span className="muted-text">
            Signed in as <strong>{roomSession.displayName}</strong>
          </span>
        </div>

        <div className="toolbar-actions">
          <button
            type="button"
            className={`btn btn-sm ${calipersOn ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setCalipersOn((v) => !v)}
          >
            {calipersOn ? '✓ Physical Calipers' : 'Physical Calipers'}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => roomSession.disconnect()}
          >
            Leave Room
          </button>
        </div>
      </section>

      {!followingInstructor && (
        <div className="card">
          <div className="pill-tabs compact">
            {CLASSROOM_CASES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pill-tab ${freeCaseId === c.id ? 'active' : ''}`}
                onClick={() => setFreeCaseId(c.id)}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SYNCED ORIENTATION VIEW */}
      {followingInstructor && rs.mode === 'orient' && (
        <section className="card">
          <div className="module-top-row">
            <div>
              <span className="badge badge-teal">Instructor-Led Orientation</span>
              <h3>
                {rs.orientTab === 'waves'
                  ? 'Heart Conduction → EKG Waves'
                  : rs.orientTab === 'vector'
                    ? 'Unit Circle & Signal Direction'
                    : `${activeTerritory.mnemonicBadge} — ${activeTerritory.label}`}
              </h3>
            </div>
          </div>

          {rs.orientTab === 'waves' && (
            <div className="wave-heart-sync-grid" style={{ marginTop: 12 }}>
              <EcgPaperCanvas
                recording={orientNormalEcg}
                layout="single"
                singleLead="II"
                singleWindowSec={[0.25, 2.35]}
                theme={theme}
                calipersEnabled={calipersOn}
                highlightInterval={rs.orientWavePhase}
                livePointer={currentPointer}
                pinnedLabels={currentPins}
              />
              <CardiacConductionModel phase={rs.orientWavePhase} />
            </div>
          )}

          {rs.orientTab === 'vector' && (
            <div style={{ marginTop: 12 }}>
              <LeadVectorLab controlledAngle={rs.orientVectorDeg} readOnly />
            </div>
          )}

          {rs.orientTab === 'territories' && (
            <div className="module-stack" style={{ marginTop: 12 }}>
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
                  <strong>{activeTerritory.mnemonicBadge}</strong>
                  <p>{activeTerritory.whatCliniciansLookFor}</p>
                </div>
              </div>
              <EcgPaperCanvas
                recording={orientNormalEcg}
                layout="12-lead"
                theme={theme}
                calipersEnabled={calipersOn}
                highlightedLeads={activeTerritory.leads}
                livePointer={currentPointer}
                pinnedLabels={currentPins}
                onSelectLead={(lead) => handleStudentLeadZoom(lead, orientNormalEcg)}
              />
            </div>
          )}
        </section>
      )}

      {/* SYNCED CASE VIEW */}
      {(!followingInstructor || rs.mode === 'case') && (
        <>
          <section className="card">
            <div className="module-top-row">
              <div>
                <span className="badge badge-red">{activeCase.shortLabel} · Live Class Case</span>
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
                calipersEnabled={calipersOn}
                showAnnotations={rs.caseStage === 2}
                highlightedLeads={
                  rs.highlightKeyLeads || rs.caseStage === 2 ? trueMeta.keyLeads : []
                }
                reciprocalLeads={rs.caseStage === 2 ? trueMeta.reciprocalLeads : []}
                livePointer={currentPointer}
                pinnedLabels={currentPins}
                onSelectLead={(lead) => handleStudentLeadZoom(lead, caseRecording)}
              />
            </div>
            <div className="canvas-hint-bar">
              <span>
                Click any lead to zoom 2.5× · Red dot &amp; numbered pins sync live from your instructor.
              </span>
            </div>
          </section>

          {/* STAGE 0: INSPECT */}
          {followingInstructor && rs.caseStage === 0 && (
            <section className="card">
              <div className="teaching-callout">
                <strong>Step 1: Inspect the 12-Lead EKG</strong>
                <p>
                  Follow your systematic checklist (Rate → Rhythm → Axis → PR → QRS → ST/T/QT). The live poll will open on your screen as soon as your instructor advances.
                </p>
              </div>
            </section>
          )}

          {/* STAGE 1: POLL OPEN */}
          {(!followingInstructor || rs.caseStage === 1) && rs.pollStatus !== 'revealed' && (
            <section className="card">
              <h4>Submit Your Diagnosis &amp; Reasoning</h4>
              {rs.pollStatus === 'closed' && followingInstructor ? (
                <p className="muted-text">Poll is currently closed — awaiting instructor reveal.</p>
              ) : (
                <form onSubmit={handleVoteSubmit} className="module-stack" style={{ marginTop: 10 }}>
                  <div className="mcq-list">
                    {shuffledChoices.map((choiceId, idx) => (
                      <button
                        key={choiceId}
                        type="button"
                        className={`mcq-option ${pickedChoice === choiceId ? 'mcq-selected-pending' : ''}`}
                        onClick={() => {
                          setPickedChoice(choiceId);
                          setVoteSavedToast(false);
                        }}
                      >
                        <span className="mcq-letter">{String.fromCharCode(65 + idx)}</span>
                        <span className="mcq-text">
                          <strong>{CONDITION_CATALOG[choiceId].name}</strong>
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="settings-field">
                    <label htmlFor="stu-reasoning-input" className="kv-label">
                      Why did you choose this? (Optional — anonymized if spotlighted)
                    </label>
                    <input
                      id="stu-reasoning-input"
                      name="studentReasoning"
                      type="text"
                      maxLength={200}
                      value={reasoningInput}
                      onChange={(e) => {
                        setReasoningInput(e.target.value);
                        setVoteSavedToast(false);
                      }}
                      placeholder="Explain which rhythm, interval, or lead findings support your answer…"
                      className="text-input full-width-input"
                    />
                  </div>

                  <div className="toolbar-actions">
                    <button type="submit" className="btn btn-primary btn-lg" disabled={!pickedChoice}>
                      {voteSummary.myVote ? 'Update Vote' : 'Submit Vote'}
                    </button>
                    {voteSavedToast && (
                      <span className="pos-text">✓ Vote recorded! Waiting for class reveal…</span>
                    )}
                  </div>
                </form>
              )}
            </section>
          )}

          {/* STAGE 2: REVEALED & DEBRIEF */}
          {(rs.caseStage === 2 || rs.pollStatus === 'revealed') && (
            <section className="card">
              <div className={`result-banner ${voteSummary.myVote?.choice === activeCase.conditionId ? 'pass' : 'fail'}`}>
                <div className="result-headline">
                  <div>
                    <span className={`urgency-badge urgency-${trueMeta.urgency}`}>
                      {trueMeta.urgencyLabel}
                    </span>
                    <h3>
                      {voteSummary.myVote
                        ? voteSummary.myVote.choice === activeCase.conditionId
                          ? `✓ Correct: ${trueMeta.name}`
                          : `✗ Answer: ${trueMeta.name}`
                        : `Answer Revealed: ${trueMeta.name}`}
                    </h3>
                  </div>
                  <span className="step-chip">{trueMeta.systematicStep}</span>
                </div>

                {spotlitEntry && (
                  <div className="spotlight-quote-card">
                    <span className="badge badge-teal">Instructor Spotlit Reasoning</span>
                    <p>“{spotlitEntry.reasoning}”</p>
                  </div>
                )}

                <div className="poll-bars-stack">
                  <div className="canvas-section-label">
                    <span>
                      Class Poll Results ({voteSummary.total} vote{voteSummary.total === 1 ? '' : 's'})
                    </span>
                  </div>
                  {activeCase.choices.map((choiceId, idx) => {
                    const count = voteSummary.counts[choiceId] || 0;
                    const pct =
                      voteSummary.total > 0 ? Math.round((count / voteSummary.total) * 100) : 0;
                    const isTrue = choiceId === activeCase.conditionId;
                    return (
                      <div key={choiceId} className={`poll-bar-row ${isTrue ? 'is-true-bar' : ''}`}>
                        <div className="poll-bar-label">
                          <span className="mcq-letter">{String.fromCharCode(65 + idx)}</span>
                          <strong>{CONDITION_CATALOG[choiceId].shortName}</strong>
                          {isTrue && <span className="mcq-tag ok">Correct</span>}
                        </div>
                        <div className="poll-track">
                          <div className="poll-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="mono-cell">{pct}%</span>
                      </div>
                    );
                  })}
                </div>

                <div className="systematic-readout-grid">
                  <div className="sys-cell"><span>1. Rate</span><strong>{t.heartRateBpm} bpm</strong></div>
                  <div className="sys-cell"><span>2. Rhythm</span><strong>{t.rhythmRegular ? 'Regular' : 'Irregular'}</strong></div>
                  <div className="sys-cell"><span>3. Axis</span><strong>{t.axisDeg}°</strong></div>
                  <div className="sys-cell"><span>4. PR</span><strong>{t.prMs ? `${t.prMs} ms` : 'Absent/Var'}</strong></div>
                  <div className="sys-cell"><span>5. QRS</span><strong>{t.qrsMs} ms</strong></div>
                  <div className="sys-cell"><span>6. Key Leads</span><strong>{trueMeta.keyLeads.join(', ')}</strong></div>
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
                    <CardiacConductionModel conditionId={activeCase.conditionId} compact />
                  </div>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
