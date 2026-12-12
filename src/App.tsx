import React, { useEffect, useMemo, useState } from 'react';
import { LeadZoomModal } from './components/LeadZoomModal';
import { synthesizeEcg } from './ecg/synthesizer';
import { EcgRecording, LeadName } from './ecg/types';
import { AbnormalitiesAtlasModule } from './modules/AbnormalitiesAtlasModule';
import { AbnormalityChallengeModule } from './modules/AbnormalityChallengeModule';
import { FundamentalsDrillModule } from './modules/FundamentalsDrillModule';
import { LeadIntroModule } from './modules/LeadIntroModule';
import { SpeedBlitzModule } from './modules/SpeedBlitzModule';
import { InstructorConsoleView } from './views/InstructorConsoleView';
import { StudentClassroomView } from './views/StudentClassroomView';

type AppRoute =
  | { kind: 'classroom'; joinCode: string | null }
  | { kind: 'instructor' }
  | { kind: 'take-home' };

type TakeHomeStageId = 'intro' | 'fundamentals' | 'atlas' | 'challenge' | 'blitz';

const TAKE_HOME_STAGES: Array<{ id: TakeHomeStageId; step: string; title: string; subtitle: string }> = [
  { id: 'intro', step: '01', title: 'Guided Orientation', subtitle: '5-step walkthrough & quiz' },
  { id: 'fundamentals', step: '02', title: 'Endless Fundamentals', subtitle: 'Rate, Rhythm, PR, QRS & Axis' },
  { id: 'atlas', step: '03', title: 'Abnormalities Atlas', subtitle: 'Pathology & Heart Models' },
  { id: 'challenge', step: '04', title: 'Spaced-Repetition MCQ', subtitle: 'Mastery Quiz & Review Queue' },
  { id: 'blitz', step: '05', title: 'Speed Blitz', subtitle: 'For-fun leaderboard' },
];

function parseHash(): AppRoute {
  const raw = window.location.hash || '#/';
  const path = raw.replace(/^#/, '');
  if (path.startsWith('/instructor')) return { kind: 'instructor' };
  if (path.startsWith('/take-home')) return { kind: 'take-home' };
  const joinMatch = path.match(/^\/join\/([A-Za-z0-9]+)/i);
  if (joinMatch) return { kind: 'classroom', joinCode: joinMatch[1].toUpperCase() };
  return { kind: 'classroom', joinCode: null };
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<AppRoute>(() => parseHash());
  const [takeHomeStage, setTakeHomeStage] = useState<TakeHomeStageId>('intro');
  const [ecgTheme, setEcgTheme] = useState<'paper' | 'monitor'>('paper');
  const [appTheme, setAppTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('ekg-studio-theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [zoomState, setZoomState] = useState<{ lead: LeadName; recording: EcgRecording } | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', appTheme);
    try {
      window.localStorage.setItem('ekg-studio-theme', appTheme);
    } catch {
      // ignore storage errors
    }
  }, [appTheme]);

  const navigateHash = (hash: string) => {
    window.location.hash = hash;
    setRoute(parseHash());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const normalBaseline = useMemo(
    () =>
      synthesizeEcg({
        seed: 777,
        conditionId: 'normal_sinus',
        heartRateBpm: 75,
        axisDeg: 52,
        prMs: 162,
        qrsMs: 88,
        qtcMs: 410,
        rhythmRegular: true,
        isSinus: true,
        pWavePresent: true,
        noiseLevel: 0,
      }),
    []
  );

  const handleSelectLead = (lead: LeadName, recording: EcgRecording) => {
    setZoomState({ lead, recording });
  };

  return (
    <div className="app-shell" data-theme={appTheme}>
      <header className="app-header">
        <div className="header-inner">
          <div className="brand-block">
            <div className="brand-pulse" aria-hidden="true">
              <svg viewBox="0 0 36 22" width="32" height="20">
                <polyline
                  points="1,13 8,13 11,4 15,19 19,2 23,15 26,13 35,13"
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <h1>EKG Systematic Studio</h1>
              <p className="brand-sub">
                {route.kind === 'instructor'
                  ? 'Instructor Teaching Console · Live Pointer, Polls & Student Tracking'
                  : route.kind === 'take-home'
                    ? 'Take-Home Self-Study Studio · Guided Lessons, Spaced Repetition & Speed Blitz'
                    : 'Live Classroom Session · Synced 12-Lead Interpretation'}
              </p>
            </div>
          </div>

          <div className="header-controls">
            <div className="mode-route-group" role="navigation" aria-label="Workspace mode">
              <button
                type="button"
                className={`btn btn-sm ${route.kind === 'classroom' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => navigateHash('#/')}
              >
                🎓 Live Classroom
              </button>
              <button
                type="button"
                className={`btn btn-sm ${route.kind === 'instructor' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => navigateHash('#/instructor')}
              >
                🧑‍🏫 Instructor Console
              </button>
              <button
                type="button"
                className={`btn btn-sm ${route.kind === 'take-home' ? 'btn-teal' : 'btn-outline'}`}
                onClick={() => navigateHash('#/take-home')}
                title="Open self-paced Take-Home practice & study modules"
              >
                📚 Take-Home Studio
              </button>
            </div>

            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={() => setAppTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Toggle Light / Dark UI Theme"
            >
              {appTheme === 'light' ? '🌙 Dark' : '☀️ Light'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${ecgTheme === 'monitor' ? 'btn-monitor' : 'btn-outline'}`}
              onClick={() => setEcgTheme((t) => (t === 'paper' ? 'monitor' : 'paper'))}
              title="Switch between clinical pink paper and ICU bedside monitor"
            >
              {ecgTheme === 'paper' ? '📄 Paper' : '🖥 ICU'}
            </button>
          </div>
        </div>

        {/* Take-Home 5-Stage Sub-Nav (hidden in Classroom & Instructor modes) */}
        {route.kind === 'take-home' && (
          <nav className="stage-nav" aria-label="Take-home learning stages">
            <div className="stage-nav-inner">
              {TAKE_HOME_STAGES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`stage-btn ${takeHomeStage === s.id ? 'active' : ''}`}
                  onClick={() => setTakeHomeStage(s.id)}
                >
                  <span className="stage-num">{s.step}</span>
                  <span className="stage-text">
                    <strong>{s.title}</strong>
                    <small>{s.subtitle}</small>
                  </span>
                </button>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main className="main-content">
        {route.kind === 'classroom' && (
          <StudentClassroomView
            theme={ecgTheme}
            initialJoinCode={route.joinCode}
            onSelectLead={handleSelectLead}
            onGoToTakeHome={() => navigateHash('#/take-home')}
          />
        )}

        {route.kind === 'instructor' && (
          <InstructorConsoleView theme={ecgTheme} onSelectLead={handleSelectLead} />
        )}

        {route.kind === 'take-home' && (
          <>
            {takeHomeStage === 'intro' && (
              <LeadIntroModule
                theme={ecgTheme}
                onSelectLead={handleSelectLead}
                onGoToFundamentals={() => {
                  setTakeHomeStage('fundamentals');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}
            {takeHomeStage === 'fundamentals' && (
              <FundamentalsDrillModule
                theme={ecgTheme}
                onSelectLead={handleSelectLead}
                onGoToAtlas={() => {
                  setTakeHomeStage('atlas');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}
            {takeHomeStage === 'atlas' && (
              <AbnormalitiesAtlasModule
                theme={ecgTheme}
                onSelectLead={handleSelectLead}
                onGoToChallenge={() => {
                  setTakeHomeStage('challenge');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}
            {takeHomeStage === 'challenge' && (
              <AbnormalityChallengeModule theme={ecgTheme} onSelectLead={handleSelectLead} />
            )}
            {takeHomeStage === 'blitz' && (
              <SpeedBlitzModule theme={ecgTheme} onSelectLead={handleSelectLead} />
            )}
          </>
        )}
      </main>

      {zoomState && (
        <LeadZoomModal
          lead={zoomState.lead}
          recording={zoomState.recording}
          normalBaseline={normalBaseline}
          theme={ecgTheme}
          onClose={() => setZoomState(null)}
        />
      )}
    </div>
  );
};

export default App;
