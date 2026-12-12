import React, { useEffect, useMemo, useState } from 'react';
import { LeadZoomModal } from './components/LeadZoomModal';
import { synthesizeEcg } from './ecg/synthesizer';
import { EcgRecording, LeadName } from './ecg/types';
import { AbnormalitiesAtlasModule } from './modules/AbnormalitiesAtlasModule';
import { AbnormalityChallengeModule } from './modules/AbnormalityChallengeModule';
import { FundamentalsDrillModule } from './modules/FundamentalsDrillModule';
import { LeadIntroModule } from './modules/LeadIntroModule';
import { SpeedBlitzModule } from './modules/SpeedBlitzModule';

type StageId = 'intro' | 'fundamentals' | 'atlas' | 'challenge' | 'blitz';

const STAGES: Array<{ id: StageId; step: string; title: string; subtitle: string }> = [
  { id: 'intro', step: '01', title: 'Guided Orientation', subtitle: '5-step walkthrough & quiz' },
  { id: 'fundamentals', step: '02', title: 'Endless Fundamentals', subtitle: 'Rate, Rhythm, PR, QRS & Axis' },
  { id: 'atlas', step: '03', title: 'Abnormalities Atlas', subtitle: 'Pathology & Heart Models' },
  { id: 'challenge', step: '04', title: 'Spaced-Repetition MCQ', subtitle: 'Mastery Quiz & Review Queue' },
  { id: 'blitz', step: '05', title: 'Speed Blitz', subtitle: 'For-fun leaderboard' },
];

export const App: React.FC = () => {
  const [stage, setStage] = useState<StageId>('intro');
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
    document.documentElement.setAttribute('data-theme', appTheme);
    try {
      window.localStorage.setItem('ekg-studio-theme', appTheme);
    } catch {
      // ignore storage errors
    }
  }, [appTheme]);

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
                Active Learning 12-Lead Simulator · Physiology, Vector Models &amp; Spaced Repetition
              </p>
            </div>
          </div>

          <div className="header-controls">
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={() => setAppTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Toggle Light / Dark UI Theme"
            >
              {appTheme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
            </button>
            <button
              type="button"
              className={`btn btn-sm ${ecgTheme === 'monitor' ? 'btn-monitor' : 'btn-outline'}`}
              onClick={() => setEcgTheme((t) => (t === 'paper' ? 'monitor' : 'paper'))}
              title="Switch between clinical pink paper and ICU bedside monitor"
            >
              {ecgTheme === 'paper' ? '📄 Pink Graph Paper' : '🖥 ICU Monitor Mode'}
            </button>
          </div>
        </div>

        <nav className="stage-nav" aria-label="Learning stages">
          <div className="stage-nav-inner">
            {STAGES.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`stage-btn ${stage === s.id ? 'active' : ''}`}
                onClick={() => setStage(s.id)}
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
      </header>

      <main className="main-content">
        {stage === 'intro' && (
          <LeadIntroModule
            theme={ecgTheme}
            onSelectLead={handleSelectLead}
            onGoToFundamentals={() => {
              setStage('fundamentals');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {stage === 'fundamentals' && (
          <FundamentalsDrillModule
            theme={ecgTheme}
            onSelectLead={handleSelectLead}
            onGoToAtlas={() => {
              setStage('atlas');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {stage === 'atlas' && (
          <AbnormalitiesAtlasModule
            theme={ecgTheme}
            onSelectLead={handleSelectLead}
            onGoToChallenge={() => {
              setStage('challenge');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
        {stage === 'challenge' && (
          <AbnormalityChallengeModule theme={ecgTheme} onSelectLead={handleSelectLead} />
        )}
        {stage === 'blitz' && (
          <SpeedBlitzModule theme={ecgTheme} onSelectLead={handleSelectLead} />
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
