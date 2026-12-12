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
        viewBox="0 0 280 235"
        width={compact ? 210 : 250}
        height={compact ? 176 : 210}
        className="conduction-svg"
        role="img"
        aria-label={caption.title}
      >
        {/* Pericardial Sac (highlighted in Pericarditis) */}
        <path
          d="M 118 28 C 60 32, 34 86, 52 142 C 70 194, 134 222, 184 206 C 228 192, 242 132, 214 78 C 194 38, 154 26, 118 28 Z"
          fill={isPericarditis ? 'rgba(220, 38, 38, 0.14)' : 'none'}
          stroke={isPericarditis ? '#EF4444' : 'var(--svg-ring, #CBD5E1)'}
          strokeWidth={isPericarditis ? 4.5 : 1.5}
          strokeDasharray={isPericarditis ? undefined : '4 4'}
        />

        {/* Heart Outer Wall (thickened LV in LVH) */}
        <path
          d="M 116 40 C 72 44, 50 88, 64 138 C 78 182, 134 208, 178 194 C 216 182, 224 130, 200 84 C 182 50, 146 38, 116 40 Z"
          fill={
            repolActive || conditionId === 'long_qt'
              ? 'rgba(139, 92, 246, 0.16)'
              : plateauActive
                ? 'rgba(14, 165, 233, 0.14)'
                : 'rgba(239, 68, 68, 0.12)'
          }
          stroke={isLvh ? '#B91C1C' : '#F87171'}
          strokeWidth={isLvh ? 7 : 2.5}
        />

        {/* Chambers (RA, LA, RV, LV) */}
        {/* Right Atrium */}
        <ellipse
          cx="98"
          cy="78"
          rx="26"
          ry="22"
          fill={atriaActive ? 'rgba(245, 158, 11, 0.34)' : 'rgba(255, 255, 255, 0.25)'}
          stroke="#94A3B8"
          strokeWidth="1.2"
        />
        {/* Left Atrium */}
        <ellipse
          cx="166"
          cy="76"
          rx="26"
          ry="20"
          fill={atriaActive ? 'rgba(245, 158, 11, 0.34)' : 'rgba(255, 255, 255, 0.25)'}
          stroke="#94A3B8"
          strokeWidth="1.2"
        />
        {/* Right Ventricle */}
        <path
          d="M 76 108 C 76 146, 108 178, 132 182 L 132 106 Z"
          fill={
            ventActive
              ? 'rgba(37, 99, 235, 0.25)'
              : conditionId === 'hyperkalemia'
                ? 'rgba(168, 85, 247, 0.24)'
                : 'rgba(255, 255, 255, 0.18)'
          }
          stroke="#94A3B8"
          strokeWidth="1.2"
        />
        {/* Left Ventricle */}
        <path
          d="M 142 106 L 142 184 C 174 184, 198 152, 192 106 Z"
          fill={
            ventActive
              ? 'rgba(37, 99, 235, 0.28)'
              : isNstemi
                ? 'rgba(245, 158, 11, 0.26)'
                : conditionId === 'hyperkalemia'
                  ? 'rgba(168, 85, 247, 0.26)'
                  : 'rgba(255, 255, 255, 0.18)'
          }
          stroke={isNstemi ? '#D97706' : '#94A3B8'}
          strokeWidth={isNstemi ? 3 : 1.2}
        />

        {/* Interventricular Septum */}
        <line x1="137" y1="104" x2="137" y2="184" stroke="#E11D48" strokeWidth="5" strokeLinecap="round" opacity="0.35" />

        {/* STEMI Infarct Territory Zones */}
        {conditionId === 'stemi_inferior' && (
          <path
            d="M 98 178 C 122 198, 160 202, 184 186"
            fill="none"
            stroke="#DC2626"
            strokeWidth="14"
            strokeLinecap="round"
            opacity="0.72"
          />
        )}
        {conditionId === 'stemi_anterior' && (
          <ellipse cx="144" cy="144" rx="22" ry="26" fill="rgba(220, 38, 38, 0.55)" stroke="#DC2626" strokeWidth="2.5" />
        )}
        {conditionId === 'stemi_lateral' && (
          <path
            d="M 190 108 C 204 128, 202 162, 182 180"
            fill="none"
            stroke="#DC2626"
            strokeWidth="13"
            strokeLinecap="round"
            opacity="0.72"
          />
        )}

        {/* Internodal Atrial Tracts */}
        <path
          d="M 86 64 Q 106 72 132 98"
          fill="none"
          stroke={atriaActive ? '#F59E0B' : '#94A3B8'}
          strokeWidth={atriaActive ? 3 : 1.8}
          strokeDasharray="3 2"
        />
        <path
          d="M 86 64 Q 130 58 168 72"
          fill="none"
          stroke={atriaActive ? '#F59E0B' : '#94A3B8'}
          strokeWidth={atriaActive ? 3 : 1.6}
          strokeDasharray="3 2"
        />

        {/* AFib Chaotic Wavelets */}
        {isAfib && (
          <g stroke="#F59E0B" strokeWidth="2" fill="none">
            <path d="M 82 72 Q 94 60 104 75 T 92 88" />
            <path d="M 152 70 Q 166 58 176 74 T 160 86" />
            <path d="M 102 64 Q 124 82 146 66" strokeDasharray="3 3" />
          </g>
        )}

        {/* AFlutter Macro-Reentry Loop */}
        {isAflutter && (
          <g>
            <circle cx="98" cy="78" r="16" fill="none" stroke="#EA580C" strokeWidth="3" strokeDasharray="6 3" />
            <polygon points="113,75 119,82 109,83" fill="#EA580C" />
          </g>
        )}

        {/* Bundle of Kent (WPW Accessory Pathway) */}
        {isWpw && (
          <g>
            <path d="M 184 86 Q 204 102 188 122" fill="none" stroke="#10B981" strokeWidth="4" />
            <text x="206" y="106" fontSize="8.5" fontWeight="800" fill="#10B981">
              Kent
            </text>
          </g>
        )}

        {/* Bundle of His & Bundle Branches */}
        <line
          x1="134"
          y1="100"
          x2="137"
          y2="116"
          stroke={ventActive ? '#2563EB' : '#F59E0B'}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Right Bundle Branch */}
        <path
          d="M 136 116 C 126 140, 114 166, 86 154"
          fill="none"
          stroke={isRbbb ? '#EF4444' : ventActive ? '#2563EB' : '#F59E0B'}
          strokeWidth={ventActive ? 3.5 : 2.3}
          strokeDasharray={isRbbb ? '3 3' : undefined}
          strokeLinecap="round"
        />
        {/* Left Bundle Branch */}
        <path
          d="M 138 116 C 148 142, 166 168, 188 148"
          fill="none"
          stroke={isLbbb ? '#EF4444' : ventActive ? '#2563EB' : '#F59E0B'}
          strokeWidth={ventActive ? 3.5 : 2.3}
          strokeDasharray={isLbbb ? '3 3' : undefined}
          strokeLinecap="round"
        />

        {/* Block Markers (RBBB / LBBB) */}
        {isRbbb && (
          <g transform="translate(122, 134)">
            <circle r="8" fill="#DC2626" />
            <text x="0" y="3.5" fontSize="10" fontWeight="800" fill="#FFF" textAnchor="middle">
              ✕
            </text>
          </g>
        )}
        {isLbbb && (
          <g transform="translate(152, 134)">
            <circle r="8" fill="#DC2626" />
            <text x="0" y="3.5" fontSize="10" fontWeight="800" fill="#FFF" textAnchor="middle">
              ✕
            </text>
          </g>
        )}

        {/* VTach / 3rd-Degree Ventricular Focus */}
        {(isVtach || isAvBlock3) && (
          <g>
            <circle cx="166" cy="148" r="9" fill="#DC2626" opacity="0.88" />
            <circle cx="166" cy="148" r="15" fill="none" stroke="#DC2626" strokeWidth="2" strokeDasharray="3 2" />
            <text x="166" y="151.5" fontSize="9" fontWeight="800" fill="#FFF" textAnchor="middle">
              ⚡
            </text>
          </g>
        )}

        {/* SA Node */}
        <circle
          cx="85"
          cy="63"
          r={atriaActive ? 9 : 6.5}
          fill={
            conditionId === 'sinus_brady'
              ? '#0284C7'
              : conditionId === 'sinus_tachy' || atriaActive
                ? '#DC2626'
                : '#F59E0B'
          }
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        <text x="58" y="54" fontSize="8.5" fontWeight="800" fill="var(--text, #0F172A)">
          SA
        </text>

        {/* AV Node */}
        <circle
          cx="134"
          cy="99"
          r={avActive ? 9 : 6.5}
          fill={avActive ? '#DC2626' : '#F59E0B'}
          stroke="#FFFFFF"
          strokeWidth="1.5"
        />
        {isAvBlock3 && (
          <text x="134" y="102.5" fontSize="9.5" fontWeight="900" fill="#FFF" textAnchor="middle">
            ✕
          </text>
        )}
        <text x="145" y="96" fontSize="8.5" fontWeight="800" fill="var(--text, #0F172A)">
          AV
        </text>

        {/* Chamber Labels */}
        <text x="98" y="83" fontSize="8" fontWeight="700" fill="var(--text-muted, #475569)" textAnchor="middle">
          RA
        </text>
        <text x="166" y="81" fontSize="8" fontWeight="700" fill="var(--text-muted, #475569)" textAnchor="middle">
          LA
        </text>
        <text x="106" y="138" fontSize="8" fontWeight="700" fill="var(--text-muted, #475569)" textAnchor="middle">
          RV
        </text>
        <text x="166" y="132" fontSize="8" fontWeight="700" fill="var(--text-muted, #475569)" textAnchor="middle">
          LV
        </text>

        {/* Footer Labels */}
        <text x="140" y="228" fontSize="9" fontWeight="700" fill="var(--text-muted, #64748B)" textAnchor="middle">
          Cardiac Conduction &amp; Chamber Model
        </text>
      </svg>

      <div className="heart-model-caption">
        <strong>{caption.title}</strong>
        <p>{caption.detail}</p>
      </div>
    </div>
  );
};
