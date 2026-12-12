import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EcgPaperCanvas } from '../components/EcgPaperCanvas';
import { CONDITION_CATALOG } from '../ecg/catalog';
import { buildParamsForCondition } from '../ecg/generators';
import {
  addLeaderboardEntry,
  BlitzMode,
  calculateAnswerPoints,
  LeaderboardEntry,
  loadLeaderboard,
  resetLeaderboardToPar,
} from '../ecg/leaderboard';
import { createPrng } from '../ecg/prng';
import { generateMcqOptions } from '../ecg/spacedRepetition';
import { synthesizeEcg } from '../ecg/synthesizer';
import { ConditionId, EcgRecording, LeadName } from '../ecg/types';

interface SpeedBlitzModuleProps {
  theme: 'paper' | 'monitor';
  onSelectLead: (lead: LeadName, recording: EcgRecording) => void;
}

interface BlitzCaseLog {
  conditionId: ConditionId;
  chosenId: ConditionId;
  correct: boolean;
  responseSec: number;
  pointsDelta: number;
}

const ALL_CONDITIONS = Object.keys(CONDITION_CATALOG) as ConditionId[];

export const SpeedBlitzModule: React.FC<SpeedBlitzModuleProps> = ({ theme, onSelectLead }) => {
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [mode, setMode] = useState<BlitzMode>('sprint60');
  const [boardTab, setBoardTab] = useState<BlitzMode>('sprint60');
  const [playerName, setPlayerName] = useState('Student 1');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [calipersOn, setCalipersOn] = useState(false);

  // Active game state
  const [seed, setSeed] = useState<number>(() => (Date.now() ^ 0xabcdef) & 0x7fffffff);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [logs, setLogs] = useState<BlitzCaseLog[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [answerFeedback, setAnswerFeedback] = useState<{
    correct: boolean;
    chosenId: ConditionId;
    pointsDelta: number;
    responseSec: number;
  } | null>(null);

  // Summary state
  const [lastEntryId, setLastEntryId] = useState<string | null>(null);
  const [lastSummary, setLastSummary] = useState<LeaderboardEntry | null>(null);

  const runStartMsRef = useRef<number>(0);
  const caseStartMsRef = useRef<number>(0);
  const advanceTimerRef = useRef<number | null>(null);
  const finishedRef = useRef<boolean>(false);

  // Keep latest run metrics in refs for timer-based finish
  const runMetricsRef = useRef({
    score: 0,
    streak: 0,
    maxStreak: 0,
    logs: [] as BlitzCaseLog[],
    playerName: 'Student 1',
    mode: 'sprint60' as BlitzMode,
  });

  useEffect(() => {
    runMetricsRef.current = { score, streak, maxStreak, logs, playerName, mode };
  }, [score, streak, maxStreak, logs, playerName, mode]);

  const activeCase = useMemo(() => {
    const rng = createPrng(seed);
    const conditionId = rng.pick(ALL_CONDITIONS);
    const options = generateMcqOptions(conditionId, ALL_CONDITIONS, rng, 4);
    const recording = synthesizeEcg(buildParamsForCondition(conditionId, seed, 0.08));
    return { conditionId, options, recording };
  }, [seed]);

  const finishRun = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }

    const m = runMetricsRef.current;
    const total = m.logs.length;
    if (total === 0) {
      setPhase('lobby');
      return;
    }

    const correctCount = m.logs.filter((l) => l.correct).length;
    const accuracyPct = Math.round((correctCount / total) * 100);
    const avgResponseSec = Number(
      (m.logs.reduce((acc, l) => acc + l.responseSec, 0) / total).toFixed(1)
    );

    const entry: LeaderboardEntry = {
      id: `run-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      playerName: m.playerName.trim() || 'Anonymous Student',
      mode: m.mode,
      score: Math.max(0, m.score),
      correct: correctCount,
      total,
      accuracyPct,
      avgResponseSec,
      maxStreak: m.maxStreak,
      createdAt: new Date().toISOString(),
    };

    setLeaderboard((prev) => addLeaderboardEntry(prev, entry));
    setLastEntryId(entry.id);
    setLastSummary(entry);
    setBoardTab(m.mode);
    setPhase('summary');
  }, []);

  const startRun = (selectedMode: BlitzMode = mode) => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    finishedRef.current = false;
    setMode(selectedMode);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setLogs([]);
    setElapsedMs(0);
    setAnswerFeedback(null);
    setLastEntryId(null);
    setLastSummary(null);
    setSeed((s) => (s * 1664525 + 1013904223) >>> 0 || 88888);
    const now = Date.now();
    runStartMsRef.current = now;
    caseStartMsRef.current = now;
    setPhase('playing');
  };

  // Timer tick during active blitz
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      const elapsed = Date.now() - runStartMsRef.current;
      setElapsedMs(elapsed);
      if (mode === 'sprint60' && elapsed >= 60000) {
        finishRun();
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, mode, finishRun]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const advanceToNextCase = useCallback(
    (nextTotalCount: number) => {
      if (finishedRef.current) return;
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      if (mode === 'speedrun10' && nextTotalCount >= 10) {
        finishRun();
        return;
      }
      setAnswerFeedback(null);
      setSeed((s) => (s * 1664525 + 1013904223) >>> 0 || 444444);
      caseStartMsRef.current = Date.now();
    },
    [mode, finishRun]
  );

  const handleAnswer = useCallback(
    (chosenId: ConditionId) => {
      if (phase !== 'playing' || answerFeedback !== null || finishedRef.current) return;
      const now = Date.now();
      const responseSec = Math.max(0.2, (now - caseStartMsRef.current) / 1000);
      const isCorrect = chosenId === activeCase.conditionId;
      const nextStreak = isCorrect ? streak + 1 : 0;
      const pointsDelta = calculateAnswerPoints(isCorrect, responseSec, nextStreak);
      const nextScore = Math.max(0, score + pointsDelta);
      const nextLogs = [
        ...logs,
        {
          conditionId: activeCase.conditionId,
          chosenId,
          correct: isCorrect,
          responseSec,
          pointsDelta,
        },
      ];

      setScore(nextScore);
      setStreak(nextStreak);
      setMaxStreak((ms) => Math.max(ms, nextStreak));
      setLogs(nextLogs);
      setAnswerFeedback({
        correct: isCorrect,
        chosenId,
        pointsDelta,
        responseSec,
      });

      runMetricsRef.current = {
        ...runMetricsRef.current,
        score: nextScore,
        streak: nextStreak,
        maxStreak: Math.max(runMetricsRef.current.maxStreak, nextStreak),
        logs: nextLogs,
      };

      advanceTimerRef.current = window.setTimeout(() => {
        advanceToNextCase(nextLogs.length);
      }, 850);
    },
    [phase, answerFeedback, activeCase.conditionId, streak, score, logs, advanceToNextCase]
  );

  // Keyboard shortcuts 1-4 or A-D during Blitz
  useEffect(() => {
    if (phase !== 'playing' || answerFeedback !== null) return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const idxMap: Record<string, number> = { '1': 0, a: 0, '2': 1, b: 1, '3': 2, c: 2, '4': 3, d: 3 };
      if (k in idxMap) {
        const opt = activeCase.options[idxMap[k]];
        if (opt) handleAnswer(opt);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, answerFeedback, activeCase.options, handleAnswer]);

  const filteredLeaderboard = useMemo(
    () => leaderboard.filter((e) => e.mode === boardTab),
    [leaderboard, boardTab]
  );

  const remainingSec = Math.max(0, 60 - elapsedMs / 1000);
  const elapsedSec = elapsedMs / 1000;
  const correctTotal = logs.filter((l) => l.correct).length;

  const renderLeaderboardTable = () => (
    <div className="card">
      <div className="module-top-row">
        <div>
          <h3>🏆 Speed Blitz Leaderboard</h3>
          <p className="muted-text">
            Points reward accuracy first (+100 base + streak bonus) and speed second (+0 to +100 speed bonus, −25 per miss).
          </p>
        </div>
        <div className="toolbar-actions">
          <div className="pill-tabs compact">
            <button
              type="button"
              className={`pill-tab ${boardTab === 'sprint60' ? 'active' : ''}`}
              onClick={() => setBoardTab('sprint60')}
            >
              ⚡ 60s Sprint
            </button>
            <button
              type="button"
              className={`pill-tab ${boardTab === 'speedrun10' ? 'active' : ''}`}
              onClick={() => setBoardTab('speedrun10')}
            >
              🏁 10-Case Speedrun
            </button>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-outline"
            onClick={() => {
              setLeaderboard(resetLeaderboardToPar());
              setLastEntryId(null);
            }}
          >
            Reset to Par
          </button>
        </div>
      </div>

      <div className="wave-table-wrap">
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Player</th>
              <th>Points</th>
              <th>Correct</th>
              <th>Accuracy</th>
              <th>Avg Speed</th>
              <th>Best Streak</th>
            </tr>
          </thead>
          <tbody>
            {filteredLeaderboard.map((entry, idx) => {
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
              const isNew = entry.id === lastEntryId;
              return (
                <tr key={entry.id} className={isNew ? 'new-entry-row' : ''}>
                  <td className="rank-cell">{medal}</td>
                  <td>
                    <div className="lb-player-cell">
                      <strong>{entry.playerName}</strong>
                      {entry.isPar && <span className="par-pill">PAR</span>}
                      {isNew && <span className="new-pill">YOU · NEW</span>}
                    </div>
                  </td>
                  <td className="mono-cell">
                    <strong>{entry.score.toLocaleString()}</strong>
                  </td>
                  <td className="mono-cell">
                    {entry.correct}/{entry.total}
                  </td>
                  <td className="mono-cell">{entry.accuracyPct}%</td>
                  <td className="mono-cell">{entry.avgResponseSec.toFixed(1)}s</td>
                  <td className="mono-cell">{entry.maxStreak} 🔥</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="module-stack">
      {/* LOBBY */}
      {phase === 'lobby' && (
        <>
          <section className="card hero-card">
            <div className="hero-top-flex">
              <div className="hero-content">
                <span className="badge badge-teal">Stage 5 · For Fun Mode — Separate from Spaced Repetition</span>
                <h2>EKG Speed Blitz &amp; Leaderboard</h2>
                <p>
                  Think fast! Race the clock across procedurally generated 12-lead EKGs. Scores posted here live in this{' '}
                  <strong>just-for-fun arcade leaderboard</strong> and will <strong>not</strong> affect your Stage 4
                  Spaced Repetition mastery boxes.
                </p>
              </div>
            </div>

            <div className="blitz-lobby-grid">
              <div className="blitz-setup-box">
                <label htmlFor="blitz-player-name" className="kv-label">
                  Display Name for Leaderboard
                </label>
                <input
                  id="blitz-player-name"
                  name="playerName"
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Enter your name or initials..."
                  className="text-input"
                />

                <div className="blitz-mode-cards">
                  <button
                    type="button"
                    className={`blitz-mode-card ${mode === 'sprint60' ? 'active' : ''}`}
                    onClick={() => setMode('sprint60')}
                  >
                    <strong>⚡ 60-Second Sprint</strong>
                    <small>Solve as many randomized 12-lead EKGs as possible before 0:00.</small>
                  </button>
                  <button
                    type="button"
                    className={`blitz-mode-card ${mode === 'speedrun10' ? 'active' : ''}`}
                    onClick={() => setMode('speedrun10')}
                  >
                    <strong>🏁 10-Case Speedrun</strong>
                    <small>Fixed 10-EKG set — maximize accuracy and minimize average time.</small>
                  </button>
                </div>

                <div className="systematic-pill-row">
                  <span className="step-chip">✓ +100 Base</span>
                  <span className="step-chip">⚡ Up to +100 Speed</span>
                  <span className="step-chip">🔥 +25× Streak (max +100)</span>
                  <span className="step-chip">✗ −25 Wrong</span>
                </div>

                <button type="button" className="btn btn-primary btn-lg" onClick={() => startRun(mode)}>
                  Start {mode === 'sprint60' ? '60-Second Sprint' : '10-Case Speedrun'} ⚡
                </button>
              </div>
            </div>
          </section>

          {renderLeaderboardTable()}
        </>
      )}

      {/* ACTIVE GAMEPLAY */}
      {phase === 'playing' && (
        <section className="card">
          <div className="blitz-hud">
            <div className="blitz-hud-left">
              <span className="badge badge-teal">
                {mode === 'sprint60' ? '⚡ 60s Sprint' : `🏁 Case ${Math.min(10, logs.length + 1)} / 10`}
              </span>
              <strong>{playerName.trim() || 'Student'}</strong>
            </div>

            <div className="stats-strip">
              <div className={`stat-pill ${mode === 'sprint60' && remainingSec <= 10 ? 'timer-urgent' : ''}`}>
                <span>{mode === 'sprint60' ? 'Time Left' : 'Elapsed'}</span>
                <strong>
                  {mode === 'sprint60' ? `${remainingSec.toFixed(1)}s` : `${elapsedSec.toFixed(1)}s`}
                </strong>
              </div>
              <div className="stat-pill">
                <span>Points</span>
                <strong>{score.toLocaleString()}</strong>
              </div>
              <div className="stat-pill">
                <span>Streak</span>
                <strong>{streak} 🔥</strong>
              </div>
              <div className="stat-pill">
                <span>Correct</span>
                <strong>
                  {correctTotal}/{logs.length}
                </strong>
              </div>
            </div>

            <div className="toolbar-actions">
              <button
                type="button"
                className={`btn btn-sm ${calipersOn ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setCalipersOn((v) => !v)}
              >
                {calipersOn ? '✓ Calipers' : 'Calipers'}
              </button>
              <button type="button" className="btn btn-sm btn-outline" onClick={finishRun}>
                End Run
              </button>
            </div>
          </div>

          <EcgPaperCanvas
            recording={activeCase.recording}
            layout="12-lead"
            theme={theme}
            calipersEnabled={calipersOn}
            onSelectLead={(lead) => onSelectLead(lead, activeCase.recording)}
          />

          <div className="blitz-answer-area">
            <div className="blitz-q-bar">
              <span>Pick the diagnosis (keys A–D or 1–4):</span>
              {answerFeedback && (
                <div className={`blitz-feedback-toast ${answerFeedback.correct ? 'pass' : 'fail'}`}>
                  <strong>
                    {answerFeedback.correct
                      ? `✓ +${answerFeedback.pointsDelta} pts (${answerFeedback.responseSec.toFixed(1)}s)`
                      : `✗ Was ${CONDITION_CATALOG[activeCase.conditionId].shortName} (${answerFeedback.pointsDelta} pts)`}
                  </strong>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => advanceToNextCase(logs.length)}
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>

            <div className="blitz-mcq-grid">
              {activeCase.options.map((optionId, idx) => {
                const meta = CONDITION_CATALOG[optionId];
                const isAnswered = answerFeedback !== null;
                const isTrue = optionId === activeCase.conditionId;
                const isPicked = answerFeedback?.chosenId === optionId;
                let cls = '';
                if (isAnswered) {
                  if (isTrue) cls = 'mcq-correct';
                  else if (isPicked) cls = 'mcq-wrong';
                }
                return (
                  <button
                    key={optionId}
                    type="button"
                    disabled={isAnswered}
                    className={`mcq-option ${cls}`}
                    onClick={() => handleAnswer(optionId)}
                  >
                    <span className="mcq-letter">{String.fromCharCode(65 + idx)}</span>
                    <span className="mcq-text">
                      <strong>{meta.shortName}</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* POST-RUN SUMMARY + LEADERBOARD */}
      {phase === 'summary' && lastSummary && (
        <>
          <section className="card hero-card">
            <div className="module-top-row">
              <div>
                <span className="badge badge-teal">Run Complete · Posted to Leaderboard</span>
                <h2>
                  {lastSummary.playerName} scored {lastSummary.score.toLocaleString()} pts!
                </h2>
                <p className="muted-text">
                  Mode: {lastSummary.mode === 'sprint60' ? '60-Second Sprint' : '10-Case Speedrun'} · Stage 4 Spaced
                  Repetition stats remain untouched.
                </p>
              </div>
              <div className="toolbar-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={() => startRun(lastSummary.mode)}>
                  Play Again ⚡
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setPhase('lobby')}>
                  Change Mode / Name
                </button>
              </div>
            </div>

            <div className="blitz-summary-grid">
              <div className="stat-pill">
                <span>Total Points</span>
                <strong>{lastSummary.score.toLocaleString()}</strong>
              </div>
              <div className="stat-pill">
                <span>Correct</span>
                <strong>
                  {lastSummary.correct}/{lastSummary.total}
                </strong>
              </div>
              <div className="stat-pill">
                <span>Accuracy</span>
                <strong>{lastSummary.accuracyPct}%</strong>
              </div>
              <div className="stat-pill">
                <span>Avg Speed</span>
                <strong>{lastSummary.avgResponseSec.toFixed(1)}s / EKG</strong>
              </div>
              <div className="stat-pill">
                <span>Best Streak</span>
                <strong>{lastSummary.maxStreak} 🔥</strong>
              </div>
            </div>

            {logs.some((l) => !l.correct) && (
              <div className="blitz-missed-review">
                <strong>Missed in this run:</strong>
                <div className="systematic-pill-row">
                  {logs
                    .filter((l) => !l.correct)
                    .map((l, i) => (
                      <span key={`${l.conditionId}-${i}`} className="step-chip mnemonic-red">
                        True: {CONDITION_CATALOG[l.conditionId].shortName} (picked{' '}
                        {CONDITION_CATALOG[l.chosenId].shortName})
                      </span>
                    ))}
                </div>
              </div>
            )}
          </section>

          {renderLeaderboardTable()}
        </>
      )}
    </div>
  );
};
