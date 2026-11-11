import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import type {
  FullSimulationOutput,
  SimulationParameters,
  TrafficRow,
} from './safebendSimulationEngine';
import { DEFAULT_PCU } from './safebendSimulationEngine';

export interface GenerateSimulationPdfOptions {
  output: FullSimulationOutput;
  previousOutput?: FullSimulationOutput | null;
  trafficData: TrafficRow[];
  pcuFactors?: Record<string, number>;
}

export type SimulationFigureKey =
  | 'figure1_volume'
  | 'figure2_speed_los'
  | 'figure3_incident'
  | 'figure4_queue_timeline'
  | 'figure5_signal_delay'
  | 'figure6_sensor_ml';

export interface SimulationFigureAsset {
  key: SimulationFigureKey;
  figureNumber: number;
  filename: string;
  title: string;
  caption: string;
  dataUrl: string;
}

const VEHICLE_CLASSES = ['2W', 'Car', 'Auto', 'Bus/LCV', 'Truck', 'Other'] as const;

const VEHICLE_COLORS: Record<string, string> = {
  '2W': '#1f77b4',
  Car: '#ff7f0e',
  Auto: '#2ca02c',
  'Bus/LCV': '#d62728',
  Truck: '#9467bd',
  Other: '#8c564b',
};

const VEHICLE_LABELS: Record<string, string> = {
  '2W': 'Two-wheeler (2W)',
  Car: 'Car / Jeep',
  Auto: 'Auto',
  'Bus/LCV': 'Bus / LCV',
  Truck: 'Truck',
  Other: 'Other',
};

/**
 * Standard PDF Type1 fonts use WinAnsi encoding; normalize non-WinAnsi symbols
 * so tables, math expressions, and arrows render cleanly without glyph artifacts.
 */
function sanitizePdfText(text: string): string {
  return String(text ?? '')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2191/g, '(+)')
    .replace(/\u2193/g, '(-)')
    .replace(/\u2212/g, '-')
    .replace(/\u0394/g, 'Delta ')
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/\u00d7/g, 'x')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"');
}

function niceCeil(val: number, steps = [1, 2, 2.5, 5, 10]): number {
  if (val <= 0) return 10;
  const exp = Math.floor(Math.log10(val));
  const base = Math.pow(10, exp);
  const frac = val / base;
  for (const s of steps) {
    if (frac <= s) return s * base;
  }
  return 10 * base;
}

function createHiDpiCanvas(
  logicalW: number,
  logicalH: number
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, logicalW, logicalH);
  return { canvas, ctx };
}

function drawPlotBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function drawHorizontalGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  maxVal: number,
  ticks = 5,
  formatter: (v: number) => string = (v) => `${Math.round(v)}`
) {
  ctx.font = '10px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= ticks; i++) {
    const frac = i / ticks;
    const val = maxVal * frac;
    const py = y + h - frac * h;
    ctx.strokeStyle = i === 0 ? '#334155' : '#e2e8f0';
    ctx.lineWidth = i === 0 ? 1 : 0.7;
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.fillText(formatter(val), x - 6, py);
  }
}

/**
 * Figure 1: Stacked vertical bar chart of classified hourly traffic volumes.
 */
function renderClassifiedVolumeChart(trafficData: TrafficRow[]): string | null {
  const W = 680;
  const H = 290;
  const res = createHiDpiCanvas(W, H);
  if (!res) return null;
  const { canvas, ctx } = res;

  const pad = { top: 46, right: 20, bottom: 44, left: 56 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('Classified Hourly Traffic Volume - Study Corridor (Both Directions)', W / 2, 16);

  // Legend (2 rows x 3 cols at top of plot)
  const legCols = 3;
  const legStartX = W / 2 - 205;
  VEHICLE_CLASSES.forEach((cls, idx) => {
    const col = idx % legCols;
    const row = Math.floor(idx / legCols);
    const lx = legStartX + col * 145;
    const ly = 26 + row * 12;
    ctx.fillStyle = VEHICLE_COLORS[cls];
    ctx.fillRect(lx, ly, 12, 8);
    ctx.fillStyle = '#1e293b';
    ctx.font = '9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(VEHICLE_LABELS[cls] || cls, lx + 16, ly + 4);
  });

  const totals = trafficData.map((row) =>
    VEHICLE_CLASSES.reduce((s, c) => s + (Number(row.counts[c]) || 0), 0)
  );
  const maxTotal = niceCeil(Math.max(...totals, 50) * 1.12);

  drawHorizontalGrid(ctx, pad.left, pad.top + 8, plotW, plotH - 8, maxTotal, 5);
  drawPlotBox(ctx, pad.left, pad.top + 8, plotW, plotH - 8);

  const chartTop = pad.top + 8;
  const chartH = plotH - 8;
  const n = Math.max(1, trafficData.length);
  const stepX = plotW / n;
  const barW = Math.min(34, stepX * 0.68);

  trafficData.forEach((row, i) => {
    const bx = pad.left + i * stepX + (stepX - barW) / 2;
    let accum = 0;

    for (const cls of VEHICLE_CLASSES) {
      const val = Number(row.counts[cls]) || 0;
      if (val <= 0) continue;
      const segH = (val / maxTotal) * chartH;
      const by = chartTop + chartH - ((accum + val) / maxTotal) * chartH;
      ctx.fillStyle = VEHICLE_COLORS[cls];
      ctx.fillRect(bx, by, barW, segH);
      accum += val;
    }

    // Subtle bar total value on top
    ctx.fillStyle = '#334155';
    ctx.font = '8px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const topY = chartTop + chartH - (accum / maxTotal) * chartH;
    ctx.fillText(`${Math.round(accum)}`, bx + barW / 2, topY - 2);

    // X tick label
    const shortHour = row.hour.split('-')[0] || row.hour;
    ctx.fillStyle = '#1e293b';
    ctx.font = n > 12 ? '8.5px Georgia, "Times New Roman", serif' : '9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(shortHour, bx + barW / 2, chartTop + chartH + 5);
  });

  // Axis labels
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 10.5px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('Operating Hour', pad.left + plotW / 2, H - 4);

  ctx.save();
  ctx.translate(16, chartTop + chartH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('Vehicles / hour', 0, 0);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

/**
 * Figure 2: Dual-panel Speed Profile & v/c Ratio with LOS Thresholds.
 */
function renderSpeedAndLosChart(output: FullSimulationOutput): string | null {
  const W = 680;
  const H = 250;
  const res = createHiDpiCanvas(W, H);
  if (!res) return null;
  const { canvas, ctx } = res;

  const rows = output.partA;
  const panels = [
    { x: 52, y: 34, w: 274, h: 170, title: 'Corridor Operating Speed (km/h)' },
    { x: 386, y: 34, w: 274, h: 170, title: 'Volume-to-Capacity Ratio (v/c) & LOS Bands' },
  ];

  // Panel 1: Speed trajectory
  {
    const p = panels[0];
    const maxSpeed = niceCeil(Math.max(output.params.v_free, ...rows.map((r) => r.speedKmh)) * 1.15);
    drawHorizontalGrid(ctx, p.x, p.y, p.w, p.h, maxSpeed, 4);
    drawPlotBox(ctx, p.x, p.y, p.w, p.h);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.title, p.x + p.w / 2, 18);

    const n = Math.max(1, rows.length);
    const stepX = n > 1 ? p.w / (n - 1) : p.w / 2;

    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    rows.forEach((r, i) => {
      const px = n > 1 ? p.x + i * stepX : p.x + p.w / 2;
      const py = p.y + p.h - (r.speedKmh / maxSpeed) * p.h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    rows.forEach((r, i) => {
      const px = n > 1 ? p.x + i * stepX : p.x + p.w / 2;
      const py = p.y + p.h - (r.speedKmh / maxSpeed) * p.h;
      ctx.fillStyle = '#0369a1';
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();

      if (n <= 8 || i % 2 === 0 || i === n - 1) {
        ctx.fillStyle = '#334155';
        ctx.font = '8px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(r.hour.split('-')[0], px, p.y + p.h + 5);
      }
    });

    ctx.fillStyle = '#0f172a';
    ctx.font = '9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Hour of Day', p.x + p.w / 2, H - 14);
  }

  // Panel 2: v/c Ratio + LOS lines
  {
    const p = panels[1];
    const maxVC = Math.max(0.8, niceCeil(Math.max(...rows.map((r) => r.vcRatio), 0.6) * 1.15, [0.8, 1.0, 1.2, 1.5]));
    drawHorizontalGrid(ctx, p.x, p.y, p.w, p.h, maxVC, 4, (v) => v.toFixed(2));
    drawPlotBox(ctx, p.x, p.y, p.w, p.h);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.title, p.x + p.w / 2, 18);

    const losThresholds = [
      { limit: 0.2, label: 'LOS A/B (0.20)', color: '#16a34a' },
      { limit: 0.4, label: 'LOS B/C (0.40)', color: '#d97706' },
      { limit: 0.6, label: 'LOS C/D (0.60)', color: '#dc2626' },
    ];
    losThresholds.forEach((th) => {
      if (th.limit <= maxVC) {
        const ty = p.y + p.h - (th.limit / maxVC) * p.h;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = th.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, ty);
        ctx.lineTo(p.x + p.w, ty);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = th.color;
        ctx.font = '7.5px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(th.label, p.x + p.w - 4, ty - 2);
      }
    });

    const n = Math.max(1, rows.length);
    const barW = Math.min(18, (p.w / n) * 0.65);
    const stepX = p.w / n;

    rows.forEach((r, i) => {
      const bx = p.x + i * stepX + (stepX - barW) / 2;
      const bh = (r.vcRatio / maxVC) * p.h;
      const by = p.y + p.h - bh;
      ctx.fillStyle =
        r.los === 'A' ? '#10b981' : r.los === 'B' ? '#0ea5e9' : r.los === 'C' ? '#f59e0b' : '#e11d48';
      ctx.fillRect(bx, by, barW, bh);

      if (n <= 8 || i % 2 === 0 || i === n - 1) {
        ctx.fillStyle = '#334155';
        ctx.font = '8px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(r.hour.split('-')[0], bx + barW / 2, p.y + p.h + 5);
      }
    });

    ctx.fillStyle = '#0f172a';
    ctx.font = '9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Hour of Day', p.x + p.w / 2, H - 14);
  }

  return canvas.toDataURL('image/png');
}

/**
 * Figure 3: Three-panel Incident Monte Carlo Comparison (Existing vs SafeBend).
 */
function renderIncidentComparisonChart(output: FullSimulationOutput): string | null {
  const W = 680;
  const H = 245;
  const res = createHiDpiCanvas(W, H);
  if (!res) return null;
  const { canvas, ctx } = res;

  const { partB } = output;
  const panels = [
    {
      x: 48,
      y: 36,
      w: 175,
      h: 168,
      title: 'Hidden-Obstacle Approach\nEvents (per incident)',
      items: [
        { label: 'Existing', val: partB.hiddenEvents.existing, color: '#94a3b8' },
        { label: 'SafeBend', val: partB.hiddenEvents.safeBend, color: '#2e7d32' },
      ],
      fmt: (v: number) => v.toFixed(1),
    },
    {
      x: 268,
      y: 36,
      w: 175,
      h: 168,
      title: 'Max Queue Length Inside\nCorridor (m)',
      items: [
        { label: 'Existing', val: partB.maxQueueM.existing, color: '#94a3b8' },
        { label: 'SafeBend', val: partB.maxQueueM.safeBend, color: '#2e7d32' },
      ],
      fmt: (v: number) => `${Math.round(v)}`,
    },
    {
      x: 488,
      y: 36,
      w: 175,
      h: 168,
      title: 'Mean Vehicle Delay by\nDirection (s/veh)',
      items: [
        { label: 'Blk (Ext)', val: partB.delayBlockedS.existing, color: '#94a3b8' },
        { label: 'Blk (SB)', val: partB.delayBlockedS.safeBend, color: '#2e7d32' },
        { label: 'Opp (SB)', val: partB.delayOppositeS.safeBend, color: '#0284c7' },
      ],
      fmt: (v: number) => `${Math.round(v)}s`,
    },
  ];

  panels.forEach((p) => {
    const titleLines = p.title.split('\n');
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, p.x + p.w / 2, 14 + idx * 12);
    });

    const maxV = niceCeil(Math.max(...p.items.map((it) => it.val), 10) * 1.18);
    drawHorizontalGrid(ctx, p.x, p.y, p.w, p.h, maxV, 4);
    drawPlotBox(ctx, p.x, p.y, p.w, p.h);

    const n = p.items.length;
    const slotW = p.w / n;
    const barW = Math.min(44, slotW * 0.62);

    p.items.forEach((it, idx) => {
      const bx = p.x + idx * slotW + (slotW - barW) / 2;
      const bh = (it.val / maxV) * p.h;
      const by = p.y + p.h - bh;
      ctx.fillStyle = it.color;
      ctx.fillRect(bx, by, barW, bh);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 9px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(p.fmt(it.val), bx + barW / 2, by - 3);

      ctx.fillStyle = '#1e293b';
      ctx.font = '9px Georgia, "Times New Roman", serif';
      ctx.textBaseline = 'top';
      ctx.fillText(it.label, bx + barW / 2, p.y + p.h + 6);
    });
  });

  return canvas.toDataURL('image/png');
}

/**
 * Figure 4: Incident Queue Buildup & Clearance Timeline (60-Minute Window).
 */
function renderQueueTimelineChart(output: FullSimulationOutput): string | null {
  const W = 680;
  const H = 220;
  const res = createHiDpiCanvas(W, H);
  if (!res) return null;
  const { canvas, ctx } = res;

  const timeline = output.partB.timeline;
  const pad = { top: 34, right: 24, bottom: 38, left: 56 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11.5px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('Incident Queue Build-Up Inside Corridor Over Time (60-Minute Profile)', W / 2, 16);

  const maxQ = niceCeil(
    Math.max(
      ...timeline.map((t) => Math.max(t.existingQueueM, t.safeBendQueueM)),
      output.params.bend_spacing_m
    ) * 1.15
  );
  drawHorizontalGrid(ctx, pad.left, pad.top, plotW, plotH, maxQ, 4);
  drawPlotBox(ctx, pad.left, pad.top, plotW, plotH);

  // Legend
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(pad.left + plotW - 220, pad.top + 8, 212, 34);
  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(pad.left + plotW - 220, pad.top + 8, 212, 34);

  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pad.left + plotW - 210, pad.top + 19);
  ctx.lineTo(pad.left + plotW - 190, pad.top + 19);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.font = '9px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Existing Corridor (No Entry Control)', pad.left + plotW - 184, pad.top + 19);

  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pad.left + plotW - 210, pad.top + 33);
  ctx.lineTo(pad.left + plotW - 190, pad.top + 33);
  ctx.stroke();
  ctx.fillStyle = '#1e293b';
  ctx.fillText('SafeBend Active Portal Hold', pad.left + plotW - 184, pad.top + 33);

  const n = Math.max(1, timeline.length);
  const maxMin = Math.max(...timeline.map((t) => t.timeMin), 60);

  const drawSeries = (key: 'existingQueueM' | 'safeBendQueueM', stroke: string, fill: string) => {
    // Area
    ctx.beginPath();
    timeline.forEach((pt, idx) => {
      const px = pad.left + (pt.timeMin / maxMin) * plotW;
      const py = pad.top + plotH - (pt[key] / maxQ) * plotH;
      if (idx === 0) ctx.moveTo(px, pad.top + plotH);
      ctx.lineTo(px, py);
    });
    if (timeline.length > 0) {
      const last = timeline[timeline.length - 1];
      ctx.lineTo(pad.left + (last.timeMin / maxMin) * plotW, pad.top + plotH);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    // Line
    ctx.beginPath();
    timeline.forEach((pt, idx) => {
      const px = pad.left + (pt.timeMin / maxMin) * plotW;
      const py = pad.top + plotH - (pt[key] / maxQ) * plotH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  };

  drawSeries('existingQueueM', '#dc2626', 'rgba(220, 38, 38, 0.14)');
  drawSeries('safeBendQueueM', '#059669', 'rgba(5, 150, 105, 0.22)');

  // X ticks
  timeline.forEach((pt, i) => {
    if (n <= 8 || i % 2 === 0 || i === n - 1) {
      const px = pad.left + (pt.timeMin / maxMin) * plotW;
      ctx.fillStyle = '#334155';
      ctx.font = '8.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${pt.timeMin}m`, px, pad.top + plotH + 5);
    }
  });

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('Elapsed Incident Time (minutes)', pad.left + plotW / 2, H - 6);

  ctx.save();
  ctx.translate(16, pad.top + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'top';
  ctx.fillText('Queue Length (m)', 0, 0);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

/**
 * Figure 5: Two-panel Signal Control Comparison (Scenario Bar Chart & Demand Sweep Curve).
 */
function renderSignalDelayChart(output: FullSimulationOutput): string | null {
  const W = 680;
  const H = 250;
  const res = createHiDpiCanvas(W, H);
  if (!res) return null;
  const { canvas, ctx } = res;

  // Left Panel: Scenario comparison grouped bars
  {
    const x = 50;
    const y = 38;
    const w = 278;
    const h = 166;
    const scenarios = output.partC.scenarios;
    const maxD = niceCeil(
      Math.max(...scenarios.map((s) => Math.max(s.fixedDelayS, s.adaptiveDelayS)), 15) * 1.25
    );

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scenario Delay: Fixed-Time vs. Adaptive', x + w / 2, 18);

    drawHorizontalGrid(ctx, x, y, w, h, maxD, 5);
    drawPlotBox(ctx, x, y, w, h);

    // Legend
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 8, y + 6, 12, 8);
    ctx.fillStyle = '#1e293b';
    ctx.font = '8.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Fixed-time (${output.params.fixed_green_s}s/${output.params.fixed_green_s}s)`, x + 24, y + 10);

    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(x + 8, y + 18, 12, 8);
    ctx.fillStyle = '#1e293b';
    ctx.fillText('Adaptive (SafeBend)', x + 24, y + 22);

    const n = Math.max(1, scenarios.length);
    const groupW = w / n;
    const barW = Math.min(26, groupW * 0.34);

    scenarios.forEach((sc, i) => {
      const gx = x + i * groupW + groupW / 2;
      const fxH = (sc.fixedDelayS / maxD) * h;
      const adH = (sc.adaptiveDelayS / maxD) * h;

      // Fixed bar
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(gx - barW - 2, y + h - fxH, barW, fxH);
      ctx.fillStyle = '#334155';
      ctx.font = '8px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${sc.fixedDelayS}`, gx - barW / 2 - 2, y + h - fxH - 2);

      // Adaptive bar
      ctx.fillStyle = '#2e7d32';
      ctx.fillRect(gx + 2, y + h - adH, barW, adH);
      ctx.fillStyle = '#14532d';
      ctx.font = 'bold 8px Georgia, "Times New Roman", serif';
      ctx.fillText(`${sc.adaptiveDelayS}`, gx + barW / 2 + 2, y + h - adH - 2);

      // Scenario X label
      ctx.fillStyle = '#1e293b';
      ctx.font = '8px Georgia, "Times New Roman", serif';
      ctx.textBaseline = 'top';
      const labelShort = sc.scenario.split('(')[0].trim();
      ctx.fillText(labelShort, gx, y + h + 5);
      ctx.fillStyle = '#64748b';
      ctx.font = '7.5px Georgia, "Times New Roman", serif';
      ctx.fillText(`(${sc.rateA}/${sc.rateB} veh/m)`, gx, y + h + 15);
    });

    ctx.save();
    ctx.translate(14, y + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Average Delay (s / veh)', 0, 0);
    ctx.restore();
  }

  // Right Panel: Demand Sweep Curve (1-7 veh/min)
  {
    const x = 386;
    const y = 38;
    const w = 274;
    const h = 166;
    const sweep = output.partC.sweep;
    const maxD = niceCeil(
      Math.max(...sweep.map((s) => Math.max(s.fixedDelayS, s.adaptiveDelayS)), 20) * 1.15
    );

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Delay Sensitivity Across Arrival Demand Sweep', x + w / 2, 18);

    drawHorizontalGrid(ctx, x, y, w, h, maxD, 5);
    drawPlotBox(ctx, x, y, w, h);

    // Legend
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 12);
    ctx.lineTo(x + 32, y + 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#1e293b';
    ctx.font = '8.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Fixed-Time Control', x + 36, y + 12);

    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 25);
    ctx.lineTo(x + 32, y + 25);
    ctx.stroke();
    ctx.fillText('Adaptive Control (SafeBend)', x + 36, y + 25);

    const n = Math.max(1, sweep.length);
    const stepX = n > 1 ? w / (n - 1) : w / 2;

    // Fixed line
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    sweep.forEach((pt, i) => {
      const px = x + i * stepX;
      const py = y + h - (pt.fixedDelayS / maxD) * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();

    // Adaptive line
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    sweep.forEach((pt, i) => {
      const px = x + i * stepX;
      const py = y + h - (pt.adaptiveDelayS / maxD) * h;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Points + X labels
    sweep.forEach((pt, i) => {
      const px = x + i * stepX;
      const pyF = y + h - (pt.fixedDelayS / maxD) * h;
      const pyA = y + h - (pt.adaptiveDelayS / maxD) * h;

      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(px, pyF, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.arc(px, pyA, 3.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.font = '8.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${pt.ratePerDirection}`, px, y + h + 6);
    });

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Arrivals per Direction (veh/min)', x + w / 2, H - 14);
  }

  return canvas.toDataURL('image/png');
}

/**
 * Figure 6: Side-by-side Confusion Matrix Heatmap & Random Forest Feature Importance.
 */
function renderSensorMlChart(output: FullSimulationOutput): string | null {
  const W = 680;
  const H = 275;
  const res = createHiDpiCanvas(W, H);
  if (!res) return null;
  const { canvas, ctx } = res;

  const { confusionMatrix, featureImportance } = output.partD;

  // Left Panel: Confusion Matrix Heatmap (Greens colormap)
  {
    const gx = 96;
    const gy = 34;
    const size = 180;
    const classes = confusionMatrix.classes;
    const matrix = confusionMatrix.matrix;
    const k = Math.max(1, classes.length);
    const cellW = size / k;
    const cellH = size / k;
    const maxCell = Math.max(1, ...matrix.flat());

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Random Forest Confusion Matrix', gx + size / 2, 16);

    matrix.forEach((row, r) => {
      row.forEach((val, c) => {
        const cx = gx + c * cellW;
        const cy = gy + r * cellH;
        const t = Math.pow(val / maxCell, 0.55); // smooth green intensity scaling
        const red = Math.round(247 - t * 227);
        const green = Math.round(252 - t * 155);
        const blue = Math.round(245 - t * 212);
        ctx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
        ctx.fillRect(cx, cy, cellW, cellH);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.6;
        ctx.strokeRect(cx, cy, cellW, cellH);

        ctx.fillStyle = t > 0.55 ? '#ffffff' : '#0f172a';
        ctx.font = 'bold 10px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${val}`, cx + cellW / 2, cy + cellH / 2);
      });
    });

    drawPlotBox(ctx, gx, gy, size, size);

    // Y axis class names (Actual)
    classes.forEach((cls, r) => {
      const cy = gy + r * cellH + cellH / 2;
      ctx.fillStyle = '#1e293b';
      ctx.font = '8.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(cls, gx - 6, cy);
    });

    // X axis rotated class names (Predicted)
    classes.forEach((cls, c) => {
      const cx = gx + c * cellW + cellW / 2;
      ctx.save();
      ctx.translate(cx, gy + size + 7);
      ctx.rotate(-Math.PI / 7);
      ctx.fillStyle = '#1e293b';
      ctx.font = '8.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(cls, 0, 0);
      ctx.restore();
    });

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Predicted Event Class', gx + size / 2, H - 10);

    ctx.save();
    ctx.translate(16, gy + size / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top';
    ctx.fillText('Actual Event Class', 0, 0);
    ctx.restore();
  }

  // Right Panel: Horizontal Feature Importance Bars
  {
    const fx = 425;
    const fy = 34;
    const fw = 232;
    const fh = 180;
    const feats = [...featureImportance].sort((a, b) => a.rank - b.rank);
    const maxImp = Math.max(0.35, niceCeil(Math.max(...feats.map((f) => f.importance), 0.3) * 1.15, [0.25, 0.3, 0.35, 0.4, 0.5]));

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sensor Feature Importance (Gini Index)', fx + fw / 2, 16);

    // Vertical gridlines
    ctx.font = '8.5px Georgia, "Times New Roman", serif';
    for (let i = 0; i <= 4; i++) {
      const val = (maxImp * i) / 4;
      const gx = fx + (i / 4) * fw;
      ctx.strokeStyle = i === 0 ? '#334155' : '#e2e8f0';
      ctx.lineWidth = i === 0 ? 1 : 0.7;
      ctx.beginPath();
      ctx.moveTo(gx, fy);
      ctx.lineTo(gx, fy + fh);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(val.toFixed(2), gx, fy + fh + 5);
    }

    drawPlotBox(ctx, fx, fy, fw, fh);

    const n = Math.max(1, feats.length);
    const slotH = fh / n;
    const barH = Math.min(22, slotH * 0.6);

    feats.forEach((ft, idx) => {
      const by = fy + idx * slotH + (slotH - barH) / 2;
      const bw = (ft.importance / maxImp) * fw;
      ctx.fillStyle = idx === 0 ? '#0f766e' : idx === 1 ? '#0284c7' : '#3b82f6';
      ctx.fillRect(fx, by, bw, barH);

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 8.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ft.importance.toFixed(3), fx + bw + 4, by + barH / 2);

      ctx.fillStyle = '#1e293b';
      ctx.font = '8.5px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'right';
      ctx.fillText(ft.feature, fx - 6, by + barH / 2);
    });

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('Relative Importance Weight', fx + fw / 2, H - 10);
  }

  return canvas.toDataURL('image/png');
}

interface TableColumn {
  header: string;
  width: number;
  align?: 'left' | 'center' | 'right';
}

interface TocEntry {
  num: string;
  title: string;
  page: number;
  yPos?: number;
}

class SafeBendPdfBuilder {
  public readonly doc: jsPDF;
  private y = 24;
  private readonly left = 19;
  private readonly right = 191;
  private readonly contentW = 172;
  private readonly topStart = 24;
  private readonly bottomLimit = 272;
  private readonly runLabel: string;
  public readonly tocEntries: TocEntry[] = [];

  constructor(runLabel: string) {
    this.doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    this.runLabel = sanitizePdfText(runLabel);
    this.drawPageFrame(true);
  }

  private drawPageFrame(isCover: boolean) {
    // Academic border box matching reference document style
    this.doc.setDrawColor(51, 65, 85);
    this.doc.setLineWidth(0.35);
    this.doc.rect(12, 12, 186, 273);

    if (!isCover) {
      this.doc.setFont('times', 'italic');
      this.doc.setFontSize(8);
      this.doc.setTextColor(100, 116, 139);
      this.doc.text('SafeBend Simulation Evaluation Report', this.left, 17.5);
      this.doc.text(this.runLabel, this.right, 17.5, { align: 'right' });
      this.doc.setDrawColor(203, 213, 225);
      this.doc.setLineWidth(0.2);
      this.doc.line(this.left, 19.2, this.right, 19.2);
    }
  }

  public addNewPage(): number {
    this.doc.addPage();
    this.drawPageFrame(false);
    this.y = this.topStart;
    return this.doc.getNumberOfPages();
  }

  /** Ensure space and return whether a page break occurred so callers can restore font state. */
  public ensureSpace(neededMm: number): boolean {
    if (this.y + neededMm > this.bottomLimit) {
      this.addNewPage();
      return true;
    }
    return false;
  }

  public getY(): number {
    return this.y;
  }

  public setY(newY: number) {
    this.y = newY;
  }

  public addSectionHeading(num: string, title: string) {
    this.ensureSpace(18);
    const page = this.doc.getNumberOfPages();
    this.tocEntries.push({ num, title: sanitizePdfText(title), page });

    this.y += 2;
    this.doc.setFont('times', 'bold');
    this.doc.setFontSize(12.5);
    this.doc.setTextColor(15, 23, 42);
    this.doc.text(sanitizePdfText(`${num}. ${title}`), this.left, this.y);
    this.y += 2.2;
    this.doc.setDrawColor(30, 64, 175);
    this.doc.setLineWidth(0.45);
    this.doc.line(this.left, this.y, this.right, this.y);
    this.y += 5.5;
  }

  public addSubHeading(title: string) {
    this.ensureSpace(12);
    this.y += 1.5;
    this.doc.setFont('times', 'bold');
    this.doc.setFontSize(10.5);
    this.doc.setTextColor(30, 41, 59);
    this.doc.text(sanitizePdfText(title), this.left, this.y);
    this.y += 5;
  }

  public addParagraph(text: string, opts?: { italic?: boolean; fontSize?: number; color?: [number, number, number]; spacingAfter?: number }) {
    const clean = sanitizePdfText(text);
    const fontSize = opts?.fontSize ?? 10;
    const style = opts?.italic ? 'italic' : 'normal';
    const lineH = fontSize * 0.45;
    const [r, g, b] = opts?.color ?? [24, 24, 27];

    const applyStyle = () => {
      this.doc.setFont('times', style);
      this.doc.setFontSize(fontSize);
      this.doc.setTextColor(r, g, b);
    };

    applyStyle();
    const lines: string[] = this.doc.splitTextToSize(clean, this.contentW);
    for (const line of lines) {
      if (this.ensureSpace(lineH + 1.5)) {
        applyStyle();
      }
      this.doc.text(line, this.left, this.y);
      this.y += lineH;
    }
    this.y += opts?.spacingAfter ?? 2.8;
  }

  public addBullets(items: string[], fontSize = 9.8) {
    const lineH = fontSize * 0.44;
    const applyStyle = () => {
      this.doc.setFont('times', 'normal');
      this.doc.setFontSize(fontSize);
      this.doc.setTextColor(24, 24, 27);
    };

    applyStyle();
    for (const raw of items) {
      const clean = sanitizePdfText(raw);
      const lines: string[] = this.doc.splitTextToSize(clean, this.contentW - 6);
      if (this.ensureSpace(lines.length * lineH + 2)) {
        applyStyle();
      }
      this.doc.text('\u2022', this.left + 1.5, this.y);
      lines.forEach((line) => {
        if (this.ensureSpace(lineH + 1)) {
          applyStyle();
        }
        this.doc.text(line, this.left + 5.5, this.y);
        this.y += lineH;
      });
      this.y += 1.4;
    }
    this.y += 1.5;
  }

  public drawTable(
    columns: TableColumn[],
    rows: Array<{ cells: string[]; isSummary?: boolean }>,
    caption?: string,
    opts?: { fontSize?: number; headerBg?: [number, number, number] }
  ) {
    const fontSize = opts?.fontSize ?? 8.6;
    const headerBg = opts?.headerBg ?? [217, 226, 243]; // Academic slate-blue #D9E2F3
    const lineH = fontSize * 0.41;
    const cellPadX = 2.0;
    const cellPadY = 1.8;

    const totalSpecifiedW = columns.reduce((s, c) => s + c.width, 0);
    const scale = this.contentW / totalSpecifiedW;
    const widths = columns.map((c) => c.width * scale);

    const renderRow = (cells: string[], isHeader: boolean, isSummary: boolean, yPos: number): number => {
      this.doc.setFont('times', isHeader || isSummary ? 'bold' : 'normal');
      this.doc.setFontSize(fontSize);

      const wrappedCells = cells.map((cell, idx) =>
        this.doc.splitTextToSize(sanitizePdfText(cell), Math.max(8, widths[idx] - cellPadX * 2)) as string[]
      );
      const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length));
      const rowH = maxLines * lineH + cellPadY * 2;

      let cx = this.left;
      wrappedCells.forEach((lines, idx) => {
        const cw = widths[idx];
        if (isHeader) {
          this.doc.setFillColor(headerBg[0], headerBg[1], headerBg[2]);
          this.doc.rect(cx, yPos, cw, rowH, 'FD');
        } else if (isSummary) {
          this.doc.setFillColor(241, 245, 249);
          this.doc.rect(cx, yPos, cw, rowH, 'FD');
        } else {
          this.doc.setFillColor(255, 255, 255);
          this.doc.rect(cx, yPos, cw, rowH, 'D');
        }

        this.doc.setTextColor(15, 23, 42);
        const align = columns[idx].align ?? 'left';
        lines.forEach((line, lIdx) => {
          const textY = yPos + cellPadY + lineH * 0.78 + lIdx * lineH;
          const textX =
            align === 'right'
              ? cx + cw - cellPadX
              : align === 'center'
                ? cx + cw / 2
                : cx + cellPadX;
          this.doc.text(line, textX, textY, { align });
        });
        cx += cw;
      });
      return rowH;
    };

    const estimateRowHeight = (cells: string[], isBold: boolean): number => {
      this.doc.setFont('times', isBold ? 'bold' : 'normal');
      this.doc.setFontSize(fontSize);
      const maxLines = Math.max(
        1,
        ...cells.map((c, idx) =>
          (this.doc.splitTextToSize(sanitizePdfText(c), Math.max(8, widths[idx] - cellPadX * 2)) as string[]).length
        )
      );
      return maxLines * lineH + cellPadY * 2;
    };

    const headerCells = columns.map((c) => c.header);
    const headerH = estimateRowHeight(headerCells, true);
    const firstRowH = rows.length > 0 ? estimateRowHeight(rows[0].cells, false) : 0;

    this.ensureSpace(headerH + firstRowH + 4);
    this.doc.setDrawColor(100, 116, 139);
    this.doc.setLineWidth(0.22);

    this.y += renderRow(headerCells, true, false, this.y);

    for (const row of rows) {
      const estH = estimateRowHeight(row.cells, Boolean(row.isSummary));
      if (this.y + estH > this.bottomLimit) {
        this.addNewPage();
        this.doc.setDrawColor(100, 116, 139);
        this.doc.setLineWidth(0.22);
        this.y += renderRow(headerCells, true, false, this.y);
      }
      this.y += renderRow(row.cells, false, Boolean(row.isSummary), this.y);
    }

    this.y += 4;
    if (caption) {
      this.ensureSpace(7);
      this.doc.setFont('times', 'italic');
      this.doc.setFontSize(9);
      this.doc.setTextColor(30, 41, 59);
      const capLines: string[] = this.doc.splitTextToSize(sanitizePdfText(caption), this.contentW);
      capLines.forEach((line) => {
        this.doc.text(line, this.left + this.contentW / 2, this.y, { align: 'center' });
        this.y += 4.0;
      });
      this.y += 2.5;
    }
  }

  public addFigure(dataUrl: string | null, heightMm: number, caption: string) {
    if (!dataUrl) return;
    const totalNeeded = heightMm + 11;
    this.ensureSpace(totalNeeded);

    this.doc.setDrawColor(226, 232, 240);
    this.doc.setLineWidth(0.25);
    this.doc.addImage(dataUrl, 'PNG', this.left, this.y, this.contentW, heightMm, undefined, 'FAST');
    this.y += heightMm + 4.5;

    this.doc.setFont('times', 'italic');
    this.doc.setFontSize(9);
    this.doc.setTextColor(30, 41, 59);
    const capLines: string[] = this.doc.splitTextToSize(sanitizePdfText(caption), this.contentW);
    capLines.forEach((line) => {
      this.doc.text(line, this.left + this.contentW / 2, this.y, { align: 'center' });
      this.y += 4.0;
    });
    this.y += 3.0;
  }

  public finalizeFootersAndToc(tocSlotPositions: Array<{ y: number }>) {
    const totalPages = this.doc.getNumberOfPages();

    // Patch Table of Contents page numbers on Page 1
    if (tocSlotPositions.length > 0) {
      this.doc.setPage(1);
      this.doc.setFont('times', 'bold');
      this.doc.setFontSize(9.5);
      this.doc.setTextColor(15, 23, 42);
      this.tocEntries.forEach((entry, idx) => {
        const slot = tocSlotPositions[idx];
        if (!slot) return;
        this.doc.text(`${entry.page}`, this.right - 3, slot.y, { align: 'right' });
      });
    }

    // Add page numbering footer on every page
    for (let p = 1; p <= totalPages; p++) {
      this.doc.setPage(p);
      this.doc.setFont('times', 'normal');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(100, 116, 139);
      this.doc.text(
        sanitizePdfText(`Generated by SafeBend Computational Simulation Engine | ${this.runLabel}`),
        this.left,
        282
      );
      this.doc.text(`Page ${p} of ${totalPages}`, this.right, 282, { align: 'right' });
    }
  }
}

function buildSiteParameterRows(
  params: SimulationParameters,
  pcuFactors: Record<string, number>
): Array<{ cells: string[]; isSummary?: boolean }> {
  const pcuSummary = Object.entries(pcuFactors)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
  return [
    {
      cells: ['Corridor length modelled', `${(params.corridor_m / 1000).toFixed(2)} km (${params.corridor_m} m)`, 'Model input'],
    },
    {
      cells: ['Number of hairpin / blind bends', `${params.n_bends} bends (spacing ~${params.bend_spacing_m} m)`, 'Corridor geometry input'],
    },
    {
      cells: ['Sight-limited zone at each bend', `+/-${params.bend_zone_m} m of bend apex`, 'Safety risk zone threshold'],
    },
    {
      cells: ['Corridor capacity (both directions)', `${params.capacity_pcu.toLocaleString()} PCU/h`, 'Terrain-adjusted capacity'],
    },
    {
      cells: [
        'Speed-flow model relation',
        `v = ${params.v_free} - ${params.v_slope}q (bounded ${params.v_min}-${params.v_max} km/h)`,
        'Flow-density speed model',
      ],
    },
    {
      cells: ['Adopted PCU equivalency factors', pcuSummary, 'Traffic stream equivalency'],
    },
    {
      cells: [
        'Incident Monte Carlo settings',
        `${params.incident_runs} runs; ${Math.round(params.blocked_dir_share * 100)}:${Math.round((1 - params.blocked_dir_share) * 100)} split; ${params.blockage_min_min}-${params.blockage_max_min} min outage`,
        'Part B stochastic simulation',
      ],
    },
    {
      cells: [
        'Queue & SafeBend detection latency',
        `Spacing ${params.veh_space_m} m/veh; headway ${params.headway_s} s; detect ${params.detect_s} +/- ${params.detect_sd_s} s`,
        'Signal & response dynamics',
      ],
    },
    {
      cells: [
        'Signal control timing parameters',
        `Fixed green ${params.fixed_green_s} s; Adaptive ${params.adaptive_min_green_s}-${params.adaptive_max_green_s} s; All-red ${params.all_red_s} s`,
        'Part C intersection control',
      ],
    },
  ];
}

/**
 * Generates and downloads a structured engineering PDF report containing
 * simulation parameters, tables, charts, insights, and conclusions directly
 * from the active simulation output.
 */
export function buildSimulationPdfDocument(options: GenerateSimulationPdfOptions): jsPDF {
  const { output, previousOutput, trafficData, pcuFactors = DEFAULT_PCU } = options;
  const builder = new SafeBendPdfBuilder(`Run ${output.id} | ${output.timestamp}`);
  const { doc } = builder;

  // Derived aggregate metrics across entered hours
  const totalDailyVehicles = output.partA.reduce((s, r) => s + r.totalVeh, 0);
  const classTotals: Record<string, number> = {};
  VEHICLE_CLASSES.forEach((c) => {
    classTotals[c] = trafficData.reduce((s, row) => s + (Number(row.counts[c]) || 0), 0);
  });
  const totalEntered = VEHICLE_CLASSES.reduce((s, c) => s + classTotals[c], 0) || totalDailyVehicles;
  const twoWSharePct = totalEntered > 0 ? Math.round((classTotals['2W'] / totalEntered) * 100) : 0;
  const carSharePct = totalEntered > 0 ? Math.round((classTotals['Car'] / totalEntered) * 100) : 0;
  const heavySharePct =
    totalEntered > 0 ? Math.round(((classTotals['Bus/LCV'] + classTotals['Truck']) / totalEntered) * 100) : 0;

  const peakRow =
    output.partA.reduce(
      (best, cur) => (cur.totalVeh > best.totalVeh ? cur : best),
      output.partA[0]
    ) ?? output.partA[0];
  const avgAdaptiveReduction = Math.round(
    output.partC.scenarios.reduce((s, x) => s + x.reductionPct, 0) /
      Math.max(1, output.partC.scenarios.length)
  );
  const losCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
  output.partA.forEach((r) => {
    losCounts[r.los] = (losCounts[r.los] || 0) + 1;
  });
  const losSummaryStr = Object.entries(losCounts)
    .filter(([, count]) => count > 0)
    .map(([grade, count]) => `LOS ${grade} for ${count} h`)
    .join(', ');

  // =========================================================================
  // PAGE 1: TITLE HEADER, KEY METRICS, BASIS/SCOPE & TABLE OF CONTENTS
  // =========================================================================
  let y = 26;
  doc.setFont('times', 'bold');
  doc.setFontSize(16.5);
  doc.setTextColor(15, 23, 42);
  doc.text('SAFEBEND: SMART HILL-ROAD ACCIDENT PREVENTION', 105, y, { align: 'center' });
  y += 6.5;
  doc.text('AND TRAFFIC MANAGEMENT SYSTEM', 105, y, { align: 'center' });
  y += 6.5;

  doc.setFont('times', 'italic');
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text('Computational Simulation Evaluation & Performance Analysis Report', 105, y, { align: 'center' });
  y += 4;

  doc.setDrawColor(30, 64, 175);
  doc.setLineWidth(0.6);
  doc.line(19, y, 191, y);
  y += 6;

  // Run Metadata Strip
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.25);
  doc.rect(19, y, 172, 16, 'FD');

  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Simulation Run ID:', 23, y + 5.5);
  doc.text('Generated Time:', 23, y + 11.5);
  doc.text('Corridor Profile:', 99, y + 5.5);
  doc.text('Peak Hour:', 99, y + 11.5);

  doc.setFont('times', 'normal');
  doc.text(sanitizePdfText(output.id), 54, y + 5.5);
  doc.text(sanitizePdfText(output.timestamp), 50, y + 11.5);
  doc.text(
    sanitizePdfText(`${(output.params.corridor_m / 1000).toFixed(1)} km | ${output.params.n_bends} Bends | ${output.partA.length} Hrs`),
    127,
    y + 5.5
  );
  doc.text(
    sanitizePdfText(`${output.peakHour.hour} (${output.peakHour.totalVeh} veh/h, LOS ${peakRow?.los ?? '-'})`),
    118,
    y + 11.5
  );
  y += 22;

  // Executive KPI Summary Cards (4 boxes)
  const kpiCards = [
    {
      label: 'IN-CORRIDOR QUEUE CUT',
      value: `${output.partB.maxQueueM.reductionPct}%`,
      sub: `${output.partB.maxQueueM.existing}m -> ${output.partB.maxQueueM.safeBend}m`,
      accent: [22, 101, 52] as [number, number, number],
    },
    {
      label: 'BLIND-BEND HAZARD CUT',
      value: `${output.partB.hiddenEvents.reductionPct}%`,
      sub: `${output.partB.hiddenEvents.existing} -> ${output.partB.hiddenEvents.safeBend} events`,
      accent: [30, 64, 175] as [number, number, number],
    },
    {
      label: 'ADAPTIVE DELAY CUT',
      value: `${avgAdaptiveReduction}%`,
      sub: `Avg across ${output.partC.scenarios.length} scenarios`,
      accent: [109, 40, 217] as [number, number, number],
    },
    {
      label: 'SENSOR EVENT ACCURACY',
      value: `${Math.round(output.partD.overallAccuracy * 1000) / 10}%`,
      sub: `Macro F1: ${output.partD.macroF1} (${output.partD.totalWindows} win)`,
      accent: [180, 83, 9] as [number, number, number],
    },
  ];
  const cardW = (172 - 9) / 4;
  kpiCards.forEach((card, idx) => {
    const cx = 19 + idx * (cardW + 3);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.rect(cx, y, cardW, 21, 'FD');

    doc.setFillColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.rect(cx, y, cardW, 1.3, 'F');

    doc.setFont('times', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(71, 85, 105);
    doc.text(card.label, cx + cardW / 2, y + 5.5, { align: 'center' });

    doc.setFontSize(13);
    doc.setTextColor(card.accent[0], card.accent[1], card.accent[2]);
    doc.text(sanitizePdfText(card.value), cx + cardW / 2, y + 12.8, { align: 'center' });

    doc.setFont('times', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(sanitizePdfText(card.sub), cx + cardW / 2, y + 18, { align: 'center' });
  });
  y += 28;

  // Simulation Basis and Scope
  builder.setY(y);
  doc.setFont('times', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text('SIMULATION BASIS AND SCOPE', 19, builder.getY());
  builder.setY(builder.getY() + 5.5);

  builder.addParagraph(
    `This report presents the computational simulation results generated by the SafeBend hill-road traffic management platform using the configured hourly vehicle demand (${output.partA.length} operating intervals totalling ${totalDailyVehicles.toLocaleString()} vehicles), corridor geometry (${output.params.n_bends} bends across ${(output.params.corridor_m / 1000).toFixed(2)} km), and control timings. The evaluation models traffic flow performance, incident queue propagation across blind bends, fixed-time versus adaptive signal control, and multi-sensor hazard detection.`
  );
  builder.addParagraph(
    'Tables 1 through 3 summarize configured site parameters and macroscopic traffic flow derived from the entered volume profile. Tables 4 through 8 and Figures 1 through 6 present the resulting Monte Carlo incident dynamics, adaptive intersection delay reductions, and multi-sensor machine learning diagnostics comparing the existing unsignalled or fixed-time corridor against the proposed SafeBend system.',
    { italic: true, fontSize: 9.3, color: [51, 65, 85], spacingAfter: 5 }
  );

  // Dynamic Table of Contents block on Page 1
  doc.setFont('times', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(15, 23, 42);
  doc.text('REPORT CONTENTS', 19, builder.getY());
  builder.setY(builder.getY() + 4.5);

  const plannedSections = [
    '1. Corridor Site and Model Parameters',
    '2. Classified Traffic Volume Analysis',
    '3. Traffic Density, Speed and Level of Service (LOS) Assessment',
    '4. Queue Length and Vehicle Delay Measurements (Incident Simulation)',
    '5. Adaptive vs. Fixed-Time Traffic Signal Control Analysis',
    '6. Identification of Corridor Congestion & Safety Risks',
    '7. Multi-Sensor Event Detection, Anomaly Flagging & Classification',
    '8. Key Findings, Operational Architecture & Conclusion',
  ];

  // Header strip for TOC box
  const tocTopY = builder.getY();
  const tocRowH = 7.2;
  doc.setFillColor(217, 226, 243);
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.22);
  doc.rect(19, tocTopY, 172, 7.2, 'FD');
  doc.setFont('times', 'bold');
  doc.setFontSize(9);
  doc.text('Section', 22, tocTopY + 4.9);
  doc.text('Page', 188, tocTopY + 4.9, { align: 'right' });

  const tocSlotPositions: Array<{ y: number }> = [];
  let rowY = tocTopY + 7.2;
  plannedSections.forEach((sec, idx) => {
    doc.setFillColor(idx % 2 === 1 ? 248 : 255, idx % 2 === 1 ? 250 : 255, idx % 2 === 1 ? 252 : 255);
    doc.rect(19, rowY, 172, tocRowH, 'FD');
    doc.setFont('times', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(sec), 22, rowY + 4.8);
    tocSlotPositions.push({ y: rowY + 4.8 });
    rowY += tocRowH;
  });

  // =========================================================================
  // PRE-RENDER ALL CANVAS FIGURES (shared with ZIP / PNG exporters)
  // =========================================================================
  const renderedAssets = renderAllSimulationFigures(output, trafficData);
  const figByKey = Object.fromEntries(renderedAssets.map((a) => [a.key, a.dataUrl])) as Partial<
    Record<SimulationFigureKey, string>
  >;
  const fig1DataUrl = figByKey.figure1_volume ?? null;
  const fig2DataUrl = figByKey.figure2_speed_los ?? null;
  const fig3DataUrl = figByKey.figure3_incident ?? null;
  const fig4DataUrl = figByKey.figure4_queue_timeline ?? null;
  const fig5DataUrl = figByKey.figure5_signal_delay ?? null;
  const fig6DataUrl = figByKey.figure6_sensor_ml ?? null;

  // =========================================================================
  // SECTION 1: CORRIDOR SITE AND MODEL PARAMETERS
  // =========================================================================
  builder.addNewPage();
  builder.addSectionHeading('1', 'Corridor Site and Model Parameters');
  builder.addParagraph(
    `The simulated hill-road stretch spans ${(output.params.corridor_m / 1000).toFixed(2)} km across ${output.params.n_bends} consecutive blind bends spaced approximately ${output.params.bend_spacing_m} m apart. It represents a narrow, two-lane undivided carriageway where horizontal curvature and hill terrain restrict sight distance to +/-${output.params.bend_zone_m} m around each bend apex.`
  );
  builder.addParagraph(
    'In baseline (unsignalled) operation, motorists rely on passive convex mirrors and static warning boards without active stoppage alerting. The SafeBend architecture augments each bend with automated event sensing and road-end signal coordination using the exact site and calibration inputs detailed in Table 1.'
  );

  builder.drawTable(
    [
      { header: 'Simulation Parameter', width: 54 },
      { header: 'Configured Value', width: 66 },
      { header: 'Engineering Basis', width: 52 },
    ],
    buildSiteParameterRows(output.params, pcuFactors),
    'Table 1. Corridor geometry, traffic capacity, incident, and control parameters configured for the simulation.',
    { fontSize: 8.5 }
  );

  // =========================================================================
  // SECTION 2: CLASSIFIED TRAFFIC VOLUME ANALYSIS
  // =========================================================================
  builder.addSectionHeading('2', 'Classified Traffic Volume Analysis');
  builder.addParagraph(
    `The entered bidirectional hourly demand spans ${trafficData.length} operating intervals with a cumulative total of ${totalDailyVehicles.toLocaleString()} vehicles. Within the modelled stream, two-wheelers represent ${twoWSharePct}%, passenger cars account for ${carSharePct}%, and heavy vehicles (buses/LCVs and trucks) comprise ${heavySharePct}%.`
  );

  const volRows: Array<{ cells: string[]; isSummary?: boolean }> = trafficData.map((row) => {
    const counts = VEHICLE_CLASSES.map((c) => Number(row.counts[c]) || 0);
    const total = counts.reduce((s, n) => s + n, 0);
    return {
      cells: [row.hour, ...counts.map((n) => n.toLocaleString()), total.toLocaleString()],
    };
  });
  volRows.push({
    cells: [
      'Total',
      ...VEHICLE_CLASSES.map((c) => classTotals[c].toLocaleString()),
      totalEntered.toLocaleString(),
    ],
    isSummary: true,
  });
  volRows.push({
    cells: [
      'Share (%)',
      ...VEHICLE_CLASSES.map((c) => `${totalEntered > 0 ? Math.round((classTotals[c] / totalEntered) * 100) : 0}%`),
      '100%',
    ],
    isSummary: true,
  });

  builder.drawTable(
    [
      { header: 'Hour', width: 32 },
      { header: '2W', width: 20, align: 'right' },
      { header: 'Car', width: 20, align: 'right' },
      { header: 'Auto', width: 20, align: 'right' },
      { header: 'Bus/LCV', width: 20, align: 'right' },
      { header: 'Truck', width: 20, align: 'right' },
      { header: 'Other', width: 18, align: 'right' },
      { header: 'Total', width: 22, align: 'right' },
    ],
    volRows,
    'Table 2. Classified hourly traffic volume across both directions.',
    { fontSize: 8.4 }
  );

  builder.addFigure(
    fig1DataUrl,
    73,
    'Figure 1. Modelled classified hourly traffic volume composition by vehicle category.'
  );

  builder.addParagraph(
    `Peak-hour demand occurs during ${output.peakHour.hour} at ${output.peakHour.totalVeh.toLocaleString()} veh/h (${peakRow?.pcu ?? '-'} PCU/h). Because two-wheelers form ${twoWSharePct}% of total traffic while heavy commercial vehicles contribute ${heavySharePct}%, speed differential and overtaking friction around blind curves amplify rear-end collision risk whenever a stationary queue extends into an unmonitored bend.`
  );

  // =========================================================================
  // SECTION 3: TRAFFIC DENSITY, SPEED & LEVEL OF SERVICE (LOS)
  // =========================================================================
  builder.addSectionHeading('3', 'Traffic Density, Speed and Level of Service (LOS) Assessment');
  builder.addParagraph(
    `Observed vehicle counts were converted into Passenger Car Units (PCU) using factors (2W: ${pcuFactors['2W'] ?? 0.5}, Car: ${pcuFactors['Car'] ?? 1.0}, Auto: ${pcuFactors['Auto'] ?? 1.0}, Bus/LCV: ${pcuFactors['Bus/LCV'] ?? 3.0}, Truck: ${pcuFactors['Truck'] ?? 3.0}, Other: ${pcuFactors['Other'] ?? 1.0}). Corridor speed follows the calibrated linear relation v = ${output.params.v_free} - ${output.params.v_slope}q (bounded between ${output.params.v_min} and ${output.params.v_max} km/h), and density is computed as k = q / v (PCU/km).`
  );
  builder.addParagraph(
    `Level of Service (LOS) is classified from volume-to-capacity ratio (v/c) against the corridor capacity of ${output.params.capacity_pcu.toLocaleString()} PCU/h using the operational bands: A (<= 0.20), B (<= 0.40), C (<= 0.60), D (<= 0.80), E (<= 1.00), and F (> 1.00). Across the evaluated period, the corridor operates at ${losSummaryStr}.`
  );

  const losTableRows = output.partA.map((r) => ({
    cells: [
      r.hour,
      `${r.totalVeh}`,
      `${r.pcu}`,
      `${r.speedKmh.toFixed(1)}`,
      `${r.densityPcuKm.toFixed(1)}`,
      `${r.vcRatio.toFixed(2)}`,
      r.los,
    ],
  }));

  builder.drawTable(
    [
      { header: 'Hour', width: 32 },
      { header: 'Veh/h', width: 22, align: 'right' },
      { header: 'PCU/h', width: 22, align: 'right' },
      { header: 'Speed (km/h)', width: 26, align: 'right' },
      { header: 'Density (PCU/km)', width: 30, align: 'right' },
      { header: 'v/c', width: 20, align: 'right' },
      { header: 'LOS', width: 20, align: 'center' },
    ],
    losTableRows,
    'Table 3. Hourly traffic flow, PCU equivalent, operating speed, density, v/c ratio, and Level of Service (LOS).',
    { fontSize: 8.5 }
  );

  builder.addFigure(
    fig2DataUrl,
    63,
    'Figure 2. Hourly operating speed profile (left) and volume-to-capacity ratio against LOS thresholds (right).'
  );

  const maxDensityRow =
    output.partA.reduce((best, r) => (r.densityPcuKm > best.densityPcuKm ? r : best), output.partA[0]) ??
    output.partA[0];
  builder.addParagraph(
    `Peak corridor density reaches ${maxDensityRow?.densityPcuKm.toFixed(1) ?? '-'} PCU/km during ${maxDensityRow?.hour ?? '-'} at a v/c ratio of ${maxDensityRow?.vcRatio.toFixed(2) ?? '-'} (LOS ${maxDensityRow?.los ?? '-'}). Although aggregate hourly density remains moderate under free-flowing conditions, limited sight distance around tight bends means macroscopic v/c alone does not reflect localized breakdown caused by a single stalled or crashed vehicle.`
  );

  // =========================================================================
  // SECTION 4: QUEUE LENGTH & VEHICLE DELAY MEASUREMENTS (INCIDENT MONTE CARLO)
  // =========================================================================
  builder.addSectionHeading('4', 'Queue Length and Vehicle Delay Measurements (Incident Simulation)');
  const splitBlocked = Math.round(output.params.blocked_dir_share * 100);
  const splitOpp = 100 - splitBlocked;
  builder.addParagraph(
    `To quantify incident risk, ${output.partB.runs} Monte Carlo simulation runs placed a single-lane blockage (duration ${output.params.blockage_min_min}-${output.params.blockage_max_min} minutes) at a randomly selected interior bend under the peak-hour flow of ${output.partB.volumeUsedVph} veh/h (${splitBlocked}:${splitOpp} directional split). Identical arrival profiles were evaluated for the Existing corridor and for SafeBend automated portal control (detection and actuation latency ${output.params.detect_s} +/- ${output.params.detect_sd_s} s, plus ${output.params.confirm_s} s clearance verification).`
  );

  const blockedDelayDiff = output.partB.delayBlockedS.safeBend - output.partB.delayBlockedS.existing;
  const oppDelayDiff = output.partB.delayOppositeS.safeBend - output.partB.delayOppositeS.existing;

  builder.drawTable(
    [
      { header: `Incident Measure (Mean of ${output.partB.runs} Runs)`, width: 72 },
      { header: 'Existing System', width: 32, align: 'right' },
      { header: 'SafeBend System', width: 32, align: 'right' },
      { header: 'Impact / Delta', width: 36, align: 'right' },
    ],
    [
      {
        cells: [
          'Maximum queue length inside corridor (m)',
          `${output.partB.maxQueueM.existing} m`,
          `${output.partB.maxQueueM.safeBend} m`,
          `${output.partB.maxQueueM.reductionPct}% lower`,
        ],
      },
      {
        cells: [
          'Hidden-obstacle approach events per incident',
          `${output.partB.hiddenEvents.existing}`,
          `${output.partB.hiddenEvents.safeBend}`,
          `${output.partB.hiddenEvents.reductionPct}% lower`,
        ],
      },
      {
        cells: [
          'Average delay, blocked direction (s/veh)',
          `${output.partB.delayBlockedS.existing} s`,
          `${output.partB.delayBlockedS.safeBend} s`,
          `${blockedDelayDiff >= 0 ? '+' : ''}${blockedDelayDiff} s (${blockedDelayDiff >= 0 ? 'safe hold' : 'lower'})`,
        ],
      },
      {
        cells: [
          'Average delay, opposite direction (s/veh)',
          `${output.partB.delayOppositeS.existing} s`,
          `${output.partB.delayOppositeS.safeBend} s`,
          `${oppDelayDiff >= 0 ? '+' : ''}${oppDelayDiff} s (rescue hold)`,
        ],
      },
    ],
    'Table 4. Simulated incident performance comparison. A "hidden-obstacle approach event" denotes an incoming vehicle meeting a queue tail located inside a sight-restricted bend zone.',
    { fontSize: 8.6 }
  );

  if (previousOutput) {
    builder.drawTable(
      [
        { header: 'Baseline vs. Present Simulation Delta', width: 72 },
        { header: `Baseline (${previousOutput.id})`, width: 34, align: 'right' },
        { header: `Present (${output.id})`, width: 34, align: 'right' },
        { header: 'Change', width: 32, align: 'right' },
      ],
      [
        {
          cells: [
            'Peak corridor hour volume (veh/h)',
            `${previousOutput.peakHour.totalVeh}`,
            `${output.peakHour.totalVeh}`,
            `${output.peakHour.totalVeh - previousOutput.peakHour.totalVeh >= 0 ? '+' : ''}${output.peakHour.totalVeh - previousOutput.peakHour.totalVeh}`,
          ],
        },
        {
          cells: [
            'SafeBend max in-corridor queue (m)',
            `${previousOutput.partB.maxQueueM.safeBend} m`,
            `${output.partB.maxQueueM.safeBend} m`,
            `${output.partB.maxQueueM.safeBend - previousOutput.partB.maxQueueM.safeBend >= 0 ? '+' : ''}${output.partB.maxQueueM.safeBend - previousOutput.partB.maxQueueM.safeBend} m`,
          ],
        },
        {
          cells: [
            'Hidden-obstacle events (SafeBend)',
            `${previousOutput.partB.hiddenEvents.safeBend}`,
            `${output.partB.hiddenEvents.safeBend}`,
            `${(output.partB.hiddenEvents.safeBend - previousOutput.partB.hiddenEvents.safeBend).toFixed(1)}`,
          ],
        },
        {
          cells: [
            'Classifier overall accuracy',
            `${Math.round(previousOutput.partD.overallAccuracy * 1000) / 10}%`,
            `${Math.round(output.partD.overallAccuracy * 1000) / 10}%`,
            `${((output.partD.overallAccuracy - previousOutput.partD.overallAccuracy) * 100).toFixed(1)} pp`,
          ],
        },
      ],
      'Table 4B. Re-simulation delta comparing the current run against the preceding baseline run.',
      { fontSize: 8.5 }
    );
  }

  builder.addFigure(
    fig3DataUrl,
    62,
    'Figure 3. Simulated Monte Carlo incident comparison: hidden-obstacle approach events, maximum in-corridor queue length, and directional mean delay.'
  );

  builder.addFigure(
    fig4DataUrl,
    55,
    'Figure 4. Incident queue propagation and clearance profile across the 60-minute simulation horizon.'
  );

  builder.addParagraph(
    `Across ${output.partB.runs} stochastic incident trials, SafeBend reduces hidden-obstacle approach events by ${output.partB.hiddenEvents.reductionPct}% (${output.partB.hiddenEvents.existing} down to ${output.partB.hiddenEvents.safeBend} events per incident) and cuts maximum queue length inside the bends by ${output.partB.maxQueueM.reductionPct}% (${output.partB.maxQueueM.existing} m down to ${output.partB.maxQueueM.safeBend} m). This safety improvement exchanges unmanaged inside-corridor queuing for controlled waiting at the open road portals, resulting in ${output.partB.delayBlockedS.safeBend} s/veh blocked-direction delay and ${output.partB.delayOppositeS.safeBend} s/veh opposite-direction rescue clearance hold.`
  );

  // =========================================================================
  // SECTION 5: ADAPTIVE VS. FIXED-TIME TRAFFIC SIGNAL CONTROL
  // =========================================================================
  builder.addSectionHeading('5', 'Adaptive vs. Fixed-Time Traffic Signal Control Analysis');
  builder.addParagraph(
    `For alternating single-lane hill sections during normal operation, the simulation compares a conventional fixed-time baseline (${output.params.fixed_green_s} s green per direction with ${output.params.all_red_s} s all-red clearance) against SafeBend Adaptive Control. The adaptive algorithm dynamically sets phase duration as green = ${output.params.headway_s} s x queue + 5 s, constrained within [${output.params.adaptive_min_green_s} s, ${output.params.adaptive_max_green_s} s] using entry queue telemetry.`
  );

  const scenarioRows = output.partC.scenarios.map((sc) => ({
    cells: [
      sc.scenario,
      `${sc.rateA} / ${sc.rateB} veh/min`,
      `${sc.fixedDelayS.toFixed(1)} s`,
      `${sc.adaptiveDelayS.toFixed(1)} s`,
      `${sc.reductionPct}%`,
    ],
  }));

  builder.drawTable(
    [
      { header: 'Demand Scenario', width: 52 },
      { header: 'Arrival Rate (Dir A / Dir B)', width: 38, align: 'center' },
      { header: 'Fixed-Time Delay', width: 28, align: 'right' },
      { header: 'Adaptive Delay', width: 28, align: 'right' },
      { header: 'Delay Reduction', width: 26, align: 'right' },
    ],
    scenarioRows,
    'Table 5. Simulated mean intersection delay per vehicle under fixed-time versus adaptive control.',
    { fontSize: 8.6 }
  );

  const sweepRows = output.partC.sweep.map((sw) => {
    const red = sw.fixedDelayS > 0 ? Math.round(((sw.fixedDelayS - sw.adaptiveDelayS) / sw.fixedDelayS) * 100) : 0;
    return {
      cells: [
        `${sw.ratePerDirection} veh/min`,
        `${sw.fixedDelayS.toFixed(1)} s/veh`,
        `${sw.adaptiveDelayS.toFixed(1)} s/veh`,
        `${red}%`,
      ],
    };
  });

  builder.drawTable(
    [
      { header: 'Equal Arrival Rate per Direction', width: 56 },
      { header: 'Fixed-Time Delay', width: 42, align: 'right' },
      { header: 'Adaptive Delay', width: 42, align: 'right' },
      { header: 'Reduction (%)', width: 32, align: 'right' },
    ],
    sweepRows,
    'Table 6. Delay sensitivity sweep across balanced arrival demands from 1 to 7 veh/min per direction.',
    { fontSize: 8.5 }
  );

  builder.addFigure(
    fig5DataUrl,
    63,
    'Figure 5. Fixed-time versus adaptive signal delay across demand scenarios (left) and arrival rate sensitivity sweep (right).'
  );

  const lowSweep = output.partC.sweep[0];
  const highSweep = output.partC.sweep[output.partC.sweep.length - 1];
  builder.addParagraph(
    `Adaptive green-time allocation cuts mean intersection delay by an average of ${avgAdaptiveReduction}% across the evaluated scenarios because phases terminate promptly when opposing queues clear rather than dwelling on empty approaches. Along the demand sweep, gains are largest at light-to-moderate flows (${lowSweep ? `${lowSweep.fixedDelayS.toFixed(1)}s -> ${lowSweep.adaptiveDelayS.toFixed(1)}s at ${lowSweep.ratePerDirection} veh/min` : 'low demand'}) and converge smoothly as saturation approaches (${highSweep ? `${highSweep.fixedDelayS.toFixed(1)}s -> ${highSweep.adaptiveDelayS.toFixed(1)}s at ${highSweep.ratePerDirection} veh/min` : 'high demand'}).`
  );

  // =========================================================================
  // SECTION 6: CONGESTION ISSUES & SAFE-SYSTEM CORRIDOR BOTTLENECKS
  // =========================================================================
  builder.addSectionHeading('6', 'Identification of Corridor Congestion and Safety Risks');
  builder.addParagraph(
    'Synthesizing the macroscopic traffic profile, stochastic queue behavior, and signal timing tests reveals the primary operational bottlenecks along unsignalled multi-bend hill corridors:'
  );
  builder.addBullets([
    `Sight-Restricted Queue Intrusion: Without automated bend-level detection, incident queues extend up to ${output.partB.maxQueueM.existing} m along the corridor, exposing approximately ${output.partB.hiddenEvents.existing} approaching vehicles per incident to hidden queue tails within +/-${output.params.bend_zone_m} m bend apex zones.`,
    `Environmental Mirror Degradation: Passive convex mirrors lose contrast rapidly under hill rain, fog, and night glare—failing precisely when stopping sight distance is most compromised.`,
    `Vulnerable Mixed-Traffic Composition: With two-wheelers comprising ${twoWSharePct}% and heavy commercial units ${heavySharePct}% of total corridor flow (${output.peakHour.totalVeh} veh/h peak), sudden braking around blind turns elevates severe rear-end impact risk.`,
    `Static Signal Waste in Normal Operation: Operating alternating single-lane segments on an unadapted ${output.params.fixed_green_s} s fixed cycle inflicts unnecessary waiting even at low arrivals compared with queue-responsive timing.`,
    'Lack of Real-Time Forecasting Telemetry: Conventional corridors lack bend-level vehicle counting, stoppage alerts, and ground-vibration logging needed for preventive speed moderation.',
  ]);

  // =========================================================================
  // SECTION 7: MULTI-SENSOR EVENT DETECTION & ANOMALY CLASSIFICATION
  // =========================================================================
  builder.addSectionHeading('7', 'Multi-Sensor Event Detection, Anomaly Flagging and Classification');
  builder.addParagraph(
    `Bend nodes fuse five telemetry channels—IR vehicle count per minute, IR blockage duration (s), triaxial accelerometer peak (g), gyroscope peak (deg/s), and ground vibration RMS—evaluated over ${output.partD.totalWindows.toLocaleString()} classification windows across four states (Normal, Stoppage, Impact, and Ground Vibration). These predicted states drive automated transitions across corridor operating modes.`
  );

  const mlRows: Array<{ cells: string[]; isSummary?: boolean }> = output.partD.classMetrics.map((m) => ({
    cells: [
      m.className,
      m.precision.toFixed(2),
      m.recall.toFixed(2),
      m.f1.toFixed(2),
      `${m.support}`,
    ],
  }));
  mlRows.push({
    cells: [
      'Overall Accuracy / Macro F1',
      `${(output.partD.overallAccuracy * 100).toFixed(1)}%`,
      '-',
      output.partD.macroF1.toFixed(2),
      `${output.partD.totalWindows}`,
    ],
    isSummary: true,
  });

  builder.drawTable(
    [
      { header: 'Event Class', width: 52 },
      { header: 'Precision', width: 28, align: 'right' },
      { header: 'Recall', width: 28, align: 'right' },
      { header: 'F1 Score', width: 32, align: 'right' },
      { header: 'Test Windows', width: 32, align: 'right' },
    ],
    mlRows,
    'Table 7. Random Forest multi-sensor event classification metrics on evaluation windows.',
    { fontSize: 8.6 }
  );

  const featRows: Array<{ cells: string[]; isSummary?: boolean }> = [
    ...output.partD.featureImportance
      .slice()
      .sort((a, b) => a.rank - b.rank)
      .map((f) => ({
        cells: [`#${f.rank}`, f.feature, f.importance.toFixed(3), `${Math.round(f.importance * 100)}%`],
      })),
    {
      cells: [
        'IF',
        'Isolation Forest Unsupervised Anomaly Detection Rate / False Alarm Rate',
        `${output.partD.anomalyDetector.abnormalDetectedPct}% det.`,
        `${output.partD.anomalyDetector.falseAlarmPct}% FA`,
      ],
      isSummary: true,
    },
  ];

  builder.drawTable(
    [
      { header: 'Rank', width: 18, align: 'center' },
      { header: 'Sensor Telemetry Feature / Detector', width: 88 },
      { header: 'Importance / Metric', width: 34, align: 'right' },
      { header: 'Share / FA Rate', width: 32, align: 'right' },
    ],
    featRows,
    'Table 8. Sensor feature importance ranking and unsupervised Isolation Forest anomaly performance.',
    { fontSize: 8.5 }
  );

  builder.addFigure(
    fig6DataUrl,
    69,
    'Figure 6. Sensor event confusion matrix heatmap (left) and Random Forest Gini feature importance ranking (right).'
  );

  const topFeat = output.partD.featureImportance.slice().sort((a, b) => a.rank - b.rank)[0];
  builder.addParagraph(
    `The Random Forest classifier achieves an overall accuracy of ${(output.partD.overallAccuracy * 100).toFixed(1)}% (macro F1 = ${output.partD.macroF1.toFixed(2)}), while the Isolation Forest detector flags ${output.partD.anomalyDetector.abnormalDetectedPct}% of abnormal hazard windows at only a ${output.partD.anomalyDetector.falseAlarmPct}% false-alarm rate on normal traffic. ${topFeat ? `${topFeat.feature} contributes the highest discriminative importance (${topFeat.importance.toFixed(3)})` : 'Vibration and IR blockage duration lead discrimination'}, confirming that combining optical IR interruption with inertial vibration cues is essential for reliable differentiation between transient braking, stationary stoppage, impacts, and landslide tremor.`
  );

  // =========================================================================
  // SECTION 8: OPERATING ARCHITECTURE, KEY FINDINGS & CONCLUSION
  // =========================================================================
  builder.addSectionHeading('8', 'Operating Rules, Key Findings and Conclusion');
  builder.addParagraph(
    'To translate simulation gains into consistent field execution, SafeBend maps classified corridor states to four deterministic signal and portal operating regimes summarized in Table 9.'
  );

  builder.drawTable(
    [
      { header: 'Operating Mode', width: 34 },
      { header: 'Detection Trigger Rule', width: 68 },
      { header: 'Road-End & Bend Control Action', width: 70 },
    ],
    [
      {
        cells: [
          'Normal Mode',
          'Traffic flow and spacing within nominal capacity bounds; no blockage anomaly',
          'Standard coordinated phase sequence aligned with incoming portal arrivals',
        ],
      },
      {
        cells: [
          'Adaptive Mode',
          'Directional demand imbalance or queue exceeds threshold under varying flow',
          `Queue-responsive green timing (${output.params.adaptive_min_green_s}-${output.params.adaptive_max_green_s} s) prioritized for heavier approach`,
        ],
      },
      {
        cells: [
          'Warning Advisory',
          'IR blockage duration exceeds stopped-vehicle warning threshold or moderate vibration',
          'Portal caution amber beacon + dashboard alert to warn approaching drivers',
        ],
      },
      {
        cells: [
          'Emergency Hold',
          'Confirmed impact (accelerometer + gyro), prolonged stoppage, or severe landslide tremor',
          `All-red portal lockout within ~${output.params.detect_s} s; opposite rescue hold until ${output.params.confirm_s} s clear confirm`,
        ],
      },
    ],
    'Table 9. SafeBend corridor operating modes, automated triggers, and traffic control responses.',
    { fontSize: 8.5 }
  );

  builder.addSubHeading('8.1 Key Simulation Findings');
  builder.addBullets(output.findings);

  builder.addSubHeading('8.2 Engineering Conclusion & Recommendations');
  builder.addParagraph(
    `Based on the executed simulation run (${output.id}), transitioning from passive mirrors and static fixed timing to the SafeBend integrated sensing-and-control framework delivers simultaneous improvements in both blind-bend safety and corridor efficiency. Specifically, confining incident queues to the open entry portals reduces internal corridor queue buildup by ${output.partB.maxQueueM.reductionPct}% and cuts hidden-obstacle approach hazards by ${output.partB.hiddenEvents.reductionPct}%, while adaptive phase allocation lowers normal-operation waiting delay by an average of ${avgAdaptiveReduction}% across tested arrival demands.`
  );
  builder.addParagraph(
    'Operational deployment recommendations include: (1) deploying redundant solar-backed bend nodes with IR + IMU/vibration fusion at interior apexes (B2-B7) where sight distance is shortest, (2) calibrating stop-duration warning thresholds against local heavy-vehicle climb speeds prior to field commissioning, and (3) logging live portal hold cycles alongside short-term demand forecasts for continuous timing refinement.'
  );

  // Finalize TOC page numbers on Page 1 & Footers across all pages
  builder.finalizeFootersAndToc(tocSlotPositions);
  return doc;
}

/**
 * Renders all six high-DPI publication figures for the active simulation run.
 */
export function renderAllSimulationFigures(
  output: FullSimulationOutput,
  trafficData: TrafficRow[]
): SimulationFigureAsset[] {
  const specs: Array<{
    key: SimulationFigureKey;
    figureNumber: number;
    filename: string;
    title: string;
    caption: string;
    render: () => string | null;
  }> = [
    {
      key: 'figure1_volume',
      figureNumber: 1,
      filename: 'Figure_1_Classified_Hourly_Volume.png',
      title: 'Classified Hourly Traffic Volume Composition',
      caption: 'Figure 1. Modelled classified hourly traffic volume composition by vehicle category.',
      render: () => renderClassifiedVolumeChart(trafficData),
    },
    {
      key: 'figure2_speed_los',
      figureNumber: 2,
      filename: 'Figure_2_Speed_Flow_and_LOS.png',
      title: 'Corridor Operating Speed & v/c LOS Profile',
      caption: 'Figure 2. Hourly operating speed profile and volume-to-capacity ratio against LOS thresholds.',
      render: () => renderSpeedAndLosChart(output),
    },
    {
      key: 'figure3_incident',
      figureNumber: 3,
      filename: 'Figure_3_Incident_Comparison_Monte_Carlo.png',
      title: 'Simulated Incident Comparison (Existing vs. SafeBend)',
      caption: 'Figure 3. Simulated Monte Carlo incident comparison: hidden-obstacle approach events, max corridor queue, and mean directional delay.',
      render: () => renderIncidentComparisonChart(output),
    },
    {
      key: 'figure4_queue_timeline',
      figureNumber: 4,
      filename: 'Figure_4_Incident_Queue_Timeline.png',
      title: 'Incident Queue Build-Up & Clearance Timeline',
      caption: 'Figure 4. Incident queue propagation and clearance profile across the 60-minute simulation horizon.',
      render: () => renderQueueTimelineChart(output),
    },
    {
      key: 'figure5_signal_delay',
      figureNumber: 5,
      filename: 'Figure_5_Fixed_vs_Adaptive_Signal_Delay.png',
      title: 'Fixed-Time vs. Adaptive Signal Control & Demand Sweep',
      caption: 'Figure 5. Fixed-time versus adaptive signal delay across demand scenarios and arrival rate sensitivity sweep.',
      render: () => renderSignalDelayChart(output),
    },
    {
      key: 'figure6_sensor_ml',
      figureNumber: 6,
      filename: 'Figure_6_Sensor_Confusion_Matrix_and_Feature_Importance.png',
      title: 'Sensor Event Confusion Matrix & Feature Importance',
      caption: 'Figure 6. Sensor event confusion matrix heatmap and Random Forest Gini feature importance ranking.',
      render: () => renderSensorMlChart(output),
    },
  ];

  const assets: SimulationFigureAsset[] = [];
  for (const spec of specs) {
    const dataUrl = spec.render();
    if (dataUrl) {
      assets.push({
        key: spec.key,
        figureNumber: spec.figureNumber,
        filename: spec.filename,
        title: spec.title,
        caption: spec.caption,
        dataUrl,
      });
    }
  }
  return assets;
}

/**
 * Downloads a single high-resolution PNG figure for the current simulation run.
 */
export function downloadSingleSimulationFigure(
  key: SimulationFigureKey,
  output: FullSimulationOutput,
  trafficData: TrafficRow[]
): SimulationFigureAsset | null {
  const assets = renderAllSimulationFigures(output, trafficData);
  const target = assets.find((a) => a.key === key) ?? null;
  if (!target || typeof document === 'undefined') return null;

  const link = document.createElement('a');
  link.href = target.dataUrl;
  link.download = `${output.id}_${target.filename}`;
  link.click();
  return target;
}

/**
 * Packages all rendered simulation PNG figures plus a captions summary manifest into a ZIP archive.
 */
export async function buildSimulationFiguresZipBlob(options: {
  output: FullSimulationOutput;
  trafficData: TrafficRow[];
}): Promise<{ blob: Blob; filename: string; count: number; manifestText: string }> {
  const { output, trafficData } = options;
  const assets = renderAllSimulationFigures(output, trafficData);
  const zip = new JSZip();

  for (const fig of assets) {
    const base64Data = fig.dataUrl.split(',')[1] ?? '';
    if (base64Data) {
      zip.file(fig.filename, base64Data, { base64: true });
    }
  }

  const manifestLines = [
    'SafeBend Computational Simulation - Figures Package',
    `Run ID: ${output.id}`,
    `Generated At: ${output.timestamp}`,
    `Corridor: ${(output.params.corridor_m / 1000).toFixed(2)} km | ${output.params.n_bends} Bends | Peak Hour: ${output.peakHour.hour} (${output.peakHour.totalVeh} veh/h)`,
    '',
    'Included Figures:',
    ...assets.map((a) => `- ${a.filename}: ${a.caption}`),
  ];
  const manifestText = manifestLines.join('\n');
  zip.file('Figure_Captions_and_Summary.txt', manifestText);

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return {
    blob,
    filename: `SafeBend_Simulation_Figures_${output.id}.zip`,
    count: assets.length,
    manifestText,
  };
}

/**
 * Generates and downloads a ZIP archive containing all high-resolution simulation figures.
 */
export async function downloadAllSimulationFiguresZip(options: {
  output: FullSimulationOutput;
  trafficData: TrafficRow[];
}): Promise<{ filename: string; count: number }> {
  const { blob, filename, count } = await buildSimulationFiguresZipBlob(options);
  if (typeof document !== 'undefined') {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
  return { filename, count };
}

/**
 * Builds and triggers browser download of the SafeBend Simulation PDF report.
 */
export function generateSimulationPdfReport(options: GenerateSimulationPdfOptions): void {
  const doc = buildSimulationPdfDocument(options);
  doc.save(`SafeBend_Simulation_Report_${options.output.id}.pdf`);
}
