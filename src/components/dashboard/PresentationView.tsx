import React from 'react';
import {
  Tv2,
  X,
  Radio,
  Activity,
  AlertTriangle,
  Sliders,
  ShieldCheck,
  BrainCircuit,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import { LiveHillRoadMap } from '../map/LiveHillRoadMap';
import { KPICards } from './KPICards';
import { getStatusColor } from '../../utils/formatters';

interface PresentationViewProps {
  onExit: () => void;
}

export const PresentationView: React.FC<PresentationViewProps> = ({ onExit }) => {
  const {
    entrySignal,
    exitSignal,
    alerts,
    activeScenario,
    triggerScenario,
    emergencyModeActive,
    systemHealth,
    trafficStats,
  } = useSimulation();

  const activeAlerts = alerts.filter((a) => a.status === 'active');

  return (
    <div className="flex-1 p-4 md:p-6 flex flex-col gap-4 bg-[#050913] select-none">
      {/* Presentation Top HUD */}
      <div className="flex items-center justify-between px-4 py-3 rounded-xl glass-panel border border-cyan-800/60 bg-slate-900/90 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-600 flex items-center justify-center text-white shadow-lg shadow-cyan-900/50">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-widest text-white font-mono-num">
                SAFEBEND
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-700 font-bold uppercase">
                Project Presentation HUD
              </span>
            </div>
            <p className="text-xs text-slate-400">
              IoT & AI-Based Hill-Road Accident Prevention and Adaptive Traffic Management System
            </p>
          </div>
        </div>

        {/* Quick Scenario Buttons for Live Demo */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-slate-400 font-bold mr-1 hidden lg:inline">SCENARIOS:</span>
          {(
            [
              { id: 'NORMAL', label: 'Normal Flow', activeCls: 'bg-emerald-600 text-white shadow' },
              { id: 'MEDIUM_FLOW', label: 'Medium', activeCls: 'bg-blue-600 text-white shadow' },
              { id: 'HIGH_FLOW', label: 'High', activeCls: 'bg-amber-600 text-white shadow' },
              { id: 'CONGESTED_FLOW', label: 'Congested', activeCls: 'bg-orange-600 text-white shadow' },
              { id: 'ACCIDENT', label: 'Accident', activeCls: 'bg-red-600 text-white shadow animate-pulse' },
              { id: 'VEHICLE_STOPPAGE', label: 'Stoppage', activeCls: 'bg-rose-600 text-white shadow' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => triggerScenario(item.id)}
              className={`px-2.5 py-1 rounded text-xs font-bold transition ${
                activeScenario === item.id
                  ? item.activeCls
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}

          <div className="w-[1px] h-6 bg-slate-700 mx-1" />

          {/* Exit Presentation */}
          <button
            onClick={onExit}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition"
          >
            <X className="w-4 h-4" />
            <span>Exit HUD</span>
          </button>
        </div>
      </div>

      {/* Emergency Alert Banner if Active */}
      {emergencyModeActive && (
        <div className="p-3 rounded-xl bg-red-950 border-2 border-red-500 shadow-2xl flex items-center justify-between text-white animate-pulse">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-lg bg-red-600 text-white font-bold text-xs uppercase">
              EMERGENCY
            </span>
            <span className="font-bold text-sm tracking-wide">
              CRITICAL INCIDENT DETECTED AT BEND 4 — ENTRY & EXIT SIGNALS LOCKED TO RED
            </span>
          </div>
          <span className="text-xs font-mono bg-black/60 px-3 py-1 rounded border border-red-500/40">
            Sensor Fusion: IR + Accel (2.8g) + Vibe (82)
          </span>
        </div>
      )}

      {/* KPI Cards Row */}
      <KPICards />

      {/* Main Grid: Large Map (65%) + Right Control Telemetry (35%) */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 flex-1">
        {/* Large Hill Road Interactive Map */}
        <div className="xl:col-span-2 flex flex-col">
          <LiveHillRoadMap heightClass="h-[560px]" />
        </div>

        {/* Right Telemetry Column */}
        <div className="flex flex-col gap-4">
          {/* Signal Control State (Road-End ESP32 Units) */}
          <div className="p-4 rounded-xl glass-panel border border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold uppercase text-slate-300 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                Adaptive Traffic Signals (Road-End ESP32)
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono">
                {entrySignal.mode.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 my-3">
              {/* Entry Signal */}
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-col items-center text-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase">ENTRY ESP32</span>
                <span className="text-[11px] text-slate-400">Uphill Ingress</span>
                <div
                  className={`w-12 h-12 rounded-full my-2 flex items-center justify-center font-bold text-lg text-white shadow-xl ${
                    entrySignal.state === 'green'
                      ? 'bg-emerald-500 signal-green-glow'
                      : 'bg-red-500 signal-red-glow'
                  }`}
                >
                  {entrySignal.remainingSeconds}s
                </div>
                <span className="text-xs font-bold uppercase font-mono text-white">
                  {entrySignal.state}
                </span>
              </div>

              {/* Exit Signal */}
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 flex flex-col items-center text-center">
                <span className="text-[10px] text-slate-400 font-bold uppercase">EXIT ESP32</span>
                <span className="text-[11px] text-slate-400">Downhill Egress</span>
                <div
                  className={`w-12 h-12 rounded-full my-2 flex items-center justify-center font-bold text-lg text-white shadow-xl ${
                    exitSignal.state === 'green'
                      ? 'bg-emerald-500 signal-green-glow'
                      : 'bg-red-500 signal-red-glow'
                  }`}
                >
                  {exitSignal.remainingSeconds}s
                </div>
                <span className="text-xs font-bold uppercase font-mono text-white">
                  {exitSignal.state}
                </span>
              </div>
            </div>

            <div className="p-2 rounded bg-slate-950 text-[11px] text-slate-400 flex items-center justify-between">
              <span>Direction Balance:</span>
              <span className="font-mono text-cyan-300 font-bold">
                Uphill {trafficStats.uphillPercentage}% / Downhill {trafficStats.downhillPercentage}%
              </span>
            </div>
          </div>

          {/* Active Alerts List */}
          <div className="p-4 rounded-xl glass-panel border border-slate-800 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-bold uppercase text-slate-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Active Alerts & Incidents
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {activeAlerts.length} reported
              </span>
            </div>

            <div className="my-2 space-y-2 max-h-48 overflow-y-auto pr-1">
              {activeAlerts.map((a) => (
                <div
                  key={a.id}
                  className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-white block">{a.bendName}</span>
                    <span className="text-[11px] text-slate-400">{a.title}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      getStatusColor(a.severity).bg
                    } ${getStatusColor(a.severity).text}`}
                  >
                    {a.severity}
                  </span>
                </div>
              ))}
            </div>

            {/* AI Prediction Quick Snapshot */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-cyan-300 font-bold">
                <BrainCircuit className="w-4 h-4" />
                <span>AI XGBoost Forecast:</span>
              </div>
              <span className="text-slate-300 font-medium text-[11px]">
                Congestion predicted in 18 min
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
