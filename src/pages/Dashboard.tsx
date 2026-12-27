import React from 'react';
import {
  Car,
  Activity,
  ArrowRight,
  Route,
  Zap,
  Clock,
  Sparkles,
  ShieldAlert,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { useNavigate } from 'react-router-dom';
import { AVERAGE_PCU_FACTOR, calculateCorridorFlowState } from '../data/demoTraffic';
import { deriveModeFromStatus } from '../services/signalControl';
import { SourceBadge } from '../components/common/SourceBadge';
import { Esp32OfflineState } from '../components/common/Esp32OfflineState';
import { RawSensorsStrip } from '../components/common/RawSensorsStrip';

export const Dashboard: React.FC = () => {
  const {
    dataMode,
    esp32Online,
    signalStatus,
    sensorMap,
    signalEvents,
    signalAcks,
    trafficStats,
    hourlyTraffic,
    operatingMode,
    entryASignal,
    entryBSignal,
    activeSignalPlan,
    surgeStats,
    alerts,
    incidents,
    setSelectedBend,
    bends,
  } = useSimulation();

  const navigate = useNavigate();
  const hardwareLive = dataMode === 'demo' || esp32Online;
  const sourceType = dataMode === 'live' ? 'Live sensor' : 'Simulated';
  const derivedMode =
    hardwareLive && signalStatus ? deriveModeFromStatus(signalStatus, sensorMap) : null;
  const effectiveMode = derivedMode?.mode || operatingMode;
  const modeReason = derivedMode?.reason || `Plan: ${activeSignalPlan}`;

  const endAColor = hardwareLive && signalStatus ? signalStatus.A.state : entryASignal.state.toUpperCase();
  const endBColor = hardwareLive && signalStatus ? signalStatus.B.state : entryBSignal.state.toUpperCase();
  const endARemaining = hardwareLive && signalStatus ? signalStatus.remainingS : entryASignal.remainingSeconds;
  const endBRemaining = hardwareLive && signalStatus ? signalStatus.remainingS : entryBSignal.remainingSeconds;
  const endAQueue = hardwareLive && signalStatus ? signalStatus.A.queue : entryASignal.currentQueueVehicles;
  const endBQueue = hardwareLive && signalStatus ? signalStatus.B.queue : entryBSignal.currentQueueVehicles;
  const activePlanLabel = hardwareLive && signalStatus ? signalStatus.plan : activeSignalPlan;
  const unackedCount = signalEvents.filter((e) => e.type === 'vehicle_blockage' && !signalAcks[e.id]).length;

  // Recent 5 hours of hourly traffic data
  const recentFiveHours = hourlyTraffic.slice(-5);

  // Single-hue / bright LOS styling helper
  const getLosBgColor = (los: string) => {
    switch (los) {
      case 'A':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'B':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'C':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 font-bold';
      case 'D':
        return 'bg-amber-50 text-amber-700 border-amber-200 font-bold';
      case 'E':
        return 'bg-orange-50 text-orange-700 border-orange-200 font-bold';
      default:
        return 'bg-rose-50 text-rose-700 border-rose-200 font-bold';
    }
  };

  // Flow state evaluation (Normal, Medium, High, Congested)
  const flowState = calculateCorridorFlowState(
    operatingMode,
    trafficStats.currentFlowRateVehHour,
    trafficStats.totalStoppedVehicles,
    trafficStats.congestionLevel
  );

  // Calculations for Row 1
  const endA_20m_veh = surgeStats.window20mEndA;
  const endB_20m_veh = surgeStats.window20mEndB;
  const total_20m_veh = endA_20m_veh + endB_20m_veh;

  const endA_20m_pcu = Math.round(endA_20m_veh * AVERAGE_PCU_FACTOR);
  const endB_20m_pcu = Math.round(endB_20m_veh * AVERAGE_PCU_FACTOR);
  const total_20m_pcu = Math.round(total_20m_veh * AVERAGE_PCU_FACTOR);

  // Calculations for Bottom Left Box (Whole Day Totals for Alagar Koil corridor)
  const dailyTotalVeh = hourlyTraffic.reduce((acc, row) => acc + row.vehPerHour, 0) || 4570;
  const dailyAvgVeh = Math.round(dailyTotalVeh / 2); // 2,285 veh / day per direction

  const dailyTotalPcu =
    hourlyTraffic.reduce((acc, row) => acc + row.pcuPerHour, 0) || Math.round(dailyTotalVeh * AVERAGE_PCU_FACTOR);
  const dailyAvgPcu = Math.round(dailyTotalPcu / 2); // 2,400 PCU / day per direction

  // Recent Updates list (Alerts, Accidents, Blockages)
  const recentUpdates = [
    ...incidents.map((inc) => ({
      id: inc.id,
      bendId: inc.bendId,
      bendName: inc.bendName,
      typeCategory: inc.classType === 'Impact' ? ('ACCIDENT' as const) : ('BLOCKAGE' as const),
      title: inc.classType === 'Impact' ? `Impact / Accident at ${inc.bendId}` : `Stoppage / Blockage at ${inc.bendId}`,
      severity: inc.severity,
      time: inc.detectedAtFormatted,
      status: inc.status,
      description: inc.notes,
    })),
    ...alerts.filter((alt) => !incidents.some((inc) => inc.bendId === alt.bendId)).map((alt) => ({
      id: alt.id,
      bendId: alt.bendId,
      bendName: alt.bendName,
      typeCategory: (alt.type.includes('accident') || alt.type.includes('impact')
        ? 'ACCIDENT'
        : alt.type.includes('blockage') || alt.type.includes('stoppage')
        ? 'BLOCKAGE'
        : 'ALERT') as 'ACCIDENT' | 'BLOCKAGE' | 'ALERT',
      title: alt.title,
      severity: alt.severity,
      time: alt.timeAgo || alt.detectedAt,
      status: alt.status,
      description: alt.recommendedAction || alt.message || 'Sensor fusion event logged.',
    })),
  ].slice(0, 3);

  const handleInspectBend = (bendId: string) => {
    const found = bends.find((b) => b.id === bendId);
    if (found) {
      setSelectedBend(found);
    }
    navigate('/corridor-live');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-violet-100 text-violet-700">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-wide text-slate-900 font-mono-num">
              Corridor Overview
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Alagar Koil Ghat Pass (3.0 km, 8 Hairpin Bends B1–B8) — Live Telemetry
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {hardwareLive ? (
            <SourceBadge source={sourceType} size="sm" />
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-rose-50 text-rose-700 border border-rose-200">
              ESP32 not connected
            </span>
          )}
        </div>
      </div>

      {/* Mode Badge & Reason Line */}
      {hardwareLive && (
        <div className="rounded-2xl bg-white border border-slate-200 px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-extrabold uppercase border ${
                effectiveMode === 'EMERGENCY'
                  ? 'bg-rose-50 text-rose-800 border-rose-300'
                  : effectiveMode === 'WARNING'
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : effectiveMode === 'ADAPTIVE'
                  ? 'bg-blue-50 text-blue-800 border-blue-300'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-300'
              }`}
            >
              Mode: {effectiveMode}
            </span>
            <span className="text-xs font-mono text-slate-700">
              {modeReason}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {unackedCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-mono font-bold">
                {unackedCount} unacked alert{unackedCount === 1 ? '' : 's'}
              </span>
            )}
            <SourceBadge source={sourceType} />
          </div>
        </div>
      )}

      {/* 1. TOP ROW: 4 Items in 1 Row (or Offline Empty State in Live mode) */}
      {dataMode === 'live' && !esp32Online ? (
        <Esp32OfflineState title="ESP32 not connected" />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Vehicles per 20 min at both ends */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-violet-500 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  {dataMode === 'live' ? 'Estimated Queue' : 'Vehicles / 20 min'}
                </span>
                <SourceBadge source={dataMode === 'live' ? 'Live sensor' : 'Simulated'} />
              </div>
              <div className="my-3">
                <div className="text-3xl font-black font-mono-num text-slate-900">
                  {dataMode === 'live' ? endAQueue + endBQueue : total_20m_veh}{' '}
                  <span className="text-xs font-normal text-slate-500">veh</span>
                </div>
                <div className="text-xs font-mono text-slate-600 mt-2 flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                  <span>
                    End A: <strong className="text-violet-700 font-bold">{dataMode === 'live' ? endAQueue : endA_20m_veh}</strong>
                  </span>
                  <span className="text-slate-300">•</span>
                  <span>
                    End B: <strong className="text-violet-700 font-bold">{dataMode === 'live' ? endBQueue : endB_20m_veh}</strong>
                  </span>
                </div>
              </div>
              <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 font-mono">
                {dataMode === 'live' ? 'Live estimated queue at portals' : 'Rolling 20-min window'}
              </div>
            </div>

            {/* Card 2: PCU / Green Timing */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-blue-500 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  {dataMode === 'live' ? 'Green Timing' : 'PCU / 20 min'}
                </span>
                <SourceBadge source={dataMode === 'live' ? 'Live sensor' : 'Simulated'} />
              </div>
              <div className="my-3">
                {dataMode === 'live' && signalStatus ? (
                  <>
                    <div className="text-2xl font-black font-mono-num text-blue-600">
                      {signalStatus.A.green}s / {signalStatus.B.green}s
                    </div>
                    <div className="text-xs font-mono text-slate-600 mt-2 flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span>End A Green: <strong className="text-blue-700 font-bold">{signalStatus.A.green}s</strong></span>
                      <span className="text-slate-300">•</span>
                      <span>End B Green: <strong className="text-blue-700 font-bold">{signalStatus.B.green}s</strong></span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-3xl font-black font-mono-num text-blue-600">
                      {total_20m_pcu} <span className="text-xs font-normal text-slate-500">PCU</span>
                    </div>
                    <div className="text-xs font-mono text-slate-600 mt-2 flex items-center justify-between bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span>End A: <strong className="text-blue-700 font-bold">{endA_20m_pcu}</strong></span>
                      <span className="text-slate-300">•</span>
                      <span>End B: <strong className="text-blue-700 font-bold">{endB_20m_pcu}</strong></span>
                    </div>
                  </>
                )}
              </div>
              <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 font-mono">
                {dataMode === 'live'
                  ? `Phase: ${signalStatus?.phase || '—'}`
                  : `Weighted factor: ${AVERAGE_PCU_FACTOR}`}
              </div>
            </div>

            {/* Card 3: Signal info at 2 ends */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-emerald-500 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Signals Status</span>
                <SourceBadge source={sourceType} />
              </div>
              <div className="my-3 space-y-2 font-mono text-xs">
                <div className="flex items-center justify-between bg-slate-50 p-1.5 px-2.5 rounded-lg border border-slate-100">
                  <span className="text-slate-500 font-medium">Entry A (0m):</span>
                  <span className="inline-flex items-center gap-1.5 font-bold uppercase text-slate-900">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        endAColor === 'GREEN'
                          ? 'bg-emerald-500'
                          : endAColor === 'YELLOW' || endAColor === 'AMBER'
                          ? 'bg-amber-500'
                          : 'bg-rose-500 animate-pulse motion-reduce:animate-none'
                      }`}
                    />
                    {endAColor} ({signalStatus?.hold ? 'HOLD' : `${endARemaining}s`})
                  </span>
                </div>
                <div className="flex items-center justify-between bg-slate-50 p-1.5 px-2.5 rounded-lg border border-slate-100">
                  <span className="text-slate-500 font-medium">Entry B (3km):</span>
                  <span className="inline-flex items-center gap-1.5 font-bold uppercase text-slate-900">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        endBColor === 'GREEN'
                          ? 'bg-emerald-500'
                          : endBColor === 'YELLOW' || endBColor === 'AMBER'
                          ? 'bg-amber-500'
                          : 'bg-rose-500 animate-pulse motion-reduce:animate-none'
                      }`}
                    />
                    {endBColor} ({signalStatus?.hold ? 'HOLD' : `${endBRemaining}s`})
                  </span>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 font-mono flex items-center justify-between">
                <span>
                  Plan: <strong className="text-violet-700 uppercase">{activePlanLabel}</strong>
                </span>
                <span className="text-emerald-700 font-bold text-[10px]">
                  Q: {endAQueue}/{endBQueue}
                </span>
              </div>
            </div>

            {/* Card 4: Mode & Flow State */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 border-t-4 border-t-amber-500 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Operating Mode</span>
                <SourceBadge source={sourceType} />
              </div>
              <div className="my-3">
                <span
                  className={`inline-block px-3 py-1 rounded-xl text-base font-black font-mono uppercase tracking-wide border shadow-xs ${
                    effectiveMode === 'EMERGENCY'
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : effectiveMode === 'WARNING'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : effectiveMode === 'ADAPTIVE'
                      ? 'bg-blue-50 text-blue-800 border-blue-200'
                      : flowState.badgeBg
                  }`}
                >
                  {effectiveMode}
                </span>
                <div className="text-xs font-mono text-slate-600 mt-2 line-clamp-2" title={modeReason}>
                  {modeReason}
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 font-mono">
                {dataMode === 'live'
                  ? `Blockage: ${signalStatus?.blocked ? 'Possible' : 'None'}`
                  : `${trafficStats.currentFlowRateVehHour} veh/h • LOS ${trafficStats.currentLos}`}
              </div>
            </div>
          </div>

          {/* 4 Raw IR Sensors Status Strip */}
          <RawSensorsStrip compact />
        </>
      )}

      {/* 2. CORRIDOR VIEW PROMINENT ACTION CARD */}
      <div
        onClick={() => navigate('/corridor-live')}
        className="p-5 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 text-white shadow-md hover:shadow-lg hover:scale-[1.005] transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
      >
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-xl bg-white/20 text-white border border-white/30 group-hover:rotate-6 transition-transform">
            <Route className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-extrabold text-base sm:text-lg tracking-wide">
                Corridor Live View & Hairpin Schematics
              </span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-white font-mono font-bold">
                3.0 km • 8 Bends (B1–B8)
              </span>
            </div>
            <p className="text-xs text-violet-100 mt-1 max-w-2xl leading-relaxed">
              Open true-scale corridor schematic with live vehicle flow, dual-approach bend warning beacons, and queue zones.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-violet-700 font-bold text-xs shadow-sm group-hover:bg-violet-50 transition-colors self-start sm:self-auto flex-shrink-0">
          <span>Open Live Corridor</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>

      {/* 3. HOURLY TRAFFIC DATA (RECENT 5 HOURS) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-slate-900 font-mono-num flex items-center gap-2">
                <Car className="w-4 h-4 text-violet-600" />
                Hourly Traffic Volume & Density (Recent 5 Hours)
              </h2>
              <SourceBadge source="Simulated" />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Traffic volumes, PCU conversions, and density levels along the two-lane mountain pass
            </p>
          </div>
          <div className="text-xs font-mono flex items-center gap-2">
            <span className="text-slate-400">Level of Service:</span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">A</span>
            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-200">B</span>
            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">C</span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold border border-amber-200">D</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 rounded-l-lg">Hour Window</th>
                <th className="py-3 px-4">Flow (veh/h)</th>
                <th className="py-3 px-4">Flow (PCU/h)</th>
                <th className="py-3 px-4">Density (veh/km)</th>
                <th className="py-3 px-4">Density (PCU/km)</th>
                <th className="py-3 px-4">v/c Ratio</th>
                <th className="py-3 px-4 text-center rounded-r-lg">LOS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentFiveHours.map((row) => (
                <tr
                  key={row.hourLabel}
                  className={`hover:bg-violet-50/50 transition ${
                    row.vehPerHour === 480 ? 'bg-violet-50/80 font-semibold' : ''
                  }`}
                >
                  <td className="py-3 px-4 text-slate-800 font-semibold">
                    {row.hourLabel}
                  </td>
                  <td className="py-3 px-4 text-slate-900 font-mono-num font-bold">
                    {row.vehPerHour}
                  </td>
                  <td className="py-3 px-4 text-violet-700 font-mono-num font-semibold">
                    {row.pcuPerHour}
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-mono-num">
                    {row.densityVehKm}
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-mono-num">
                    {row.densityPcuKm}
                  </td>
                  <td className="py-3 px-4 text-slate-700 font-mono-num">
                    {row.vcRatio}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <span
                      className={`inline-block px-3 py-1 rounded-full font-mono font-bold text-[11px] border shadow-2xs ${getLosBgColor(
                        row.los
                      )}`}
                    >
                      LOS {row.los}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. BOTTOM SECTION: 2 COLUMNS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Left Column Box: Total vehicles, Total PCU, Peak hour stacked in 1 box */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-600" />
              <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                Corridor Volume & Peak Capacity
              </span>
            </div>
            <div className="flex items-center gap-2">
              <SourceBadge source="Simulated" />
              <span className="text-[11px] font-mono text-slate-400">IRC:SP:48 Standard</span>
            </div>
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-around">
            {/* Item 1: Total vehicles (Average of A and B) - Whole Day */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-xs text-slate-500 font-semibold block">
                Total Vehicles (Average of A and B) — Whole Day
              </span>
              <div className="my-1.5 flex items-baseline justify-between flex-wrap gap-2">
                <div className="text-2xl font-black font-mono-num text-slate-900">
                  {dailyAvgVeh.toLocaleString()} <span className="text-xs font-normal text-slate-500">veh / day</span>
                </div>
                <div className="text-xs font-mono text-violet-700 bg-violet-50 px-2 py-0.5 rounded-md border border-violet-100">
                  Total Corridor: <strong>{dailyTotalVeh.toLocaleString()} veh / day</strong>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-200/60 font-mono">
                Full-day traffic volume divided equally between End A and End B
              </div>
            </div>

            {/* Item 2: Total PCU (total / 2) - Whole Day */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-xs text-slate-500 font-semibold block">
                Total PCU (total / 2) — Whole Day
              </span>
              <div className="my-1.5 flex items-baseline justify-between flex-wrap gap-2">
                <div className="text-2xl font-black font-mono-num text-blue-600">
                  {dailyAvgPcu.toLocaleString()} <span className="text-xs font-normal text-slate-500">PCU / day</span>
                </div>
                <div className="text-xs font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                  Total Corridor: <strong>{dailyTotalPcu.toLocaleString()} PCU / day</strong>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-200/60 font-mono">
                Full-day PCU directional half-share (Weighted factor: {AVERAGE_PCU_FACTOR})
              </div>
            </div>

            {/* Item 3: Peak hour timing and volume */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-xs text-slate-500 font-semibold block">
                Peak Hour Timing & Volume
              </span>
              <div className="my-1.5 flex items-baseline justify-between flex-wrap gap-2">
                <div className="text-xl font-black font-mono-num text-slate-900">
                  16:00 – 17:00
                </div>
                <div className="text-xs font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100 font-bold">
                  Volume: 480 veh/h (504 PCU/h)
                </div>
              </div>
              <div className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-200/60 font-mono">
                Corridor Capacity: 1,000 PCU/h (v/c 0.50)
              </div>
            </div>
          </div>
        </div>

        {/* Right Column Box: Recent Updates (Alerts, Accidents, Blockages) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                Recent Updates (Alerts, Accidents, Blockages)
              </span>
              <SourceBadge source={sourceType} />
            </div>
            <button
              onClick={() => navigate('/incidents')}
              className="text-[11px] font-mono text-violet-600 hover:text-violet-800 flex items-center gap-1 font-bold transition cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Updates List */}
          <div className="space-y-3 flex-1 flex flex-col justify-around">
            {recentUpdates.length === 0 ? (
              <div className="p-6 text-center text-xs font-mono text-slate-500 space-y-2 rounded-xl bg-slate-50 border border-slate-200">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                <p className="font-bold text-slate-800">Corridor Nominal</p>
                <p className="text-[11px] text-slate-500">
                  All 8 hairpin bends (B1–B8) reporting clear sight zones. No active blockages, impacts, or alerts.
                </p>
              </div>
            ) : (
              recentUpdates.map((upd) => (
                <div
                  key={upd.id}
                  onClick={() => handleInspectBend(upd.bendId)}
                  className="p-3.5 rounded-xl bg-slate-50 hover:bg-violet-50/50 border border-slate-200 transition cursor-pointer flex flex-col justify-between group shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-mono uppercase tracking-wider border ${
                          upd.typeCategory === 'ACCIDENT'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : upd.typeCategory === 'BLOCKAGE'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        }`}
                      >
                        {upd.typeCategory}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-900 group-hover:text-violet-700 transition-colors">
                        {upd.title}
                      </span>
                    </div>

                    <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">
                      {upd.time}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                    {upd.description}
                  </p>

                  <div className="pt-2 mt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-500">
                      Status: <strong className="text-slate-800">{upd.status}</strong>
                    </span>
                    <span className="text-violet-600 font-bold flex items-center gap-1 group-hover:underline">
                      <span>Inspect {upd.bendId}</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
