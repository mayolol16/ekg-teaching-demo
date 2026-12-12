import React from 'react';
import { LeadName } from '../ecg/types';

interface HeartTerritoryDiagramProps {
  highlightedLeads: LeadName[];
  mnemonicLabel?: string;
}

const PRECORDIAL_POSITIONS: Array<{ lead: LeadName; x: number; y: number }> = [
  { lead: 'V1', x: 96, y: 108 },
  { lead: 'V2', x: 124, y: 108 },
  { lead: 'V3', x: 144, y: 128 },
  { lead: 'V4', x: 164, y: 146 },
  { lead: 'V5', x: 192, y: 148 },
  { lead: 'V6', x: 214, y: 142 },
];

export const HeartTerritoryDiagram: React.FC<HeartTerritoryDiagramProps> = ({
  highlightedLeads,
  mnemonicLabel,
}) => {
  const hasInferior = highlightedLeads.some((l) => l === 'II' || l === 'III' || l === 'aVF');
  const hasRight = highlightedLeads.some((l) => l === 'aVR' || l === 'V1' || l === 'V2');
  const hasSeptal = highlightedLeads.some((l) => l === 'V3' || l === 'V4');
  const hasLateral = highlightedLeads.some((l) => l === 'I' || l === 'aVL' || l === 'V5' || l === 'V6');

  return (
    <svg
      viewBox="0 0 264 236"
      width="244"
      height="218"
      className="heart-svg"
      role="img"
      aria-label="Anatomical heart and precordial lead positions"
    >
      <defs>
        <linearGradient id="ekg-terr-myo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EF4444" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#991B1B" stopOpacity="0.44" />
        </linearGradient>
        <linearGradient id="ekg-terr-aorta" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EF4444" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#B91C1C" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id="ekg-terr-vein" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.72" />
        </linearGradient>
      </defs>

      {/* Chest outline & Sternum */}
      <ellipse cx="132" cy="112" rx="112" ry="88" className="svg-chest-bg" strokeWidth="1.5" />
      <line x1="110" y1="30" x2="110" y2="190" className="svg-sternum" strokeWidth="5.5" strokeLinecap="round" />

      {/* Great Vessels (SVC, Aortic Arch with 3 Branches, Pulmonary Trunk) */}
      <path d="M 88 46 L 88 86 L 99 86 L 99 46 Z" fill="url(#ekg-terr-vein)" />
      <path d="M 122 48 L 124 38 M 131 45 L 132 35 M 140 48 L 143 38" stroke="url(#ekg-terr-aorta)" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M 126 92 L 126 62 C 126 42, 146 42, 150 62 L 150 76" fill="none" stroke="url(#ekg-terr-aorta)" strokeWidth="11.5" strokeLinecap="round" />
      <path d="M 110 96 C 110 74, 120 62, 148 58 L 164 57" fill="none" stroke="url(#ekg-terr-vein)" strokeWidth="8.5" strokeLinecap="round" />

      {/* Anterior Heart Silhouette */}
      <path
        d="M 102 68 C 76 74, 68 104, 78 134 C 88 164, 134 186, 174 176 C 202 168, 206 128, 186 96 C 170 72, 130 64, 102 68 Z"
        fill="url(#ekg-terr-myo)"
        stroke="#DC2626"
        strokeWidth="2"
      />

      {/* Subtle Anterior Coronary Sulcus (LAD & Diagonal) */}
      <path d="M 120 84 C 126 112, 138 140, 166 170" fill="none" stroke="rgba(220, 38, 38, 0.32)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 128 108 Q 152 114, 174 128" fill="none" stroke="rgba(220, 38, 38, 0.25)" strokeWidth="1.5" strokeLinecap="round" />

      {/* R = Right Heart / Cavity */}
      {hasRight && (
        <path
          d="M 84 84 C 76 104, 82 132, 104 150"
          fill="none"
          stroke="#D97706"
          strokeWidth="14"
          strokeLinecap="round"
          opacity="0.56"
        />
      )}

      {/* Middle = Septal Wall */}
      {hasSeptal && (
        <path
          d="M 118 86 C 126 114, 134 136, 148 158"
          fill="none"
          stroke="#0D9488"
          strokeWidth="13"
          strokeLinecap="round"
          opacity="0.60"
        />
      )}

      {/* L = Left Lateral Wall */}
      {hasLateral && (
        <path
          d="M 174 90 C 194 110, 198 144, 178 164"
          fill="none"
          stroke="#0284C7"
          strokeWidth="13"
          strokeLinecap="round"
          opacity="0.60"
        />
      )}

      {/* F = Floor (Inferior) */}
      {hasInferior && (
        <path
          d="M 96 150 C 120 174, 160 178, 182 164"
          fill="none"
          stroke="#DC2626"
          strokeWidth="13"
          strokeLinecap="round"
          opacity="0.64"
        />
      )}

      {/* Precordial Chest Leads V1-V6 */}
      {PRECORDIAL_POSITIONS.map(({ lead, x, y }) => {
        const active = highlightedLeads.includes(lead);
        return (
          <g key={lead}>
            <circle
              cx={x}
              cy={y}
              r={active ? 11.5 : 9}
              fill={active ? '#DC2626' : '#FFFFFF'}
              stroke={active ? '#991B1B' : '#475569'}
              strokeWidth={active ? 2 : 1.4}
            />
            <text
              x={x}
              y={y + 3.5}
              fontSize="8.5"
              fontWeight="700"
              fill={active ? '#FFFFFF' : '#0F172A'}
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {lead}
            </text>
          </g>
        );
      })}

      {/* Orientation Callout Pill */}
      {mnemonicLabel && (
        <g>
          <rect x="44" y="206" width="176" height="22" rx="11" fill="#0F172A" />
          <text
            x="132"
            y="220.5"
            fontSize="10"
            fontWeight="700"
            fill="#FFFFFF"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
          >
            {mnemonicLabel}
          </text>
        </g>
      )}
    </svg>
  );
};
