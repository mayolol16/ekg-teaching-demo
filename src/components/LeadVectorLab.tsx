import React, { useEffect, useState } from 'react';
import { LeadName } from '../ecg/types';

interface LimbLeadAxis {
  lead: Extract<LeadName, 'I' | 'II' | 'III' | 'aVR' | 'aVL' | 'aVF'>;
  deg: number;
  tag: string;
}

const LIMB_VECTORS: LimbLeadAxis[] = [
  { lead: 'I', deg: 0, tag: 'L · Left (0°)' },
  { lead: 'II', deg: 60, tag: 'F · Floor (+60°)' },
  { lead: 'aVF', deg: 90, tag: 'F · Floor (+90°)' },
  { lead: 'III', deg: 120, tag: 'F · Floor (+120°)' },
  { lead: 'aVR', deg: -150, tag: 'R · Right (-150°)' },
  { lead: 'aVL', deg: -30, tag: 'L · Left (-30°)' },
];

function normalizeDeg(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

/**
 * Generates an SVG polyline path representing a QRS deflection whose amplitude
 * scales continuously with proj = cos(vectorDeg - leadDeg) from +1 (tall R)
 * through 0 (equiphasic RS) to -1 (deep QS).
 */
function buildQrsMiniPath(proj: number): string {
  const baseline = 20;
  const rAmp = Math.max(0.08, (proj + 1) * 0.5) * 14 * (proj >= -0.15 ? 1 : 0.35);
  const sAmp = Math.max(0.08, (1 - proj) * 0.5) * 14 * (proj <= 0.15 ? 1 : 0.35);

  const pts: Array<[number, number]> = [
    [2, baseline],
    [16, baseline],
    [20, baseline + 1.5], // tiny q
    [25, baseline - rAmp], // R peak
    [30, baseline + sAmp], // S trough
    [35, baseline],
    [54, baseline],
  ];
  return pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

interface LeadVectorLabProps {
  controlledAngle?: number;
  onAngleChange?: (deg: number) => void;
  readOnly?: boolean;
}

export const LeadVectorLab: React.FC<LeadVectorLabProps> = ({
  controlledAngle,
  onAngleChange,
  readOnly = false,
}) => {
  const [internalDeg, setInternalDeg] = useState(55);
  const [inspectedLead, setInspectedLead] = useState<LimbLeadAxis['lead']>('II');
  const [sweeping, setSweeping] = useState(false);

  const vectorDeg = controlledAngle !== undefined ? controlledAngle : internalDeg;

  const setVectorDeg = (next: number | ((prev: number) => number)) => {
    const resolved = typeof next === 'function' ? next(vectorDeg) : next;
    if (onAngleChange) onAngleChange(resolved);
    if (controlledAngle === undefined) setInternalDeg(resolved);
  };

  useEffect(() => {
    if (!sweeping) return;
    const id = window.setInterval(() => {
      setVectorDeg((prev) => {
        const next = prev + 3;
        return next > 180 ? next - 360 : next;
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [sweeping]);

  const cx = 150;
  const cy = 148;
  const radius = 104;

  const vRad = (vectorDeg * Math.PI) / 180;
  const vx = cx + radius * Math.cos(vRad);
  const vy = cy + radius * Math.sin(vRad);

  const activeAxis = LIMB_VECTORS.find((l) => l.lead === inspectedLead) ?? LIMB_VECTORS[1];
  const aRad = (activeAxis.deg * Math.PI) / 180;
  const activeProj = Math.cos(((vectorDeg - activeAxis.deg) * Math.PI) / 180);
  const px = cx + radius * activeProj * Math.cos(aRad);
  const py = cy + radius * activeProj * Math.sin(aRad);

  return (
    <div className="vector-lab-grid">
      {/* Left: Interactive Unit Circle */}
      <div className="vector-circle-pane">
        {!readOnly && (
          <div className="vector-controls-top">
            <div className="preset-row">
              <button type="button" className="btn btn-sm btn-outline" onClick={() => { setSweeping(false); setVectorDeg(55); }}>
                Normal (+55°)
              </button>
              <button type="button" className="btn btn-sm btn-outline" onClick={() => { setSweeping(false); setVectorDeg(-55); }}>
                LAD (-55°)
              </button>
              <button type="button" className="btn btn-sm btn-outline" onClick={() => { setSweeping(false); setVectorDeg(125); }}>
                RAD (+125°)
              </button>
              <button
                type="button"
                className={`btn btn-sm ${sweeping ? 'btn-primary' : 'btn-teal'}`}
                onClick={() => setSweeping((s) => !s)}
              >
                {sweeping ? '⏸ Pause Sweep' : '▶ Sweep 360°'}
              </button>
            </div>
          </div>
        )}

        <svg
          viewBox="0 0 300 296"
          width="290"
          height="286"
          className="unit-circle-svg"
          role="img"
          aria-label={`Unit circle showing electrical propagation vector at ${vectorDeg} degrees`}
        >
          <defs>
            <marker id="unitVecArrow" markerWidth="9" markerHeight="9" refX="7" refY="3.5" orient="auto">
              <path d="M0,0 L0,7 L8,3.5 z" fill="#DC2626" />
            </marker>
          </defs>

          {/* Unit Circle Ring */}
          <circle cx={cx} cy={cy} r={radius} fill="rgba(2, 132, 199, 0.04)" stroke="var(--svg-ring, #CBD5E1)" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r={radius * 0.5} fill="none" stroke="var(--svg-ring, #CBD5E1)" strokeWidth="0.8" strokeDasharray="3 3" />

          {/* All 6 Limb Axes */}
          {LIMB_VECTORS.map(({ lead, deg }) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = cx - radius * Math.cos(rad);
            const y1 = cy - radius * Math.sin(rad);
            const x2 = cx + radius * Math.cos(rad);
            const y2 = cy + radius * Math.sin(rad);
            const lx = cx + (radius + 20) * Math.cos(rad);
            const ly = cy + (radius + 20) * Math.sin(rad);
            const isSelected = lead === inspectedLead;

            return (
              <g key={lead} onClick={() => setInspectedLead(lead)} style={{ cursor: 'pointer' }}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isSelected ? '#0284C7' : '#94A3B8'}
                  strokeWidth={isSelected ? 2.4 : 1}
                  strokeDasharray={isSelected ? undefined : '3 3'}
                />
                <circle cx={x2} cy={y2} r={isSelected ? 4.5 : 3} fill={isSelected ? '#0284C7' : '#64748B'} />
                <text
                  x={lx}
                  y={ly + 4}
                  fontSize="11"
                  fontWeight={isSelected ? '800' : '600'}
                  fill={isSelected ? '#0284C7' : 'var(--text, #334155)'}
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {lead}
                </text>
              </g>
            );
          })}

          {/* Perpendicular Projection onto Inspected Lead */}
          <line x1={vx} y1={vy} x2={px} y2={py} stroke="#0D9488" strokeWidth="1.8" strokeDasharray="4 3" />
          <line x1={cx} y1={cy} x2={px} y2={py} stroke="#0D9488" strokeWidth="4" strokeLinecap="round" opacity="0.85" />
          <circle cx={px} cy={py} r="4.5" fill="#0D9488" />

          {/* Main Depolarization Vector */}
          <line
            x1={cx}
            y1={cy}
            x2={vx}
            y2={vy}
            stroke="#DC2626"
            strokeWidth="3.5"
            markerEnd="url(#unitVecArrow)"
          />
          <circle cx={cx} cy={cy} r="3.5" fill="#0F172A" />
        </svg>

        <div className="slider-row">
          <label htmlFor="vector-angle-slider">
            Propagation Angle: <strong className="mono-val">{vectorDeg > 0 ? `+${vectorDeg}°` : `${vectorDeg}°`}</strong>
          </label>
          <input
            id="vector-angle-slider"
            name="vectorAngle"
            type="range"
            min={-180}
            max={180}
            disabled={readOnly}
            value={vectorDeg}
            onChange={(e) => {
              setSweeping(false);
              setVectorDeg(Number(e.target.value));
            }}
            className="angle-slider"
          />
        </div>
      </div>

      {/* Right: Live Amplitude & Deflection Table across all 6 Limb Leads */}
      <div className="vector-amplitudes-pane">
        <div className="vector-rule-callout">
          <strong>Signal Propagation Rule (Click any lead row to project it on the unit circle):</strong>
          <span>
            Depolarization moving <strong>toward</strong> a lead’s positive pole → <strong className="pos-text">Positive (R)</strong>{' '}
            · <strong>Perpendicular (90°)</strong> → <strong>Equiphasic</strong> · Moving <strong>away</strong> →{' '}
            <strong className="neg-text">Negative (S/QS)</strong>.
          </span>
        </div>

        <div className="lead-proj-list">
          {LIMB_VECTORS.map((item) => {
            const diffDeg = Math.round(normalizeDeg(vectorDeg - item.deg));
            const proj = Math.cos((diffDeg * Math.PI) / 180);
            const pct = Math.round(Math.abs(proj) * 100);
            const isPos = proj >= 0;
            const isSelected = item.lead === inspectedLead;

            return (
              <button
                key={item.lead}
                type="button"
                className={`lead-proj-row ${isSelected ? 'active' : ''}`}
                onClick={() => setInspectedLead(item.lead)}
              >
                <div className="proj-lead-meta">
                  <strong>Lead {item.lead}</strong>
                  <small>{item.tag}</small>
                </div>

                <div className="proj-meter-wrap" aria-label={`Projection ${proj.toFixed(2)}`}>
                  <div className="proj-center-line" />
                  <div
                    className={`proj-bar ${isPos ? 'pos' : 'neg'}`}
                    style={{
                      width: `${pct / 2}%`,
                      left: isPos ? '50%' : `${50 - pct / 2}%`,
                    }}
                  />
                </div>

                <div className="proj-cos">
                  <span className={isPos ? 'pos-text' : 'neg-text'}>
                    {proj >= 0 ? `+${proj.toFixed(2)}` : proj.toFixed(2)}
                  </span>
                  <small>Δ{Math.abs(diffDeg)}°</small>
                </div>

                <svg viewBox="0 0 56 38" width="56" height="34" className="mini-qrs-svg" aria-hidden="true">
                  <line x1="0" y1="20" x2="56" y2="20" stroke="var(--svg-ring, #CBD5E1)" strokeWidth="0.8" strokeDasharray="2 2" />
                  <polyline
                    points={buildQrsMiniPath(proj)}
                    fill="none"
                    stroke={isSelected ? '#0284C7' : 'var(--text, #0F172A)'}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
