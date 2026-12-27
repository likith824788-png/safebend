import React from 'react';
import {
  Cpu,
  Wifi,
  WifiOff,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Radio,
  ShieldCheck,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { formatIstTimestamp } from '../services/signalControl';
import { SourceBadge } from '../components/common/SourceBadge';
import { Esp32OfflineState } from '../components/common/Esp32OfflineState';
import { RawSensorsStrip } from '../components/common/RawSensorsStrip';

export const DeviceManagement: React.FC = () => {
  const {
    dataMode,
    esp32Online,
    signalStatus,
    serverOffsetMs,
    bends,
  } = useSimulation();

  const hardwareLive = dataMode === 'demo' || esp32Online;
  const sourceType = dataMode === 'live' ? 'Live sensor' : 'Simulated';

  const esp32UpdatedLabel =
    signalStatus && signalStatus.updatedAt
      ? formatIstTimestamp(signalStatus.updatedAt)
      : 'No heartbeat received';

  const unoAgeS =
    hardwareLive && signalStatus && signalStatus.unoAgeS !== undefined
      ? signalStatus.unoAgeS
      : null;

  const unoLastUpdateLabel =
    hardwareLive && signalStatus && signalStatus.updatedAt && unoAgeS !== null
      ? formatIstTimestamp(signalStatus.updatedAt - unoAgeS * 1000)
      : 'Link status not reported';

  return (
    <div className="space-y-6 animate-in fade-in duration-200 motion-reduce:animate-none">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 font-mono-num">
              Device Management &amp; Hardware Health
            </h1>
            <SourceBadge source={sourceType} size="sm" />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Physical ESP32 Signal Controller, Arduino Uno IR Unit, and Server Time Heartbeat Diagnostics
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-bold ${
              hardwareLive
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {hardwareLive ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-rose-600" />
            )}
            <span>{hardwareLive ? 'ESP32 Online' : 'ESP32 Offline'}</span>
          </span>
        </div>
      </div>

      {/* Empty State when Live Mode & Offline */}
      {dataMode === 'live' && !esp32Online && (
        <Esp32OfflineState title="ESP32 not connected" />
      )}

      {/* Primary Physical Hardware Devices Table/Rows */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-violet-600" />
            <h2 className="text-sm font-bold text-slate-900 font-mono uppercase tracking-wider">
              Corridor Controller &amp; Sensor Interface Units
            </h2>
            <SourceBadge source={sourceType} />
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            RTDB Server Offset: {Math.round(serverOffsetMs)} ms • Timeout &lt; 15 s
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Device Row 1: ESP32 signal controller */}
          <div
            className={`rounded-xl border p-4 space-y-3 ${
              hardwareLive
                ? 'bg-slate-50 border-slate-200'
                : 'bg-rose-50/40 border-rose-200'
            }`}
            role="region"
            aria-label="ESP32 signal controller status"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-violet-100 text-violet-700 border border-violet-200">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    ESP32 signal controller
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">
                    Dual-end signal driver (/status &amp; /control)
                  </span>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold uppercase border ${
                  hardwareLive
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : 'bg-rose-100 text-rose-800 border-rose-300'
                }`}
              >
                {hardwareLive ? (
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{hardwareLive ? 'Online' : 'Offline'}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] uppercase text-slate-500 font-bold block">
                  Current Plan
                </span>
                <span className="font-extrabold text-slate-900 uppercase">
                  {hardwareLive && signalStatus ? signalStatus.plan : '—'}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] uppercase text-slate-500 font-bold block">
                  Fallback Flag
                </span>
                {hardwareLive && signalStatus ? (
                  signalStatus.fallback ? (
                    <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                      <AlertTriangle className="w-3.5 h-3.5" /> Flashing amber
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" /> False (Normal)
                    </span>
                  )
                ) : (
                  <span className="font-bold text-slate-400">—</span>
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] uppercase text-slate-500 font-bold block">
                  Last Update
                </span>
                <span className="font-semibold text-slate-800 flex items-center gap-1 text-[11px]">
                  <Clock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                  <span className="truncate" title={esp32UpdatedLabel}>
                    {dataMode === 'live' && !esp32Online ? 'Timed out (>15s)' : esp32UpdatedLabel}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Device Row 2: Arduino Uno IR unit */}
          <div
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
            role="region"
            aria-label="Arduino Uno IR unit status"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-700 border border-blue-200">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Arduino Uno IR unit
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500">
                    4x IR Sensors via 7404 ICs + Buzzer Relay
                  </span>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold uppercase border ${
                  unoAgeS === null
                    ? 'bg-slate-100 text-slate-700 border-slate-300'
                    : unoAgeS < 15
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                <span>
                  {unoAgeS === null
                    ? 'Link status not reported'
                    : unoAgeS < 15
                    ? `Online (${unoAgeS}s)`
                    : `Delayed (${unoAgeS}s)`}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] uppercase text-slate-500 font-bold block">
                  Serial Link
                </span>
                <span className="font-extrabold text-slate-900">
                  {unoAgeS !== null ? `${unoAgeS} s age` : 'Link status not reported'}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] uppercase text-slate-500 font-bold block">
                  Sensors Bitmask
                </span>
                <span className="font-bold text-slate-900">
                  {hardwareLive && signalStatus ? signalStatus.sensors : '—'}
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] uppercase text-slate-500 font-bold block">
                  Last Update
                </span>
                <span className="font-semibold text-slate-800 flex items-center gap-1 text-[11px]">
                  <Clock className="w-3 h-3 text-slate-400 flex-shrink-0" />
                  <span className="truncate" title={unoLastUpdateLabel}>
                    {unoLastUpdateLabel}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live 4-Channel IR Sensor Status */}
      <RawSensorsStrip />

      {/* Simulated 8-Bend Corridor Mesh Diagnostic Reference */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 uppercase font-mono tracking-wider">
              Corridor Mesh Sensor Reference (B1–B8)
            </h2>
            <SourceBadge source="Simulated" />
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Digital twin corridor topology
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
          {bends.map((bend) => (
            <div
              key={bend.id}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-1"
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-slate-900">{bend.id}</span>
                <span className="text-[10px] text-slate-500">{bend.chainageMeters} m</span>
              </div>
              <span className="text-[11px] text-slate-600 truncate">{bend.name}</span>
              <span className="text-[10px] text-emerald-700 font-bold">
                Node {bend.statusLabel}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
