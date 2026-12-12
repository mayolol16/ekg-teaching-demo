import React from 'react';
import { LeadName } from '../ecg/types';

interface HexaxialCompassProps {
  axisDeg?: number | null;
  highlightedLeads?: LeadName[];
  size?: number;
}

const LIMB_AXES: Array<{ lead: LeadName; deg: number }> = [
  { lead: 'I', deg: 0 },
  { lead: 'II', deg: 60 },
  { lead: 'aVF', deg: 90 },
  { lead: 'III', deg: 120 },
  { lead: 'aVR', deg: -150 },
  { lead: 'aVL', deg: -30 },
];

function arcSectorPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const s = (startDeg * Math.PI) / 180;
  const e = (endDeg * Math.PI) / 180;
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  const diff = (endDeg - startDeg + 360) % 360;
  const largeArc = diff > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
}

export const HexaxialCompass: React.FC<HexaxialCompassProps> = ({
  axisDeg = null,
  highlightedLeads = [],
  size = 240,
}) => {
  const cx = 130;
  const cy = 126;
  const r = 90;

  const axisRad = axisDeg !== null ? (axisDeg * Math.PI) / 180 : 0;
  const arrowX = cx + (r - 12) * Math.cos(axisRad);
  const arrowY = cy + (r - 12) * Math.sin(axisRad);

  return (
    <svg
      viewBox="0 0 260 282"
      width={size}
      height={Math.round(size * (282 / 260))}
      className="hexaxial-svg"
      role="img"
      aria-label={axisDeg !== null ? `Cardiac axis at ${axisDeg} degrees` : 'Hexaxial limb lead diagram'}
    >
      {/* Quadrant Sectors */}
      <path d={arcSectorPath(cx, cy, r, -30, 90)} fill="rgba(16, 185, 129, 0.16)" />
      <path d={arcSectorPath(cx, cy, r, -90, -30)} fill="rgba(245, 158, 11, 0.16)" />
      <path d={arcSectorPath(cx, cy, r, 90, 180)} fill="rgba(59, 130, 246, 0.16)" />
      <path d={arcSectorPath(cx, cy, r, -180, -90)} fill="rgba(239, 68, 68, 0.14)" />

      {/* Outer Ring */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--svg-ring, #CBD5E1)" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={3} fill="var(--text, #334155)" />

      {/* Quadrant Labels */}
      <text x={cx + 36} y={cy + 42} fontSize="9.5" fontWeight="700" fill="#10B981" textAnchor="middle">
        Normal
      </text>
      <text x={cx + 36} y={cy + 53} fontSize="8" fill="#10B981" textAnchor="middle">
        -30° to +90°
      </text>
      <text x={cx + 42} y={cy - 44} fontSize="9" fontWeight="700" fill="#D97706" textAnchor="middle">
        LAD
      </text>
      <text x={cx - 46} y={cy + 44} fontSize="9" fontWeight="700" fill="#3B82F6" textAnchor="middle">
        RAD
      </text>
      <text x={cx - 46} y={cy - 44} fontSize="8.5" fontWeight="700" fill="#EF4444" textAnchor="middle">
        Extreme
      </text>

      {/* Limb Lead Rays */}
      {LIMB_AXES.map(({ lead, deg }) => {
        const rad = (deg * Math.PI) / 180;
        const xEnd = cx + r * Math.cos(rad);
        const yEnd = cy + r * Math.sin(rad);
        const xOpp = cx - r * Math.cos(rad);
        const yOpp = cy - r * Math.sin(rad);
        const lx = cx + (r + 17) * Math.cos(rad);
        const ly = cy + (r + 17) * Math.sin(rad);
        const active = highlightedLeads.includes(lead);

        return (
          <g key={lead}>
            <line
              x1={xOpp}
              y1={yOpp}
              x2={xEnd}
              y2={yEnd}
              stroke={active ? '#DC2626' : '#94A3B8'}
              strokeWidth={active ? 2.2 : 1}
              strokeDasharray={active ? undefined : '3 3'}
            />
            <circle cx={xEnd} cy={yEnd} r={active ? 4 : 2.5} fill={active ? '#DC2626' : '#64748B'} />
            <text
              x={lx}
              y={ly + 3}
              fontSize="10.5"
              fontWeight={active ? '800' : '600'}
              fill={active ? '#EF4444' : 'var(--text, #334155)'}
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {lead}
            </text>
          </g>
        );
      })}

      {/* Mean Electrical Vector Arrow */}
      {axisDeg !== null && (
        <g>
          <defs>
            <marker id="axisArrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L7,3 z" fill="#DC2626" />
            </marker>
          </defs>
          <line
            x1={cx}
            y1={cy}
            x2={arrowX}
            y2={arrowY}
            stroke="#DC2626"
            strokeWidth="3.2"
            markerEnd="url(#axisArrow)"
          />
          <rect x={cx - 32} y={258} width="64" height="19" rx="5" fill="#DC2626" />
          <text
            x={cx}
            y={271}
            fontSize="10.5"
            fontWeight="700"
            fill="#FFFFFF"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
          >
            {axisDeg > 0 ? `+${axisDeg}°` : `${axisDeg}°`}
          </text>
        </g>
      )}
    </svg>
  );
};
