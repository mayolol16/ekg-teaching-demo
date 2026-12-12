import React from 'react';
import { ConditionId } from '../ecg/types';
import { WaveformHighlight } from './EcgPaperCanvas';

interface CardiacConductionModelProps {
  phase?: WaveformHighlight;
  conditionId?: ConditionId;
  compact?: boolean;
}

function getModelCaption(phase?: WaveformHighlight, conditionId?: ConditionId): { title: string; detail: string } {
  if (phase) {
    switch (phase) {
      case 'p':
        return {
          title: 'Atrial Depolarization (SA Node → RA & LA)',
          detail: 'The SA node fires in the upper right atrium; electrical waves sweep downward and left across both atria, tracing the upright P wave.',
        };
      case 'pr':
        return {
          title: 'AV Nodal Physiological Delay',
          detail: 'The impulse pauses ~120–200 ms inside the AV node so the atria finish squeezing blood into the ventricles before ventricular contraction begins.',
        };
      case 'qrs':
        return {
          title: 'Ventricular Depolarization (His → Bundles → Purkinje)',
          detail: 'Signal races down the Bundle of His, Right & Left Bundle Branches, and Purkinje fibers simultaneously, producing a crisp narrow QRS complex (<120 ms).',
        };
      case 'st':
        return {
          title: 'Depolarized Plateau (ST Segment)',
          detail: 'Both ventricles are uniformly depolarized (Phase 2 Ca²⁺ plateau) with zero net voltage gradient — keeping the ST segment flat on the baseline.',
        };
      case 't':
        return {
          title: 'Ventricular Repolarization (T Wave)',
          detail: 'Epicardial K⁺ channels open first and repolarize back toward rest, tracing a smooth upright T wave concordant with the QRS.',
        };
      case 'qt':
        return {
          title: 'Complete Ventricular Electrical Systole (QT Interval)',
          detail: 'Total duration from the start of ventricular depolarization (Q) until full repolarization finishes (end of T).',
        };
    }
  }

  switch (conditionId) {
    case 'normal_sinus':
      return {
        title: 'Normal Sinus Conduction',
        detail: 'SA node paces steadily at 60–100 bpm; normal AV pause and synchronized His-Purkinje ventricular activation.',
      };
    case 'sinus_brady':
      return {
        title: 'Slowed SA Node Firing (<60 bpm)',
        detail: 'SA node automaticity slows down, widening the pause between normal P-QRS-T beats while conduction remains intact.',
      };
    case 'sinus_tachy':
      return {
        title: 'Accelerated SA Node Firing (>100 bpm)',
        detail: 'Sympathetic surge drives rapid SA firing; every impulse still conducts 1:1 through the AV node and ventricles.',
      };
    case 'afib':
      return {
        title: 'Chaotic Atrial Micro-Reentry (AFib)',
        detail: 'Hundreds of uncoordinated wavelets quiver across the atria instead of a single SA impulse; the AV node conducts erratically.',
      };
    case 'aflutter':
      return {
        title: 'Right Atrial Macro-Reentrant Loop (~300 bpm)',
        detail: 'One fast circular circuit spins endlessly around the right atrium while the AV node blocks every 3rd or 4th impulse.',
      };
    case 'vtach':
      return {
        title: 'Ventricular Ectopic Circuit (VTach)',
        detail: 'A rapid focus inside the LV myocardium fires independently, spreading slowly cell-to-cell without using the fast Purkinje highway.',
      };
    case 'av_block_1':
      return {
        title: 'AV Nodal Slowing (1st-Degree Block)',
        detail: 'Every SA impulse still reaches the ventricles, but stalls longer than 200 ms inside the AV node.',
      };
    case 'av_block_2_mobitz1':
      return {
        title: 'Progressive AV Node Fatigue (Mobitz I)',
        detail: 'Each beat fatigues the AV node more (longer PR) until one atrial impulse fails to pass, letting the node reset.',
      };
    case 'av_block_2_mobitz2':
      return {
        title: 'Intermittent His-Purkinje Failure (Mobitz II)',
        detail: 'Conduction below the AV node suddenly drops beats without warning or prior PR lengthening.',
      };
    case 'av_block_3':
      return {
        title: 'Complete AV Dissociation (3rd-Degree Block)',
        detail: 'Zero atrial impulses cross the AV junction; atria (SA node) and a slow ventricular escape focus beat completely independently.',
      };
    case 'wpw':
      return {
        title: 'Accessory Bypass Tract (Bundle of Kent)',
        detail: 'An extra muscle bridge short-circuits the AV node delay, prematurely pre-exciting the ventricle (short PR + delta wave).',
      };
    case 'rbbb':
      return {
        title: 'Blocked Right Bundle Branch (RBBB)',
        detail: 'Left ventricle activates normally first, then electrical activation spreads slowly across to the right ventricle (late R′ in V1).',
      };
    case 'lbbb':
      return {
        title: 'Blocked Left Bundle Branch (LBBB)',
        detail: 'Right ventricle activates first, then depolarization creeps right-to-left across the septum into the LV (broad notched R in V5–V6).',
      };
    case 'lvh':
      return {
        title: 'Left Ventricular Wall Hypertrophy (LVH)',
        detail: 'Thickened LV muscle mass generates oversized leftward electrical vectors and lateral subendocardial strain.',
      };
    case 'stemi_inferior':
      return {
        title: 'Inferior Wall Injury Current ("Floor")',
        detail: 'Transmural ischemia along the inferior wall (RCA/LCx) creates a downward injury vector toward II, III, and aVF.',
      };
    case 'stemi_anterior':
      return {
        title: 'Anterior / Septal Wall Injury Current (LAD)',
        detail: 'Acute LAD occlusion injures the anterior septum and LV wall directly beneath V1–V4.',
      };
    case 'stemi_lateral':
      return {
        title: 'Left Lateral Wall Injury Current (LCx)',
        detail: 'Transmural injury on the left lateral wall projects ST elevation toward I, aVL, V5, and V6.',
      };
    case 'pericarditis':
      return {
        title: 'Global Pericardial Sac Inflammation',
        detail: 'Outer epicardial irritation wraps around all ventricular and atrial surfaces diffusely — not confined to one coronary artery.',
      };
    case 'nstemi_ischemia':
      return {
        title: 'Subendocardial (Inner-Layer) Ischemia',
        detail: 'Subtotal coronary narrowing starves the innermost LV subendocardium, pulling the ST vector inward (ST depression).',
      };
    case 'hyperkalemia':
      return {
        title: 'Accelerated Phase-3 K⁺ Efflux & Slowed Conduction',
        detail: 'High extracellular K⁺ speeds repolarization (tall sharp tented T waves) while slowing Na⁺-channel depolarization (widening QRS).',
      };
    case 'long_qt':
      return {
        title: 'Delayed Ventricular Repolarization (Long QTc)',
        detail: 'Prolonged Phase 2/3 action potentials delay ventricular recovery, extending the T wave past half the R-R interval.',
      };
    default:
      return {
        title: 'Cardiac Conduction Anatomy',
        detail: 'Electrical propagation through SA node, AV node, Bundle of His, bundle branches, and Purkinje network.',
      };
  }
}

export const CardiacConductionModel: React.FC<CardiacConductionModelProps> = ({
  phase,
  conditionId,
  compact = false,
}) => {
  const caption = getModelCaption(phase, conditionId);

  const atriaActive = phase === 'p' || conditionId === 'sinus_brady' || conditionId === 'sinus_tachy';
  const avActive =
    phase === 'pr' ||
    conditionId === 'av_block_1' ||
    conditionId === 'av_block_2_mobitz1' ||
    conditionId === 'av_block_2_mobitz2' ||
    conditionId === 'av_block_3';
  const ventActive = phase === 'qrs' || phase === 'qt';
  const repolActive = phase === 't' || phase === 'qt';
  const plateauActive = phase === 'st';

  const isLvh = conditionId === 'lvh';
  const isPericarditis = conditionId === 'pericarditis';
  const isNstemi = conditionId === 'nstemi_ischemia';
  const isRbbb = conditionId === 'rbbb';
  const isLbbb = conditionId === 'lbbb';
  const isWpw = conditionId === 'wpw';
  const isAfib = conditionId === 'afib';
  const isAflutter = conditionId === 'aflutter';
  const isVtach = conditionId === 'vtach';
  const isAvBlock3 = conditionId === 'av_block_3';

  return (
    <div className={`heart-model-card ${compact ? 'compact' : ''}`}>
      <svg
        viewBox="0 0 320 278"
        width={compact ? 230 : 275}
        height={compact ? 200 : 239}
        className="conduction-svg"
        role="img"
        aria-label={caption.title}
      >
        <defs>
          <linearGradient id="ekg-cond-myo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={repolActive || conditionId === 'long_qt' ? '#7E22CE' : plateauActive ? '#0369A1' : '#B91C1C'} />
            <stop offset="60%" stopColor={repolActive || conditionId === 'long_qt' ? '#6B21A8' : plateauActive ? '#075985' : '#991B1B'} />
            <stop offset="100%" stopColor={repolActive || conditionId === 'long_qt' ? '#4C1D95' : plateauActive ? '#0C4A6E' : '#7F1D1D'} />
          </linearGradient>
          <linearGradient id="ekg-cond-aorta" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#991B1B" />
          </linearGradient>
          <linearGradient id="ekg-cond-vein" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <radialGradient id="ekg-cond-lumen-oxy" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#FECACA" />
            <stop offset="70%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </radialGradient>
          <radialGradient id="ekg-cond-lumen-deoxy" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stopColor="#BFDBFE" />
            <stop offset="70%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </radialGradient>
        </defs>

        {/* Pericardial Sac (inflamed in Pericarditis) */}
        <path
          d="M 110 72 C 72 76, 48 118, 56 168 C 64 218, 124 256, 198 264 C 242 268, 266 238, 268 192 C 270 144, 250 96, 214 78 C 184 64, 140 68, 110 72 Z"
          fill={isPericarditis ? 'rgba(239, 68, 68, 0.22)' : 'none'}
          stroke={isPericarditis ? '#EF4444' : 'var(--svg-ring, #CBD5E1)'}
          strokeWidth={isPericarditis ? 4.5 : 1.4}
          strokeDasharray={isPericarditis ? undefined : '4 4'}
        />

        {/* Superior Vena Cava & Pulmonary Veins */}
        <path d="M 86 24 L 86 96 L 103 96 L 103 24 Z" fill="url(#ekg-cond-vein)" opacity="0.92" />
        <path d="M 232 82 L 254 74 M 232 96 L 256 94" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" opacity="0.88" />

        {/* Aortic Arch + Supra-Aortic Branches */}
        <path d="M 148 26 L 151 12 M 162 22 L 164 8 M 176 26 L 180 12" stroke="url(#ekg-cond-aorta)" strokeWidth="6.2" strokeLinecap="round" />
        <path d="M 158 122 L 158 70 C 158 36, 192 32, 198 64 L 198 92" fill="none" stroke="url(#ekg-cond-aorta)" strokeWidth="19" strokeLinecap="round" />

        {/* Pulmonary Trunk */}
        <path d="M 122 128 C 122 90, 134 62, 174 58 L 202 56" fill="none" stroke="url(#ekg-cond-vein)" strokeWidth="13" strokeLinecap="round" />
        <path d="M 128 74 L 98 68" stroke="url(#ekg-cond-vein)" strokeWidth="9.5" strokeLinecap="round" />

        {/* Outer Anatomical Heart Myocardium (thickened LV edge in LVH) */}
        <path
          d="M 114 82 C 80 86, 60 120, 66 164 C 72 208, 126 248, 192 256 C 232 260, 256 234, 258 194 C 260 152, 244 108, 218 86 C 194 68, 146 76, 114 82 Z"
          fill="url(#ekg-cond-myo)"
          stroke={isLvh ? '#F87171' : '#450A0A'}
          strokeWidth={isLvh ? 5.5 : 1.8}
        />

        {/* Right Atrium */}
        <path
          d="M 82 94 C 70 104, 72 130, 94 134 C 114 138, 126 128, 126 108 C 126 92, 100 86, 82 94 Z"
          fill={atriaActive ? 'rgba(245, 158, 11, 0.72)' : 'url(#ekg-cond-lumen-deoxy)'}
          stroke="#1E3A8A"
          strokeWidth="1.2"
          opacity="0.95"
        />
        {/* Left Atrium */}
        <path
          d="M 176 84 C 166 92, 168 118, 188 124 C 210 128, 228 116, 226 98 C 224 80, 194 74, 176 84 Z"
          fill={atriaActive ? 'rgba(245, 158, 11, 0.72)' : 'url(#ekg-cond-lumen-oxy)'}
          stroke="#7F1D1D"
          strokeWidth="1.2"
          opacity="0.95"
        />

        {/* Right Ventricle */}
        <path
          d="M 98 138 C 82 158, 86 198, 124 222 C 142 234, 156 226, 154 198 C 152 170, 148 142, 140 132 C 128 122, 108 124, 98 138 Z"
          fill={ventActive ? 'rgba(59, 130, 246, 0.85)' : conditionId === 'hyperkalemia' ? 'rgba(168, 85, 247, 0.55)' : 'url(#ekg-cond-lumen-deoxy)'}
          stroke="#1E3A8A"
          strokeWidth="1.2"
          opacity="0.92"
        />
        {/* Left Ventricle */}
        <path
          d="M 168 138 C 162 162, 166 206, 192 232 C 208 244, 226 232, 232 200 C 238 170, 228 136, 214 128 C 200 120, 176 124, 168 138 Z"
          fill={
            ventActive
              ? 'rgba(59, 130, 246, 0.82)'
              : isNstemi
                ? 'rgba(245, 158, 11, 0.72)'
                : conditionId === 'hyperkalemia'
                  ? 'rgba(168, 85, 247, 0.6)'
                  : 'url(#ekg-cond-lumen-oxy)'
          }
          stroke={isNstemi ? '#FBBF24' : '#7F1D1D'}
          strokeWidth={isNstemi ? 3.5 : 1.4}
          opacity="0.96"
        />

        {/* STEMI Infarct Territory Zones */}
        {conditionId === 'stemi_inferior' && (
          <path d="M 118 228 C 148 248, 196 254, 226 234" fill="none" stroke="#EF4444" strokeWidth="14" strokeLinecap="round" opacity="0.82" />
        )}
        {conditionId === 'stemi_anterior' && (
          <ellipse cx="164" cy="180" rx="22" ry="28" fill="rgba(239, 68, 68, 0.65)" stroke="#FCA5A5" strokeWidth="2.5" />
        )}
        {conditionId === 'stemi_lateral' && (
          <path d="M 244 134 C 258 160, 254 204, 230 228" fill="none" stroke="#EF4444" strokeWidth="13" strokeLinecap="round" opacity="0.82" />
        )}

        {/* Internodal Atrial Tracts */}
        <path d="M 88 94 Q 112 100, 146 122" fill="none" stroke={atriaActive ? '#FBBF24' : '#FCD34D'} strokeWidth={atriaActive ? 3.2 : 2} strokeDasharray="3 2" />
        <path d="M 88 94 Q 140 80, 192 94" fill="none" stroke={atriaActive ? '#FBBF24' : '#FCD34D'} strokeWidth={atriaActive ? 3 : 1.8} strokeDasharray="3 2" />

        {/* AFib Chaotic Wavelets */}
        {isAfib && (
          <g stroke="#FDE047" strokeWidth="2" fill="none">
            <path d="M 84 104 Q 96 92, 108 108 T 94 122" />
            <path d="M 182 96 Q 196 84, 208 100 T 192 114" />
            <path d="M 114 92 Q 146 112, 174 92" strokeDasharray="3 3" />
          </g>
        )}

        {/* AFlutter Macro-Reentry Loop */}
        {isAflutter && (
          <g>
            <circle cx="102" cy="112" r="14" fill="none" stroke="#FDBA74" strokeWidth="3" strokeDasharray="6 3" />
            <polygon points="115,109 121,116 111,117" fill="#FDBA74" />
          </g>
        )}

        {/* Bundle of Kent (WPW Accessory Pathway) */}
        {isWpw && (
          <g>
            <path d="M 222 112 Q 246 128, 228 148" fill="none" stroke="#34D399" strokeWidth="4.2" />
            <text x="242" y="132" fontSize="8.5" fontWeight="800" fill="#6EE7B7">
              Kent
            </text>
          </g>
        )}

        {/* Bundle of His & Bundle Branches inside Septum */}
        <line x1="149" y1="126" x2="156" y2="146" stroke={ventActive ? '#60A5FA' : '#FBBF24'} strokeWidth="3.4" strokeLinecap="round" />
        {/* Right Bundle Branch */}
        <path
          d="M 155 146 C 150 174, 144 214, 102 198"
          fill="none"
          stroke={isRbbb ? '#F87171' : ventActive ? '#60A5FA' : '#FBBF24'}
          strokeWidth={ventActive ? 3.5 : 2.4}
          strokeDasharray={isRbbb ? '3 3' : undefined}
          strokeLinecap="round"
        />
        {/* Left Bundle Branch + Purkinje */}
        <path
          d="M 157 146 C 166 178, 186 226, 224 196"
          fill="none"
          stroke={isLbbb ? '#F87171' : ventActive ? '#60A5FA' : '#FBBF24'}
          strokeWidth={ventActive ? 3.5 : 2.4}
          strokeDasharray={isLbbb ? '3 3' : undefined}
          strokeLinecap="round"
        />

        {/* Block Markers */}
        {isRbbb && (
          <g transform="translate(148, 166)">
            <circle r="8.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.2" />
            <text x="0" y="3.5" fontSize="10" fontWeight="800" fill="#FFF" textAnchor="middle">
              ✕
            </text>
          </g>
        )}
        {isLbbb && (
          <g transform="translate(168, 166)">
            <circle r="8.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.2" />
            <text x="0" y="3.5" fontSize="10" fontWeight="800" fill="#FFF" textAnchor="middle">
              ✕
            </text>
          </g>
        )}

        {/* VTach / 3rd-Degree Ventricular Focus */}
        {(isVtach || isAvBlock3) && (
          <g>
            <circle cx="204" cy="186" r="10" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.2" />
            <circle cx="204" cy="186" r="16" fill="none" stroke="#FDE047" strokeWidth="2" strokeDasharray="3 2" />
            <text x="204" y="190" fontSize="10" fontWeight="800" fill="#FFF" textAnchor="middle">
              ⚡
            </text>
          </g>
        )}

        {/* SA Node */}
        <circle
          cx="86"
          cy="94"
          r={atriaActive ? 9 : 7}
          fill={conditionId === 'sinus_brady' ? '#0284C7' : conditionId === 'sinus_tachy' || atriaActive ? '#EF4444' : '#F59E0B'}
          stroke="#FFFFFF"
          strokeWidth="1.6"
        />
        <text x="64" y="88" fontSize="8.5" fontWeight="800" fill="var(--text, #0F172A)">
          SA
        </text>

        {/* AV Node */}
        <circle cx="147" cy="124" r={avActive ? 9 : 7} fill={avActive ? '#EF4444' : '#F59E0B'} stroke="#FFFFFF" strokeWidth="1.6" />
        {isAvBlock3 && (
          <text x="147" y="127.5" fontSize="9.5" fontWeight="900" fill="#FFF" textAnchor="middle">
            ✕
          </text>
        )}
        <text x="158" y="122" fontSize="8.5" fontWeight="800" fill="#FEF2F2">
          AV
        </text>

        {/* Chamber Labels */}
        <text x="102" y="116" fontSize="8.5" fontWeight="800" fill="#FFFFFF" textAnchor="middle">
          RA
        </text>
        <text x="200" y="106" fontSize="8.5" fontWeight="800" fill="#FFFFFF" textAnchor="middle">
          LA
        </text>
        <text x="120" y="182" fontSize="8.5" fontWeight="800" fill="#FFFFFF" textAnchor="middle">
          RV
        </text>
        <text x="202" y="176" fontSize="9" fontWeight="800" fill="#FFFFFF" textAnchor="middle">
          LV
        </text>

        <text x="160" y="271" fontSize="9" fontWeight="700" fill="var(--text-muted, #64748B)" textAnchor="middle">
          Anatomical Conduction System
        </text>
      </svg>

      <div className="heart-model-caption">
        <strong>{caption.title}</strong>
        <p>{caption.detail}</p>
      </div>
    </div>
  );
};
