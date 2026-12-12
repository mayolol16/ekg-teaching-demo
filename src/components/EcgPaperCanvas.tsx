import React, { useEffect, useMemo, useRef, useState } from 'react';
import { EcgRecording, LeadName } from '../ecg/types';

export type CanvasLayoutMode = '12-lead' | 'fundamentals' | 'single';
export type WaveformHighlight = 'p' | 'pr' | 'qrs' | 'st' | 't' | 'qt' | null;

export type CanvasToolMode = 'none' | 'point' | 'label';

export interface EcgPaperCanvasProps {
  recording: EcgRecording;
  layout?: CanvasLayoutMode;
  singleLead?: LeadName;
  singleWindowSec?: [number, number];
  ghostRecording?: EcgRecording | null;
  theme?: 'paper' | 'monitor';
  calipersEnabled?: boolean;
  showAnnotations?: boolean;
  highlightedLeads?: LeadName[];
  reciprocalLeads?: LeadName[];
  highlightInterval?: WaveformHighlight;
  hideHighlightLabel?: boolean;
  livePointer?: { xPct: number; yPct: number } | null;
  pinnedLabels?: Array<{ id: string; xPct: number; yPct: number; text: string }>;
  interactiveTool?: CanvasToolMode;
  onCanvasMark?: (xPct: number, yPct: number) => void;
  onSelectLead?: (lead: LeadName) => void;
  className?: string;
}

interface LeadCellRect {
  lead: LeadName;
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
  startSec: number;
  endSec: number;
  baselineMm: number;
  isRhythmStrip?: boolean;
}

const MM_PER_SEC = 25;
const MM_PER_MV = 10;

export const EcgPaperCanvas: React.FC<EcgPaperCanvasProps> = ({
  recording,
  layout = '12-lead',
  singleLead = 'II',
  singleWindowSec = [0.15, 3.35],
  ghostRecording = null,
  theme = 'paper',
  calipersEnabled = false,
  showAnnotations = false,
  highlightedLeads = [],
  reciprocalLeads = [],
  highlightInterval = null,
  hideHighlightLabel = false,
  livePointer = null,
  pinnedLabels = [],
  interactiveTool = 'none',
  onCanvasMark,
  onSelectLead,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [containerWidth, setContainerWidth] = useState(960);

  // Caliper positions in mm from left edge of trace area
  const [caliperAMm, setCaliperAMm] = useState(42);
  const [caliperBMm, setCaliperBMm] = useState(63);
  const draggingRef = useRef<'A' | 'B' | 'BAND' | null>(null);
  const bandDragRef = useRef<{ startPointerMm: number; startAMm: number; startBMm: number } | null>(null);

  const dims = useMemo(() => {
    if (layout === 'single') {
      const spanSec = Math.max(1.5, singleWindowSec[1] - singleWindowSec[0]);
      const dataMm = spanSec * MM_PER_SEC;
      return {
        calMm: 10,
        dataMm,
        totalWidthMm: 10 + dataMm + 2,
        totalHeightMm: 52,
      };
    }
    if (layout === 'fundamentals') {
      return {
        calMm: 12,
        dataMm: 250,
        totalWidthMm: 264,
        totalHeightMm: 118,
      };
    }
    return {
      calMm: 12,
      dataMm: 250,
      totalWidthMm: 264,
      totalHeightMm: 138,
    };
  }, [layout, singleWindowSec]);

  // Reset sensible caliper default span when layout changes
  useEffect(() => {
    if (layout === 'single') {
      setCaliperAMm(22);
      setCaliperBMm(42);
    } else {
      setCaliperAMm(45);
      setCaliperBMm(66);
    }
  }, [layout]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = el.clientWidth;
      if (w > 120) setContainerWidth(w);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const minReadableWidth = layout === 'single' ? 420 : 820;
  const renderWidth = Math.max(containerWidth, minReadableWidth);
  const pxPerMm = renderWidth / dims.totalWidthMm;
  const canvasHeightPx = Math.round(dims.totalHeightMm * pxPerMm);

  const cells = useMemo<LeadCellRect[]>(() => {
    const cal = dims.calMm;
    if (layout === 'single') {
      return [
        {
          lead: singleLead,
          xMm: cal,
          yMm: 2,
          wMm: dims.dataMm,
          hMm: 44,
          startSec: singleWindowSec[0],
          endSec: singleWindowSec[1],
          baselineMm: 27,
        },
      ];
    }

    if (layout === 'fundamentals') {
      const result: LeadCellRect[] = [];
      // Top full 10s Lead II rhythm strip
      result.push({
        lead: 'II',
        xMm: cal,
        yMm: 4,
        wMm: 250,
        hMm: 40,
        startSec: 0,
        endSec: 10,
        baselineMm: 27,
        isRhythmStrip: true,
      });
      // Bottom 6 limb leads (2 rows x 3 columns, each 83.33 mm = 3.33 s)
      const limbGrid: LeadName[][] = [
        ['I', 'II', 'III'],
        ['aVR', 'aVL', 'aVF'],
      ];
      const colW = 250 / 3;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const lead = limbGrid[r][c];
          const startSec = c * (10 / 3);
          result.push({
            lead,
            xMm: cal + c * colW,
            yMm: 46 + r * 33,
            wMm: colW,
            hMm: 33,
            startSec,
            endSec: startSec + 10 / 3,
            baselineMm: 46 + r * 33 + 18,
          });
        }
      }
      return result;
    }

    // Standard 4x3 12-lead + 10s Lead II rhythm strip
    const columns: LeadName[][] = [
      ['I', 'II', 'III'],
      ['aVR', 'aVL', 'aVF'],
      ['V1', 'V2', 'V3'],
      ['V4', 'V5', 'V6'],
    ];
    const result: LeadCellRect[] = [];
    const colW = 250 / 4; // 62.5 mm = 2.5 sec
    const rowH = 31;

    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 3; r++) {
        const lead = columns[c][r];
        const startSec = c * 2.5;
        result.push({
          lead,
          xMm: cal + c * colW,
          yMm: 2 + r * rowH,
          wMm: colW,
          hMm: rowH,
          startSec,
          endSec: startSec + 2.5,
          baselineMm: 2 + r * rowH + 17.5,
        });
      }
    }

    // Bottom 10-second Lead II rhythm strip
    result.push({
      lead: 'II',
      xMm: cal,
      yMm: 96,
      wMm: 250,
      hMm: 34,
      startSec: 0,
      endSec: 10,
      baselineMm: 116,
      isRhythmStrip: true,
    });

    return result;
  }, [layout, singleLead, singleWindowSec, dims]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const widthPx = Math.round(renderWidth);
    const heightPx = canvasHeightPx;

    canvas.width = Math.round(widthPx * dpr);
    canvas.height = Math.round(heightPx * dpr);
    canvas.style.width = `${widthPx}px`;
    canvas.style.height = `${heightPx}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isMonitor = theme === 'monitor';
    const colors = isMonitor
      ? {
          bg: '#08131A',
          minorGrid: 'rgba(16, 185, 129, 0.12)',
          majorGrid: 'rgba(16, 185, 129, 0.28)',
          trace: '#34D399',
          ghost: 'rgba(148, 163, 184, 0.45)',
          label: '#E2E8F0',
          labelBg: 'rgba(8, 19, 26, 0.78)',
          divider: 'rgba(16, 185, 129, 0.45)',
          footer: '#94A3B8',
          keyTint: 'rgba(56, 189, 248, 0.14)',
          keyBorder: '#38BDF8',
          recipTint: 'rgba(251, 191, 36, 0.12)',
          recipBorder: '#FBBF24',
          caliperA: '#38BDF8',
          caliperB: '#F472B6',
          anno: '#38BDF8',
        }
      : {
          bg: '#FFFDFB',
          minorGrid: '#F7DADA',
          majorGrid: '#E4A7A7',
          trace: '#111827',
          ghost: 'rgba(13, 148, 136, 0.42)',
          label: '#1E293B',
          labelBg: 'rgba(255, 253, 251, 0.85)',
          divider: '#B91C1C',
          footer: '#64748B',
          keyTint: 'rgba(220, 38, 38, 0.08)',
          keyBorder: '#DC2626',
          recipTint: 'rgba(217, 119, 6, 0.09)',
          recipBorder: '#D97706',
          caliperA: '#0284C7',
          caliperB: '#9333EA',
          anno: '#0284C7',
        };

    // 1. Paper Background
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, widthPx, heightPx);

    // 2. 1mm Minor Grid
    ctx.beginPath();
    ctx.strokeStyle = colors.minorGrid;
    ctx.lineWidth = 0.6;
    for (let mm = 0; mm <= dims.totalWidthMm; mm += 1) {
      if (mm % 5 === 0) continue;
      const x = mm * pxPerMm;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, heightPx);
    }
    for (let mm = 0; mm <= dims.totalHeightMm; mm += 1) {
      if (mm % 5 === 0) continue;
      const y = mm * pxPerMm;
      ctx.moveTo(0, y);
      ctx.lineTo(widthPx, y);
    }
    ctx.stroke();

    // 3. 5mm Major Grid
    ctx.beginPath();
    ctx.strokeStyle = colors.majorGrid;
    ctx.lineWidth = 1.0;
    for (let mm = 0; mm <= dims.totalWidthMm; mm += 5) {
      const x = mm * pxPerMm;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, heightPx);
    }
    for (let mm = 0; mm <= dims.totalHeightMm; mm += 5) {
      const y = mm * pxPerMm;
      ctx.moveTo(0, y);
      ctx.lineTo(widthPx, y);
    }
    ctx.stroke();

    // 4. Key / Reciprocal lead highlights
    for (const cell of cells) {
      const isKey = highlightedLeads.includes(cell.lead);
      const isRecip = reciprocalLeads.includes(cell.lead);
      if (!isKey && !isRecip) continue;

      const rx = cell.xMm * pxPerMm;
      const ry = cell.yMm * pxPerMm;
      const rw = cell.wMm * pxPerMm;
      const rh = cell.hMm * pxPerMm;

      ctx.fillStyle = isKey ? colors.keyTint : colors.recipTint;
      ctx.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);

      ctx.strokeStyle = isKey ? colors.keyBorder : colors.recipBorder;
      ctx.lineWidth = 1.5;
      ctx.setLineDash(isKey ? [] : [4, 3]);
      ctx.strokeRect(rx + 1.5, ry + 1.5, rw - 3, rh - 3);
      ctx.setLineDash([]);
    }

    // 5. Interval highlight (Intro Waveform Explorer in single mode)
    if (layout === 'single' && highlightInterval && recording.truth.beats.length > 0) {
      const beat =
        recording.truth.beats.find(
          (b) =>
            b.conducted &&
            b.pOnsetSec !== null &&
            b.pOnsetSec >= singleWindowSec[0] + 0.1 &&
            b.tEndSec !== null &&
            b.tEndSec <= singleWindowSec[1] - 0.1
        ) ?? recording.truth.beats[1];

      if (beat && beat.qrsOnsetSec !== null && beat.jPointSec !== null && beat.tPeakSec !== null && beat.tEndSec !== null) {
        let tA = beat.qrsOnsetSec;
        let tB = beat.jPointSec;
        let label = '';
        if (highlightInterval === 'p' && beat.pOnsetSec !== null) {
          tA = beat.pOnsetSec;
          tB = beat.pOnsetSec + 0.09;
          label = 'P Wave (Atrial Depol.)';
        } else if (highlightInterval === 'pr' && beat.pOnsetSec !== null) {
          tA = beat.pOnsetSec;
          tB = beat.qrsOnsetSec;
          label = 'PR Interval (120–200 ms)';
        } else if (highlightInterval === 'qrs') {
          tA = beat.qrsOnsetSec;
          tB = beat.jPointSec;
          label = 'QRS Complex (< 120 ms)';
        } else if (highlightInterval === 'st') {
          tA = beat.jPointSec;
          tB = beat.jPointSec + 0.09;
          label = 'J-Point & ST Segment';
        } else if (highlightInterval === 't') {
          tA = beat.tPeakSec - 0.07;
          tB = beat.tEndSec;
          label = 'T Wave (Repolarization)';
        } else if (highlightInterval === 'qt') {
          tA = beat.qrsOnsetSec;
          tB = beat.tEndSec;
          label = 'QT Interval';
        }

        const xA = (dims.calMm + (tA - singleWindowSec[0]) * MM_PER_SEC) * pxPerMm;
        const xB = (dims.calMm + (tB - singleWindowSec[0]) * MM_PER_SEC) * pxPerMm;
        ctx.fillStyle = isMonitor ? 'rgba(56, 189, 248, 0.20)' : 'rgba(37, 99, 235, 0.13)';
        ctx.fillRect(xA, 3 * pxPerMm, Math.max(4, xB - xA), 42 * pxPerMm);

        ctx.strokeStyle = isMonitor ? '#38BDF8' : '#2563EB';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(xA, 3 * pxPerMm);
        ctx.lineTo(xA, 45 * pxPerMm);
        ctx.moveTo(xB, 3 * pxPerMm);
        ctx.lineTo(xB, 45 * pxPerMm);
        ctx.stroke();

        if (!hideHighlightLabel) {
          ctx.font = `600 ${Math.max(11, Math.round(pxPerMm * 2.3))}px Inter, system-ui, sans-serif`;
          ctx.fillStyle = isMonitor ? '#7DD3FC' : '#1D4ED8';
          ctx.fillText(label, xA + 4, 6.2 * pxPerMm);
        }
      }
    }

    // 6. Calibration pulses (10 mm tall x 5 mm wide)
    const drawCalPulse = (xMm: number, baselineMm: number) => {
      ctx.beginPath();
      ctx.strokeStyle = colors.trace;
      ctx.lineWidth = Math.max(1.2, pxPerMm * 0.34);
      const x0 = xMm * pxPerMm;
      const y0 = baselineMm * pxPerMm;
      const h = 10 * pxPerMm;
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + 2 * pxPerMm, y0);
      ctx.lineTo(x0 + 2 * pxPerMm, y0 - h);
      ctx.lineTo(x0 + 7 * pxPerMm, y0 - h);
      ctx.lineTo(x0 + 7 * pxPerMm, y0);
      ctx.lineTo(x0 + 9 * pxPerMm, y0);
      ctx.stroke();
    };

    const uniqueBaselines = new Set<number>();
    for (const c of cells) {
      if (Math.abs(c.xMm - dims.calMm) < 0.5) uniqueBaselines.add(c.baselineMm);
    }
    for (const bMm of uniqueBaselines) {
      drawCalPulse(1.5, bMm);
    }

    // 7. 1-sec & 6-sec rhythm strip timing markers (fundamentals & 12-lead)
    const rhythmCell = cells.find((c) => c.isRhythmStrip);
    if (rhythmCell) {
      ctx.fillStyle = colors.footer;
      ctx.font = `600 ${Math.max(9, Math.round(pxPerMm * 2.0))}px "JetBrains Mono", monospace`;
      for (let sec = 0; sec <= 10; sec++) {
        const tx = (rhythmCell.xMm + sec * MM_PER_SEC) * pxPerMm;
        const tyBottom = (rhythmCell.yMm + rhythmCell.hMm) * pxPerMm;
        const tyTop = rhythmCell.yMm * pxPerMm;
        ctx.beginPath();
        ctx.strokeStyle = sec === 6 ? colors.keyBorder : colors.footer;
        ctx.lineWidth = sec === 6 ? 1.5 : 1;
        ctx.moveTo(tx, tyTop);
        ctx.lineTo(tx, tyTop + 2.0 * pxPerMm);
        ctx.moveTo(tx, tyBottom - 2.0 * pxPerMm);
        ctx.lineTo(tx, tyBottom);
        ctx.stroke();
        if (sec === 3 || sec === 6 || sec === 9) {
          ctx.fillText(`${sec}s`, tx + 3, tyBottom - 1.2 * pxPerMm);
        }
      }
    }

    // 8. Ghost Normal Sinus Trace (when comparing normal vs abnormal in single mode)
    if (layout === 'single' && ghostRecording) {
      const cell = cells[0];
      const data = ghostRecording.leads[cell.lead];
      const sr = ghostRecording.sampleRateHz;
      const i0 = Math.max(0, Math.floor(cell.startSec * sr));
      const i1 = Math.min(data.length - 1, Math.ceil(cell.endSec * sr));

      ctx.beginPath();
      ctx.strokeStyle = colors.ghost;
      ctx.lineWidth = Math.max(1.5, pxPerMm * 0.42);
      ctx.setLineDash([5, 3]);
      for (let i = i0; i <= i1; i++) {
        const t = i / sr;
        const x = (cell.xMm + (t - cell.startSec) * MM_PER_SEC) * pxPerMm;
        const y = (cell.baselineMm - data[i] * MM_PER_MV) * pxPerMm;
        if (i === i0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 9. Plot ECG waveforms
    const sr = recording.sampleRateHz;
    for (const cell of cells) {
      const data = recording.leads[cell.lead];
      const i0 = Math.max(0, Math.floor(cell.startSec * sr));
      const i1 = Math.min(data.length - 1, Math.ceil(cell.endSec * sr));

      ctx.save();
      ctx.beginPath();
      ctx.rect(
        cell.xMm * pxPerMm,
        (cell.yMm - 2) * pxPerMm,
        cell.wMm * pxPerMm,
        (cell.hMm + 4) * pxPerMm
      );
      ctx.clip();

      ctx.beginPath();
      ctx.strokeStyle = colors.trace;
      ctx.lineWidth = layout === 'single' ? Math.max(1.8, pxPerMm * 0.36) : Math.max(1.25, pxPerMm * 0.36);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      for (let i = i0; i <= i1; i++) {
        const t = i / sr;
        const x = (cell.xMm + (t - cell.startSec) * MM_PER_SEC) * pxPerMm;
        const y = (cell.baselineMm - data[i] * MM_PER_MV) * pxPerMm;
        if (i === i0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Column separator tick between leads
      if (!cell.isRhythmStrip && cell.xMm > dims.calMm + 1) {
        ctx.beginPath();
        ctx.strokeStyle = colors.divider;
        ctx.lineWidth = 1.2;
        const sx = cell.xMm * pxPerMm;
        const sy = (cell.baselineMm - 5) * pxPerMm;
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 10 * pxPerMm);
        ctx.stroke();
      }

      // Lead Label Badge
      const labelText = cell.isRhythmStrip ? `${cell.lead} (Rhythm Strip · 10s)` : cell.lead;
      const fontSize = Math.max(10, Math.round(pxPerMm * (layout === 'single' ? 2.8 : 2.9)));
      ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
      const metrics = ctx.measureText(labelText);
      const lx = (cell.xMm + 1.8) * pxPerMm;
      const ly = (cell.yMm + 4.4) * pxPerMm;
      ctx.fillStyle = colors.labelBg;
      ctx.fillRect(lx - 2, ly - fontSize + 1, metrics.width + 6, fontSize + 3);
      ctx.fillStyle = highlightedLeads.includes(cell.lead)
        ? colors.keyBorder
        : reciprocalLeads.includes(cell.lead)
          ? colors.recipBorder
          : colors.label;
      ctx.fillText(labelText, lx, ly);
    }

    // 10. Diagnostic Annotations on Lead II Rhythm Strip (RR, PR, QRS brackets)
    if (showAnnotations && rhythmCell) {
      const conducted = recording.truth.beats.filter(
        (b) => b.conducted && b.qrsOnsetSec !== null && b.rPeakSec !== null && b.jPointSec !== null
      );
      if (conducted.length >= 2) {
        const rrBeatA =
          conducted.length >= 4 ? conducted[2] : conducted.length >= 3 ? conducted[1] : conducted[0];
        const rrBeatB =
          conducted.length >= 4 ? conducted[3] : conducted.length >= 3 ? conducted[2] : conducted[1];
        const b1 = conducted[0];
        const b2 = conducted[1];
        const drawBracket = (tStart: number, tEnd: number, yMm: number, text: string, color: string) => {
          const x1 = (rhythmCell.xMm + tStart * MM_PER_SEC) * pxPerMm;
          const x2 = (rhythmCell.xMm + tEnd * MM_PER_SEC) * pxPerMm;
          const y = yMm * pxPerMm;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x1, y + 4);
          ctx.lineTo(x1, y);
          ctx.lineTo(x2, y);
          ctx.lineTo(x2, y + 4);
          ctx.stroke();

          ctx.font = `700 ${Math.max(9, Math.round(pxPerMm * 2.0))}px "JetBrains Mono", monospace`;
          ctx.fillStyle = color;
          ctx.fillText(text, (x1 + x2) / 2 - ctx.measureText(text).width / 2, y - 3);
        };

        if (rrBeatA.rPeakSec !== null && rrBeatB.rPeakSec !== null) {
          const rrMs = Math.round((rrBeatB.rPeakSec - rrBeatA.rPeakSec) * 1000);
          drawBracket(
            rrBeatA.rPeakSec,
            rrBeatB.rPeakSec,
            rhythmCell.yMm + 6.5,
            `R-R ${rrMs}ms (${(rrMs / 200).toFixed(1)} lg)`,
            colors.anno
          );
        }
        if (b1.pOnsetSec !== null && b1.qrsOnsetSec !== null) {
          const prMs = Math.round((b1.qrsOnsetSec - b1.pOnsetSec) * 1000);
          drawBracket(
            b1.pOnsetSec,
            b1.qrsOnsetSec,
            rhythmCell.baselineMm + 9,
            `PR ${prMs}ms`,
            '#059669'
          );
        }
        if (b2.qrsOnsetSec !== null && b2.jPointSec !== null) {
          const qrsMs = Math.round((b2.jPointSec - b2.qrsOnsetSec) * 1000);
          drawBracket(
            b2.qrsOnsetSec,
            b2.jPointSec,
            rhythmCell.baselineMm + 9,
            `QRS ${qrsMs}ms`,
            '#D97706'
          );
        }
      }
    }

    // 11. Interactive Calipers
    if (calipersEnabled) {
      const drawCaliperLine = (mm: number, tag: string, color: string) => {
        const x = (dims.calMm + mm) * pxPerMm;
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, heightPx - 6 * pxPerMm);
        ctx.stroke();

        // Top handle pill
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x - 10, 2, 20, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(tag, x - 3.5, 13);
      };

      const xA = (dims.calMm + caliperAMm) * pxPerMm;
      const xB = (dims.calMm + caliperBMm) * pxPerMm;
      ctx.fillStyle = isMonitor ? 'rgba(56, 189, 248, 0.12)' : 'rgba(2, 132, 199, 0.08)';
      ctx.fillRect(Math.min(xA, xB), 0, Math.abs(xB - xA), heightPx - 6 * pxPerMm);

      drawCaliperLine(caliperAMm, 'A', colors.caliperA);
      drawCaliperLine(caliperBMm, 'B', colors.caliperB);
    }

    // 12. Paper Footer
    ctx.fillStyle = colors.footer;
    const footerFontPx = layout === 'single' ? Math.max(9, Math.round(pxPerMm * 1.45)) : Math.max(9, Math.round(pxPerMm * 2.0));
    ctx.font = `500 ${footerFontPx}px "JetBrains Mono", monospace`;
    const footerText =
      layout === 'single'
        ? '25 mm/s · 10 mm/mV · 1 sm = 40 ms · 1 lg = 200 ms'
        : '25 mm/s  ·  10 mm/mV  ·  500 Hz  ·  1 small box = 40 ms  ·  1 large box = 200 ms';
    ctx.fillText(footerText, dims.calMm * pxPerMm, heightPx - 1.5 * pxPerMm);
  }, [
    recording,
    ghostRecording,
    layout,
    cells,
    dims,
    renderWidth,
    canvasHeightPx,
    pxPerMm,
    theme,
    calipersEnabled,
    caliperAMm,
    caliperBMm,
    showAnnotations,
    highlightedLeads,
    reciprocalLeads,
    highlightInterval,
    hideHighlightLabel,
    singleWindowSec,
  ]);

  const getMmFromClientX = (clientX: number): number => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const xPx = clientX - rect.left;
    const mm = xPx / pxPerMm - dims.calMm;
    return Math.max(0, Math.min(dims.dataMm, mm));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xMm = (e.clientX - rect.left) / pxPerMm;
    const yMm = (e.clientY - rect.top) / pxPerMm;

    if ((interactiveTool === 'point' || interactiveTool === 'label') && onCanvasMark) {
      const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      onCanvasMark(Number(xPct.toFixed(2)), Number(yPct.toFixed(2)));
      return;
    }

    if (calipersEnabled) {
      const dataMm = xMm - dims.calMm;
      const distA = Math.abs(dataMm - caliperAMm);
      const distB = Math.abs(dataMm - caliperBMm);
      const minC = Math.min(caliperAMm, caliperBMm);
      const maxC = Math.max(caliperAMm, caliperBMm);
      if (Math.min(distA, distB) < 10) {
        draggingRef.current = distA <= distB ? 'A' : 'B';
        canvas.setPointerCapture(e.pointerId);
        return;
      }
      if (dataMm > minC && dataMm < maxC) {
        draggingRef.current = 'BAND';
        bandDragRef.current = {
          startPointerMm: dataMm,
          startAMm: caliperAMm,
          startBMm: caliperBMm,
        };
        canvas.setPointerCapture(e.pointerId);
        return;
      }
    }

    if (onSelectLead && layout !== 'single') {
      const hit = cells.find(
        (c) => xMm >= c.xMm && xMm <= c.xMm + c.wMm && yMm >= c.yMm && yMm <= c.yMm + c.hMm
      );
      if (hit) {
        onSelectLead(hit.lead);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const mm = getMmFromClientX(e.clientX);
    if (draggingRef.current === 'A') {
      setCaliperAMm(mm);
    } else if (draggingRef.current === 'B') {
      setCaliperBMm(mm);
    } else if (draggingRef.current === 'BAND' && bandDragRef.current) {
      const { startPointerMm, startAMm, startBMm } = bandDragRef.current;
      const minStart = Math.min(startAMm, startBMm);
      const maxStart = Math.max(startAMm, startBMm);
      const rawDelta = mm - startPointerMm;
      const clampedDelta = Math.max(-minStart, Math.min(dims.dataMm - maxStart, rawDelta));
      setCaliperAMm(startAMm + clampedDelta);
      setCaliperBMm(startBMm + clampedDelta);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingRef.current) {
      draggingRef.current = null;
      bandDragRef.current = null;
      canvasRef.current?.releasePointerCapture(e.pointerId);
    }
  };

  const resetCalipers = () => {
    if (layout === 'single') {
      setCaliperAMm(22);
      setCaliperBMm(42);
    } else {
      setCaliperAMm(45);
      setCaliperBMm(66);
    }
  };

  return (
    <div ref={containerRef} className={`ecg-canvas-wrapper ${className}`}>
      {calipersEnabled && (
        <div className="caliper-readout" role="status">
          <span className="caliper-badge">📐 Physical Calipers</span>
          <span>
            Drag <strong>A</strong> or <strong>B</strong> to set span · Drag shaded band to march out &amp; count boxes on the grid
          </span>
          <button type="button" className="caliper-reset-btn" onClick={resetCalipers}>
            Reset Span
          </button>
        </div>
      )}
      {layout !== 'single' && (
        <div className="mobile-pan-hint">
          ← Swipe left / right to pan all leads · Tap any lead to zoom →
        </div>
      )}
      <div className="ecg-scroll-viewport">
        <div className="ecg-canvas-stage" style={{ width: `${Math.round(renderWidth)}px` }}>
          <canvas
            ref={canvasRef}
            role={interactiveTool !== 'none' ? 'button' : 'img'}
            tabIndex={interactiveTool !== 'none' ? 0 : undefined}
            aria-label={
              interactiveTool === 'point'
                ? 'ECG Canvas — Click to place live laser pointer'
                : interactiveTool === 'label'
                  ? 'ECG Canvas — Click to pin label'
                  : '12-Lead ECG Waveform Canvas'
            }
            onKeyDown={(e) => {
              if (interactiveTool !== 'none' && onCanvasMark && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onCanvasMark(50, 50);
              }
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`ecg-canvas ${
              interactiveTool !== 'none'
                ? 'tool-marking touch-lock'
                : onSelectLead && layout !== 'single'
                  ? 'clickable-leads'
                  : ''
            } ${calipersEnabled ? 'calipers-active touch-lock' : ''}`}
          />

          {pinnedLabels.map((pin, idx) => (
            <div
              key={pin.id}
              className="pinned-anno-pin"
              style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
              aria-hidden="true"
            >
              <span className="pin-dot">{idx + 1}</span>
              <span className="pin-tag">{pin.text}</span>
            </div>
          ))}

          {livePointer && (
            <div
              className="live-pointer-dot"
              style={{ left: `${livePointer.xPct}%`, top: `${livePointer.yPct}%` }}
              aria-hidden="true"
            />
          )}
        </div>
      </div>
    </div>
  );
};
