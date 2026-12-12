import React from 'react';
import { LeadName } from '../ecg/types';

interface HeartTerritoryDiagramProps {
  highlightedLeads: LeadName[];
  mnemonicLabel?: string;
}

const PRECORDIAL_POSITIONS: Array<{ lead: LeadName; x: number; y: number }> = [
  { lead: 'V1', x: 96, y: 104 },
  { lead: 'V2', x: 124, y: 104 },
  { lead: 'V3', x: 142, y: 124 },
  { lead: 'V4', x: 162, y: 142 },
  { lead: 'V5', x: 188, y: 144 },
  { lead: 'V6', x: 210, y: 140 },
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
      viewBox="0 0 264 232"
      width="244"
      height="214"
      className="heart-svg"
      role="img"
      aria-label="Anatomical heart and precordial lead positions"
    >
      {/* Chest outline */}
      <ellipse cx="132" cy="112" rx="110" ry="86" className="svg-chest-bg" strokeWidth="1.5" />
      <line x1="110" y1="32" x2="110" y2="188" className="svg-sternum" strokeWidth="5" strokeLinecap="round" />

      {/* Base Heart Silhouette */}
      <path
        d="M 108 58 C 86 58, 72 80, 80 112 C 88 144, 128 174, 164 166 C 188 160, 194 126, 180 94 C 168 68, 134 60, 108 58 Z"
        fill="rgba(239, 68, 68, 0.14)"
        stroke="#F87171"
        strokeWidth="2"
      />

      {/* R = Right Heart / Cavity */}
      {hasRight && (
        <path
          d="M 86 78 C 80 96, 84 124, 104 142"
          fill="none"
          stroke="#D97706"
          strokeWidth="14"
          strokeLinecap="round"
          opacity="0.48"
        />
      )}

      {/* Middle = Septal Wall */}
      {hasSeptal && (
        <path
          d="M 118 82 L 136 146"
          stroke="#0D9488"
          strokeWidth="13"
          strokeLinecap="round"
          opacity="0.52"
        />
      )}

      {/* L = Left Lateral Wall */}
      {hasLateral && (
        <path
          d="M 164 86 C 184 102, 188 138, 170 156"
          fill="none"
          stroke="#0284C7"
          strokeWidth="13"
          strokeLinecap="round"
          opacity="0.52"
        />
      )}

      {/* F = Floor (Inferior) */}
      {hasInferior && (
        <path
          d="M 96 144 C 118 166, 154 170, 174 156"
          fill="none"
          stroke="#DC2626"
          strokeWidth="13"
          strokeLinecap="round"
          opacity="0.55"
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
          <rect x="44" y="204" width="176" height="22" rx="11" fill="#0F172A" />
          <text
            x="132"
            y="218.5"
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
