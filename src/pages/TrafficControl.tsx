import React, { useState } from 'react';
import {
  Sliders,
  AlertTriangle,
  PlayCircle,
  StopCircle,
  RotateCcw,
  CheckCircle2,
  Clock,
  Radio,
  ArrowUpRight,
  ArrowDownRight,
  ShieldAlert,
  Info,
  RadioTower,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';

export const TrafficControl: React.FC = () => {
  const {
    entrySignal,
    exitSignal,
    trafficStats,
    signalRecommendation,
    applySignalRecommendation,
    activateEmergencyStop,
    resumeNormalTraffic,
    manualToggleSignal,
    emergencyModeActive,
  } = useSimulation();

  // Confirmation modal state
  const [confirmAction, setConfirmAction] = useState<{
    type: 'emergency_stop' | 'apply_recommendation' | 'resume_normal' | 'manual_entry' | 'manual_exit';
    title: string;
    message: string;
  } | null>(null);

  const handleExecuteConfirmedAction = () => {
    if (!confirmAction) return;

    switch (confirmAction.type) {
      case 'emergency_stop':
        activateEmergencyStop();
        break;
      case 'apply_recommendation':
        applySignalRecommendation();
        break;
      case 'resume_normal':
        resumeNormalTraffic();
        break;
      case 'manual_entry':
        manualToggleSignal('entry');
        break;
      case 'manual_exit':
        manualToggleSignal('exit');
        break;
    }
    setConfirmAction(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono-num tracking-wide">
              Adaptive Traffic Signal Management
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Actuation control for road-end ESP32 units: Entrance Gate (Km 0.0) and Exit Gate (Km 14.8)
          </p>
        </div>

        {/* Demo Disclaimer */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-cyan-950/70 border border-cyan-800 text-cyan-300 text-xs font-mono">
          <Info className="w-3.5 h-3.5" />
          <span>SIMULATED HARDWARE ACTUATION</span>
        </div>
      </div>

      {/* Hardware Logic Clarification Box (Section 2, 23) */}
      <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-800/40 flex items-start gap-3 text-xs text-slate-300">
        <RadioTower className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-white block">ADAPTIVE SIGNAL ARCHITECTURE:</span>
          <span>
            ESP32 microcontrollers are installed solely at the <strong>Road Entrance</strong> (before Bend 1) and <strong>Road Exit</strong> (after Bend 8). Intermediate bends B1–B8 utilize low-power sensing nodes. Downstream sensor fusion computes asymmetric bottleneck metrics and relays signal timing adjustments to the entrance/exit ESP32 units.
          </span>
        </div>
      </div>

      {/* Main Signal Display Cards (Section 21) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* ENTRY TRAFFIC SIGNAL (ESP32) */}
        <div className="p-5 rounded-xl glass-panel border border-slate-800 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-mono text-cyan-400 uppercase font-bold">
                NODE: ENTRY ESP32 (BEFORE BEND 1)
              </span>
              <h3 className="font-black text-white text-base tracking-wide">
                ENTRY TRAFFIC SIGNAL
              </h3>
            </div>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-mono uppercase font-bold ${
                entrySignal.mode === 'emergency'
                  ? 'bg-red-950 text-red-400 border border-red-800'
                  : 'bg-cyan-950 text-cyan-300 border border-cyan-800'
              }`}
            >
              Mode: {entrySignal.mode}
            </span>
          </div>

          {/* Traffic Signal Aspect Display */}
          <div className="flex items-center justify-around py-3">
            {/* Visual Signal Housing */}
            <div className="w-24 p-3 rounded-2xl bg-black/90 border-2 border-slate-700 flex flex-col items-center gap-3 shadow-2xl">
              {/* Red Light */}
              <div
                className={`w-14 h-14 rounded-full border border-black/40 transition-all duration-300 ${
                  entrySignal.state === 'red'
                    ? 'bg-red-500 signal-red-glow shadow-red-500/80'
                    : 'bg-red-950/40 opacity-30'
                }`}
              />
              {/* Amber Light */}
              <div
                className={`w-14 h-14 rounded-full border border-black/40 transition-all duration-300 ${
                  entrySignal.state === 'amber'
                    ? 'bg-amber-400 signal-amber-glow shadow-amber-400/80'
                    : 'bg-amber-950/40 opacity-30'
                }`}
              />
              {/* Green Light */}
              <div
                className={`w-14 h-14 rounded-full border border-black/40 transition-all duration-300 ${
                  entrySignal.state === 'green'
                    ? 'bg-emerald-400 signal-green-glow shadow-emerald-400/80'
                    : 'bg-emerald-950/40 opacity-30'
                }`}
              />
            </div>

            {/* Countdown Timer & Telemetry */}
            <div className="space-y-3 font-mono">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Current Phase:</span>
                <span className="text-xl font-black text-white uppercase">{entrySignal.state}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Phase Timer:</span>
                <span className="text-2xl font-black text-cyan-300">
                  {entrySignal.remainingSeconds} sec
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                <span>Ingress Flow: {entrySignal.flowRateVehMin} veh/min</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">Direction: UPHILL ASCENT</span>
            <button
              onClick={() =>
                setConfirmAction({
                  type: 'manual_entry',
                  title: 'Confirm Manual Entry Signal Toggle',
                  message:
                    'Are you sure you want to manually toggle the Entry ESP32 signal? This temporarily suspends adaptive AI cycle timing.',
                })
              }
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition"
            >
              Toggle Manual Aspect
            </button>
          </div>
        </div>

        {/* EXIT TRAFFIC SIGNAL (ESP32) */}
        <div className="p-5 rounded-xl glass-panel border border-slate-800 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <span className="text-[10px] font-mono text-cyan-400 uppercase font-bold">
                NODE: EXIT ESP32 (AFTER BEND 8)
              </span>
              <h3 className="font-black text-white text-base tracking-wide">
                EXIT TRAFFIC SIGNAL
              </h3>
            </div>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-mono uppercase font-bold ${
                exitSignal.mode === 'emergency'
                  ? 'bg-red-950 text-red-400 border border-red-800'
                  : 'bg-cyan-950 text-cyan-300 border border-cyan-800'
              }`}
            >
              Mode: {exitSignal.mode}
            </span>
          </div>

          {/* Traffic Signal Aspect Display */}
          <div className="flex items-center justify-around py-3">
            {/* Visual Signal Housing */}
            <div className="w-24 p-3 rounded-2xl bg-black/90 border-2 border-slate-700 flex flex-col items-center gap-3 shadow-2xl">
              {/* Red Light */}
              <div
                className={`w-14 h-14 rounded-full border border-black/40 transition-all duration-300 ${
                  exitSignal.state === 'red'
                    ? 'bg-red-500 signal-red-glow shadow-red-500/80'
                    : 'bg-red-950/40 opacity-30'
                }`}
              />
              {/* Amber Light */}
              <div
                className={`w-14 h-14 rounded-full border border-black/40 transition-all duration-300 ${
                  exitSignal.state === 'amber'
                    ? 'bg-amber-400 signal-amber-glow shadow-amber-400/80'
                    : 'bg-amber-950/40 opacity-30'
                }`}
              />
              {/* Green Light */}
              <div
                className={`w-14 h-14 rounded-full border border-black/40 transition-all duration-300 ${
                  exitSignal.state === 'green'
                    ? 'bg-emerald-400 signal-green-glow shadow-emerald-400/80'
                    : 'bg-emerald-950/40 opacity-30'
                }`}
              />
            </div>

            {/* Countdown Timer & Telemetry */}
            <div className="space-y-3 font-mono">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Current Phase:</span>
                <span className="text-xl font-black text-white uppercase">{exitSignal.state}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-500 block uppercase">Phase Timer:</span>
                <span className="text-2xl font-black text-cyan-300">
                  {exitSignal.remainingSeconds} sec
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                <span>Egress Flow: {exitSignal.flowRateVehMin} veh/min</span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">Direction: DOWNHILL DESCENT</span>
            <button
              onClick={() =>
                setConfirmAction({
                  type: 'manual_exit',
                  title: 'Confirm Manual Exit Signal Toggle',
                  message:
                    'Are you sure you want to manually toggle the Exit ESP32 signal? This temporarily suspends adaptive AI cycle timing.',
                })
              }
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition"
            >
              Toggle Manual Aspect
            </button>
          </div>
        </div>
      </div>

      {/* Direction & Adaptive Recommendation Panel (Section 21) */}
      <div className="p-5 rounded-xl glass-panel border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-white text-sm uppercase tracking-wide">
              Adaptive Traffic Recommendation Engine
            </h3>
          </div>
          <div className="text-xs font-mono text-slate-400">
            Current Direction Balance: Uphill {trafficStats.uphillPercentage}% • Downhill{' '}
            {trafficStats.downhillPercentage}%
          </div>
        </div>

        {/* Recommendation Content */}
        <div className="p-4 rounded-lg bg-gradient-to-r from-cyan-950/40 via-blue-950/40 to-slate-900 border border-cyan-800/60">
          <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs uppercase mb-1">
            <Info className="w-4 h-4 text-cyan-400" />
            <span>AI Recommendation:</span>
          </div>
          <h4 className="text-base sm:text-lg font-black text-white font-mono">
            {signalRecommendation.recommendation}
          </h4>
          <p className="text-xs text-slate-300 mt-1">{signalRecommendation.reason}</p>
        </div>

        {/* Global Control Action Buttons (Section 21) */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {/* Apply Recommendation */}
          <button
            onClick={() =>
              setConfirmAction({
                type: 'apply_recommendation',
                title: 'Apply Adaptive Recommendation',
                message:
                  'Are you sure you want to apply the adaptive hold to the uphill entrance signal? This will meter inbound flow for 15 seconds.',
              })
            }
            className="px-4 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition shadow-md shadow-cyan-950 flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Apply Recommendation</span>
          </button>

          {/* Emergency Stop */}
          <button
            onClick={() =>
              setConfirmAction({
                type: 'emergency_stop',
                title: 'Activate Emergency Stop Protocol',
                message:
                  'CRITICAL: Are you sure you want to activate emergency traffic control? This will switch BOTH Entry and Exit signals to RED immediately and halt all ingress.',
              })
            }
            className="px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition shadow-md shadow-red-950 flex items-center gap-1.5"
          >
            <StopCircle className="w-4 h-4" />
            <span>Emergency Stop</span>
          </button>

          {/* Resume Normal Mode */}
          <button
            onClick={() =>
              setConfirmAction({
                type: 'resume_normal',
                title: 'Resume Normal Mode',
                message:
                  'Confirm resumption of standard automated adaptive signaling? All emergency holds will be released.',
              })
            }
            className="px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shadow-md shadow-emerald-950 flex items-center gap-1.5"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Resume Normal Mode</span>
          </button>

          {/* Manual Control Reset */}
          <button
            onClick={() => resumeNormalTraffic()}
            className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Sync Adaptive Timers</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal (Section 21) */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="relative w-full max-w-md rounded-xl bg-[#0d1629] border border-slate-700 shadow-2xl p-5 text-slate-100 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-lg ${
                  confirmAction.type === 'emergency_stop' ? 'bg-red-600 text-white' : 'bg-cyan-600 text-white'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-white text-base">{confirmAction.title}</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{confirmAction.message}</p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteConfirmedAction}
                className={`px-4 py-1.5 rounded-lg text-white font-bold text-xs transition shadow ${
                  confirmAction.type === 'emergency_stop'
                    ? 'bg-red-600 hover:bg-red-500 shadow-red-950'
                    : 'bg-cyan-600 hover:bg-cyan-500 shadow-cyan-950'
                }`}
              >
                Confirm & Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
