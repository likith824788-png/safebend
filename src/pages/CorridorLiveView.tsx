import React, { useState, useEffect } from 'react';
import {
  Route,
  Radio,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Cpu,
  Wifi,
  Eye,
  Activity,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { Bend } from '../types/bend';
import { SourceBadge } from '../components/common/SourceBadge';
import { Esp32OfflineState } from '../components/common/Esp32OfflineState';
import { RawSensorsStrip } from '../components/common/RawSensorsStrip';
import { deriveModeFromStatus } from '../services/signalControl';

export const CorridorLiveView: React.FC = () => {
  const {
    dataMode,
    esp32Online,
    signalStatus,
    sensorMap,
    bends,
    entryASignal,
    entryBSignal,
    systemHealth,
    settings,
  } = useSimulation();

  const hardwareLive = dataMode === 'demo' || esp32Online;
  const sourceType = dataMode === 'live' ? 'Live sensor' : 'Simulated';
  const derivedMode =
    hardwareLive && signalStatus ? deriveModeFromStatus(signalStatus, sensorMap) : null;

  const headA =
    hardwareLive && signalStatus
      ? signalStatus.fallback
        ? 'YELLOW'
        : signalStatus.A.state
      : entryASignal.state.toUpperCase();
  const headB =
    hardwareLive && signalStatus
      ? signalStatus.fallback
        ? 'YELLOW'
        : signalStatus.B.state
      : entryBSignal.state.toUpperCase();
  const queueA =
    hardwareLive && signalStatus ? signalStatus.A.queue : entryASignal.currentQueueVehicles;
  const queueB =
    hardwareLive && signalStatus ? signalStatus.B.queue : entryBSignal.currentQueueVehicles;
  const remainingSec =
    hardwareLive && signalStatus ? signalStatus.remainingS : entryASignal.remainingSeconds;
  const isHold = Boolean(hardwareLive && signalStatus?.hold);

  // Animated vehicle simulation dots moving along corridor (0 to 3,000 m)
  const [vehicles, setVehicles] = useState([
    { id: 'v1', type: '2W', chainageM: 220, direction: 'UPHILL' },
    { id: 'v2', type: 'Car', chainageM: 680, direction: 'UPHILL' },
    { id: 'v3', type: 'Bus', chainageM: 1150, direction: 'UPHILL' },
    { id: 'v4', type: 'Car', chainageM: 1620, direction: 'DOWNHILL' },
    { id: 'v5', type: 'Truck', chainageM: 2020, direction: 'UPHILL' },
    { id: 'v6', type: '2W', chainageM: 2450, direction: 'DOWNHILL' },
    { id: 'v7', type: 'Car', chainageM: 2880, direction: 'DOWNHILL' },
  ]);

  useEffect(() => {
    if (settings.animationPaused) return;

    const timer = setInterval(() => {
      setVehicles((prev) =>
        prev.map((v) => {
          let next = v.direction === 'UPHILL' ? v.chainageM + 14 : v.chainageM - 14;
          if (next > 3000) next = 0;
          if (next < 0) next = 3000;
          return { ...v, chainageM: next };
        })
      );
    }, 250);

    return () => clearInterval(timer);
  }, [settings.animationPaused]);

  // Coordinate & Curve mapping for 3.0 km corridor SVG (viewBox 0 0 1200 320)
  // Corridor waypoints: Entry A (0 m), 8 Hairpin Bends B1-B8 (~340 m spacing), Entry B (3000 m).
  const ROAD_WAYPOINTS = [
    { id: 'entryA', chainageM: 0, x: 80, y: 160 },
    { id: 'B1', chainageM: 340, x: 198, y: 95, isCrest: true },
    { id: 'B2', chainageM: 680, x: 316, y: 225, isCrest: false },
    { id: 'B3', chainageM: 1020, x: 434, y: 95, isCrest: true },
    { id: 'B4', chainageM: 1360, x: 551, y: 225, isCrest: false },
    { id: 'B5', chainageM: 1700, x: 669, y: 95, isCrest: true },
    { id: 'B6', chainageM: 2040, x: 787, y: 225, isCrest: false },
    { id: 'B7', chainageM: 2380, x: 905, y: 95, isCrest: true },
    { id: 'B8', chainageM: 2720, x: 1023, y: 225, isCrest: false },
    { id: 'entryB', chainageM: 3000, x: 1120, y: 160 },
  ];

  // Build continuous smooth cubic Bezier path for the curved hill road
  const roadPathD = (() => {
    let d = `M ${ROAD_WAYPOINTS[0].x},${ROAD_WAYPOINTS[0].y}`;
    for (let i = 0; i < ROAD_WAYPOINTS.length - 1; i++) {
      const p1 = ROAD_WAYPOINTS[i];
      const p2 = ROAD_WAYPOINTS[i + 1];
      const cp1x = p1.x + (p2.x - p1.x) * 0.5;
      const cp1y = p1.y;
      const cp2x = p1.x + (p2.x - p1.x) * 0.5;
      const cp2y = p2.y;
      d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }
    return d;
  })();

  // Parametric geometry evaluator: maps any chainage (0 to 3,000 m) to exact curved (x, y) & normal vector
  const getRoadPoint = (chainageM: number) => {
    const clamped = Math.max(0, Math.min(3000, chainageM));
    let seg = 0;
    for (let i = 0; i < ROAD_WAYPOINTS.length - 1; i++) {
      if (clamped >= ROAD_WAYPOINTS[i].chainageM && clamped <= ROAD_WAYPOINTS[i + 1].chainageM) {
        seg = i;
        break;
      }
    }

    const p1 = ROAD_WAYPOINTS[seg];
    const p2 = ROAD_WAYPOINTS[seg + 1];
    const segSpan = p2.chainageM - p1.chainageM;
    const t = segSpan > 0 ? (clamped - p1.chainageM) / segSpan : 0;

    const cp1x = p1.x + (p2.x - p1.x) * 0.5;
    const cp1y = p1.y;
    const cp2x = p1.x + (p2.x - p1.x) * 0.5;
    const cp2y = p2.y;

    const mt = 1 - t;
    const mt2 = mt * mt;
    const mt3 = mt2 * mt;
    const t2 = t * t;
    const t3 = t2 * t;

    const x = mt3 * p1.x + 3 * mt2 * t * cp1x + 3 * mt * t2 * cp2x + t3 * p2.x;
    const y = mt3 * p1.y + 3 * mt2 * t * cp1y + 3 * mt * t2 * cp2y + t3 * p2.y;

    const dx = 3 * mt2 * (cp1x - p1.x) + 6 * mt * t * (cp2x - cp1x) + 3 * t2 * (p2.x - cp2x);
    const dy = 3 * mt2 * (cp1y - p1.y) + 6 * mt * t * (cp2y - cp1y) + 3 * t2 * (p2.y - cp2y);
    const len = Math.sqrt(dx * dx + dy * dy) || 1;

    return { x, y, nx: -dy / len, ny: dx / len };
  };

  // Status visual helper with bright colors and light badges
  const getBendStatusVisuals = (status: Bend['status']) => {
    switch (status) {
      case 'critical':
        return {
          color: 'text-rose-600',
          badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
          nodeStroke: '#e11d48',
          nodeFill: '#ffe4e6',
          icon: AlertOctagon,
          label: 'Critical',
        };
      case 'warning':
      case 'caution':
        return {
          color: 'text-amber-600',
          badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
          nodeStroke: '#d97706',
          nodeFill: '#fef3c7',
          icon: AlertTriangle,
          label: 'Warning',
        };
      default:
        return {
          color: 'text-emerald-600',
          badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          nodeStroke: '#059669',
          nodeFill: '#d1fae5',
          icon: CheckCircle2,
          label: 'Working',
        };
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-violet-50 text-violet-600 border border-violet-100 shadow-sm">
            <Route className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-mono-num">
                Corridor Live Map
              </h1>
              {hardwareLive ? (
                <SourceBadge source={sourceType} size="sm" />
              ) : (
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-mono font-bold">
                  ESP32 Offline
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              3.0 km Alagar Koil Hill Pass • 8 Hairpin Bends • Dual-End Mesh Architecture
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {derivedMode && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-xs text-xs font-mono">
              <span
                className={`px-2 py-0.5 rounded-full font-extrabold uppercase text-[10px] border ${
                  derivedMode.mode === 'EMERGENCY'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : derivedMode.mode === 'WARNING'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : derivedMode.mode === 'ADAPTIVE'
                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {derivedMode.mode}
              </span>
              <span className="text-slate-600 text-[11px] truncate max-w-[260px]" title={derivedMode.reason}>
                {derivedMode.reason}
              </span>
            </div>
          )}
        </div>
      </div>

      {dataMode === 'live' && !esp32Online && (
        <Esp32OfflineState title="ESP32 not connected" />
      )}

      {/* 1. CORRIDOR MAP (BENDS B1-B8 WITH IR + MPU6050 SENSORS, ESP32 ENDS & LIVE TRAFFIC) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 relative overflow-hidden shadow-sm">
        {/* Schematic Header & Sensor Legend */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
              3.0 km Hill Road Corridor Schematic
            </span>
            <SourceBadge source={hardwareLive ? sourceType : 'Simulated'} />
          </div>

          {/* Sensor & Hardware Legend */}
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-600 flex-wrap">
            <span className="flex items-center gap-1.5 text-cyan-700 font-semibold">
              <span className="px-1.5 py-0.5 rounded bg-cyan-50 border border-cyan-200 font-bold text-cyan-800">IR</span> Optical
            </span>
            <span className="flex items-center gap-1.5 text-purple-700 font-semibold">
              <span className="px-1.5 py-0.5 rounded bg-purple-50 border border-purple-200 font-bold text-purple-800">MPU</span> MPU6050 Accel/Tilt
            </span>
            <span className="flex items-center gap-1.5 text-blue-700 font-semibold">
              <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 font-bold text-blue-800">ESP32</span> Portal Node
            </span>
            <span className="flex items-center gap-1 text-emerald-700 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-xs" /> Safe
            </span>
            <span className="flex items-center gap-1 text-amber-700 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-xs" /> Warning
            </span>
            <span className="flex items-center gap-1 text-rose-700 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-xs" /> Critical
            </span>
          </div>
        </div>

        {/* SVG Viewport */}
        <div className="overflow-x-auto pb-2">
          <div className="min-w-[940px] relative bg-slate-50/70 rounded-xl p-3 border border-slate-150">
            <svg
              viewBox="0 0 1200 320"
              className="w-full h-auto select-none"
              style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.06))' }}
            >
              <defs>
                {/* Glow Filters */}
                <filter id="glowRed" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="glowGreen" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              {/* Road Base - Two-lane undivided curved hill road */}
              <path
                d={roadPathD}
                stroke="#334155"
                strokeWidth="42"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={roadPathD}
                stroke="#1e293b"
                strokeWidth="28"
                strokeLinecap="round"
                fill="none"
              />
              {/* Road Centerline */}
              <path
                d={roadPathD}
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeDasharray="8 8"
                opacity="0.9"
                fill="none"
              />

              {/* STARTING NODE: Entry A ESP32 Node & Signal (Foothills - 0 m) */}
              <g transform="translate(42, 105)">
                {/* ESP32 Controller Box */}
                <rect x="-24" y="-22" width="48" height="18" rx="4" fill="#ffffff" stroke="#0284c7" strokeWidth="1.8" />
                <text x="0" y="-9" textAnchor="middle" fill="#0369a1" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
                  ESP32 A
                </text>

                {/* Signal Head */}
                <rect x="-14" y="0" width="28" height="74" rx="6" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
                <circle
                  cx="0"
                  cy="14"
                  r="7"
                  fill={hardwareLive && headA === 'RED' ? '#ef4444' : '#334155'}
                  filter={hardwareLive && headA === 'RED' ? 'url(#glowRed)' : undefined}
                />
                <circle
                  cx="0"
                  cy="36"
                  r="7"
                  fill={hardwareLive && (headA === 'YELLOW' || headA === 'AMBER') ? '#f59e0b' : '#334155'}
                />
                <circle
                  cx="0"
                  cy="58"
                  r="7"
                  fill={hardwareLive && headA === 'GREEN' ? '#10b981' : '#334155'}
                  filter={hardwareLive && headA === 'GREEN' ? 'url(#glowGreen)' : undefined}
                />
                <text x="0" y="88" textAnchor="middle" fill="#334155" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                  ENTRY A
                </text>
                <text x="0" y="99" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="monospace">
                  {hardwareLive ? `${headA} • Q:${queueA}` : 'OFFLINE'}
                </text>
              </g>

              {/* ENDING NODE: Entry B ESP32 Node & Signal (Summit - 3,000 m) */}
              <g transform="translate(1158, 105)">
                {/* ESP32 Controller Box */}
                <rect x="-24" y="-22" width="48" height="18" rx="4" fill="#ffffff" stroke="#0284c7" strokeWidth="1.8" />
                <text x="0" y="-9" textAnchor="middle" fill="#0369a1" fontSize="8.5" fontFamily="monospace" fontWeight="bold">
                  ESP32 B
                </text>

                {/* Signal Head */}
                <rect x="-14" y="0" width="28" height="74" rx="6" fill="#0f172a" stroke="#475569" strokeWidth="1.5" />
                <circle
                  cx="0"
                  cy="14"
                  r="7"
                  fill={hardwareLive && headB === 'RED' ? '#ef4444' : '#334155'}
                  filter={hardwareLive && headB === 'RED' ? 'url(#glowRed)' : undefined}
                />
                <circle
                  cx="0"
                  cy="36"
                  r="7"
                  fill={hardwareLive && (headB === 'YELLOW' || headB === 'AMBER') ? '#f59e0b' : '#334155'}
                />
                <circle
                  cx="0"
                  cy="58"
                  r="7"
                  fill={hardwareLive && headB === 'GREEN' ? '#10b981' : '#334155'}
                  filter={hardwareLive && headB === 'GREEN' ? 'url(#glowGreen)' : undefined}
                />
                <text x="0" y="88" textAnchor="middle" fill="#334155" fontSize="9.5" fontFamily="monospace" fontWeight="bold">
                  ENTRY B
                </text>
                <text x="0" y="99" textAnchor="middle" fill="#64748b" fontSize="8" fontFamily="monospace">
                  {hardwareLive ? `${headB} • Q:${queueB}` : 'OFFLINE'}
                </text>
              </g>

              {/* 8 HAIRPIN BENDS (B1 TO B8) ALONG CURVES WITH IR & MPU SENSORS */}
              {bends.map((b) => {
                const pt = getRoadPoint(b.chainageMeters);
                const visuals = getBendStatusVisuals(b.status);
                const isCrest = pt.y < 160;

                return (
                  <g key={b.id} transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}>
                    {/* Sight-Limited Zone Highlight (±40 m around bend apex) */}
                    <circle
                      cx="0"
                      cy="0"
                      r="24"
                      fill={visuals.nodeStroke}
                      opacity="0.18"
                    />

                    {/* Bend Apex Node */}
                    <circle
                      cx="0"
                      cy="0"
                      r="13"
                      fill={visuals.nodeFill}
                      stroke={visuals.nodeStroke}
                      strokeWidth="2.5"
                    />

                    {/* Bend ID Inside Node */}
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill="#0f172a"
                      fontSize="9.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {b.id}
                    </text>

                    {/* Sensor Badges Callout: IR Sensor & MPU6050 Sensor */}
                    <g transform={`translate(0, ${isCrest ? -32 : 32})`}>
                      {/* IR Sensor Badge */}
                      <rect x="-24" y="-12" width="22" height="13" rx="3" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1" />
                      <text x="-13" y="-3" textAnchor="middle" fill="#0369a1" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
                        IR
                      </text>

                      {/* MPU Sensor Badge */}
                      <rect x="2" y="-12" width="24" height="13" rx="3" fill="#f3e8ff" stroke="#9333ea" strokeWidth="1" />
                      <text x="14" y="-3" textAnchor="middle" fill="#7e22ce" fontSize="7.5" fontFamily="monospace" fontWeight="bold">
                        MPU
                      </text>

                      {/* Pointer line connecting badges to bend node */}
                      <line
                        x1="0"
                        y1={isCrest ? 2 : -2}
                        x2="0"
                        y2={isCrest ? 18 : -18}
                        stroke="#94a3b8"
                        strokeWidth="1.2"
                        strokeDasharray="2 2"
                      />
                    </g>

                    {/* Chainage and Bend Name */}
                    <g transform={`translate(0, ${isCrest ? 24 : -26})`}>
                      <text
                        x="0"
                        y="8"
                        textAnchor="middle"
                        fill="#1e293b"
                        fontSize="9"
                        fontFamily="monospace"
                        fontWeight="bold"
                      >
                        {b.name.split('-')[0].trim()}
                      </text>
                      <text
                        x="0"
                        y="19"
                        textAnchor="middle"
                        fill="#64748b"
                        fontSize="8"
                        fontFamily="monospace"
                      >
                        {b.chainageMeters} m
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* LIVE TRAFFIC SIMULATION (ANIMATED VEHICLE DOTS FLOWING ALONG CURVED LANES) */}
              {vehicles.map((v) => {
                const pt = getRoadPoint(v.chainageM);
                const laneOffset = v.direction === 'UPHILL' ? 6 : -6;
                const vx = pt.x + pt.nx * laneOffset;
                const vy = pt.y + pt.ny * laneOffset;
                const color = v.type === '2W' ? '#0284c7' : v.type === 'Bus' ? '#d97706' : v.type === 'Truck' ? '#db2777' : '#059669';
                const radius = v.type === 'Bus' || v.type === 'Truck' ? 4.5 : 3.2;

                return (
                  <g key={v.id} transform={`translate(${vx.toFixed(1)}, ${vy.toFixed(1)})`}>
                    <circle cx="0" cy="0" r={radius} fill={color} stroke="#ffffff" strokeWidth="1.2" />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Corridor Scale Info */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500">
          <span>Corridor Length: 3.0 km (3,000 m) • 8 Hairpin Bends at ~340 m Spacing</span>
          <span className="text-violet-600 font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live Traffic Simulation Active
          </span>
        </div>
      </div>

      {/* 2. SENSOR & HARDWARE STATUS BELOW THE MAP */}
      <div className="space-y-4">
        {/* 4 RAW IR SENSORS (Arduino Uno) */}
        <RawSensorsStrip />

        {/* STARTING ALL SIGNALS & ESP STATUS (ENTRY A & ENTRY B) */}
        {hardwareLive && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-violet-600" />
              <h2 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                Road-End ESP32 Nodes &amp; Signal Controllers Status
              </h2>
            </div>
            <SourceBadge source={sourceType} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Entry A ESP32 Node */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm font-mono text-xs space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-slate-900 text-sm">Entry A (Foothills - 0 m)</span>
                </div>
                <SourceBadge source={sourceType} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-slate-600 pt-1">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                  <span className="text-[10px] text-slate-500 block uppercase font-semibold">Signal State:</span>
                  <span className="font-bold uppercase text-slate-900 flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        headA === 'GREEN'
                          ? 'bg-emerald-500'
                          : headA === 'YELLOW' || headA === 'AMBER'
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                    />
                    {headA} ({isHold ? 'HOLD' : `${remainingSec}s remaining`})
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                  <span className="text-[10px] text-slate-500 block uppercase font-semibold">Active Plan:</span>
                  <span className="font-bold text-emerald-700 flex items-center gap-1 mt-0.5 uppercase">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {signalStatus?.plan || 'fixed'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                  <span className="text-[10px] text-slate-500 block uppercase font-semibold">Green Time:</span>
                  <span className="text-blue-700 font-bold mt-0.5 block">
                    {signalStatus ? `${signalStatus.A.green} s` : `${entryASignal.currentGreenSeconds} s`}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                  <span className="text-[10px] text-slate-500 block uppercase font-semibold">Estimated queue:</span>
                  <span className="text-slate-900 font-bold mt-0.5 block">
                    {queueA} vehicles queued
                  </span>
                </div>
              </div>
            </div>

            {/* Entry B ESP32 Node */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm font-mono text-xs space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
                    <Cpu className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-slate-900 text-sm">Entry B (Summit - 3,000 m)</span>
                </div>
                <SourceBadge source={sourceType} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-slate-600 pt-1">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                  <span className="text-[10px] text-slate-500 block uppercase font-semibold">Signal State:</span>
                  <span className="font-bold uppercase text-slate-900 flex items-center gap-1.5 mt-0.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        headB === 'GREEN'
                          ? 'bg-emerald-500'
                          : headB === 'YELLOW' || headB === 'AMBER'
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                    />
                    {headB} ({isHold ? 'HOLD' : `${remainingSec}s remaining`})
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                  <span className="text-[10px] text-slate-500 block uppercase font-semibold">Active Plan:</span>
                  <span className="font-bold text-emerald-700 flex items-center gap-1 mt-0.5 uppercase">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {signalStatus?.plan || 'fixed'}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                  <span className="text-[10px] text-slate-500 block uppercase font-semibold">Green Time:</span>
                  <span className="text-blue-700 font-bold mt-0.5 block">
                    {signalStatus ? `${signalStatus.B.green} s` : `${entryBSignal.currentGreenSeconds} s`}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                  <span className="text-[10px] text-slate-500 block uppercase font-semibold">Estimated queue:</span>
                  <span className="text-slate-900 font-bold mt-0.5 block">
                    {queueB} vehicles queued
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        )}

        {/* EVERY BEND SENSORS STATUS (BEND 1 TO BEND 8) */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-600" />
              <h2 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                Bend Sensors Status (Bend 1 to Bend 8)
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-500">
              Each bend equipped with 1 IR Sensor & 1 MPU6050 (Impact/Tilt)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {bends.map((b) => {
              const visuals = getBendStatusVisuals(b.status);
              const isBlocked = b.sensors.stoppageDetected || b.sensors.irBlockedDurationSec > 30;
              const isImpact = b.eventClass === 'Impact' || b.sensors.accelerationPeakG > 2.0;

              return (
                <div
                  key={b.id}
                  className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow font-mono text-xs space-y-2.5 flex flex-col justify-between"
                >
                  {/* Bend Card Header */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div>
                      <span className="text-sm font-bold text-slate-900 font-mono-num">{b.id}</span>
                      <span className="text-[11px] text-slate-500 block">
                        {b.name.split('-')[0].trim()} ({b.chainageMeters} m)
                      </span>
                    </div>

                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase border ${visuals.badgeBg}`}
                    >
                      {b.statusLabel}
                    </span>
                  </div>

                  {/* Individual Sensor Statuses (IR Optical Sensor & MPU6050 Accel/Tilt) */}
                  <div className="space-y-2 flex-1">
                    {/* 1. IR Sensor Status */}
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-cyan-800">1. IR Optical Sensor</span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                            isBlocked
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          }`}
                        >
                          {isBlocked ? 'BLOCKED' : 'WORKING'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1 flex justify-between">
                        <span className="text-slate-500">Occlusion:</span>
                        <strong className="text-slate-900">{b.sensors.irBlockedDurationSec}s blocked</strong>
                      </div>
                    </div>

                    {/* 2. MPU6050 Sensor Status */}
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-150">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-purple-800">2. MPU6050 Accel / Tilt</span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded uppercase ${
                            isImpact
                              ? 'bg-rose-100 text-rose-800 border border-rose-300'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          }`}
                        >
                          {isImpact ? 'IMPACT' : 'WORKING'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1 flex justify-between">
                        <span className="text-slate-500">Peak Accel:</span>
                        <strong className="text-purple-700">
                          {b.sensors.accelerationPeakG}g • {b.sensors.gyroPeakDegSec}°/s
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Bend Footnote */}
                  <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
                    <span>RF Mesh Ping: 9 ms</span>
                    <span className="text-emerald-700 font-bold">Online</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
