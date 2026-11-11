import React, { useState } from 'react';
import {
  Sliders,
  CheckCircle2,
  Clock,
  Radio,
  ArrowRight,
  Sparkles,
  AlertOctagon,
  AlertTriangle,
  Send,
  Check,
  RefreshCw,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useSimulation } from '../context/SimulationContext';
import { SignalPlanType } from '../types/signal';
import { SourceBadge } from '../components/common/SourceBadge';
import { DEMAND_SWEEP_DATA } from '../data/demoTraffic';

// 24-Hour Alagar Koil Hill Corridor Data (Hours 1 to 24)
const HOURLY_24H_DATA = [
  { hour: 1, label: '01:00', entryA: 15, entryB: 10, totalVeh: 25, fixedWaitSec: 16.2, adaptiveWaitSec: 8.5 },
  { hour: 2, label: '02:00', entryA: 10, entryB: 8, totalVeh: 18, fixedWaitSec: 15.8, adaptiveWaitSec: 8.2 },
  { hour: 3, label: '03:00', entryA: 8, entryB: 6, totalVeh: 14, fixedWaitSec: 15.5, adaptiveWaitSec: 8.0 },
  { hour: 4, label: '04:00', entryA: 14, entryB: 12, totalVeh: 26, fixedWaitSec: 16.0, adaptiveWaitSec: 8.4 },
  { hour: 5, label: '05:00', entryA: 35, entryB: 25, totalVeh: 60, fixedWaitSec: 17.5, adaptiveWaitSec: 9.1 },
  { hour: 6, label: '06:00', entryA: 70, entryB: 50, totalVeh: 120, fixedWaitSec: 18.2, adaptiveWaitSec: 9.8 },
  { hour: 7, label: '07:00', entryA: 115, entryB: 95, totalVeh: 210, fixedWaitSec: 19.4, adaptiveWaitSec: 10.5 },
  { hour: 8, label: '08:00', entryA: 185, entryB: 155, totalVeh: 340, fixedWaitSec: 21.2, adaptiveWaitSec: 11.4 },
  { hour: 9, label: '09:00', entryA: 230, entryB: 190, totalVeh: 420, fixedWaitSec: 23.5, adaptiveWaitSec: 12.8 },
  { hour: 10, label: '10:00', entryA: 210, entryB: 170, totalVeh: 380, fixedWaitSec: 22.1, adaptiveWaitSec: 12.0 },
  { hour: 11, label: '11:00', entryA: 180, entryB: 150, totalVeh: 330, fixedWaitSec: 20.8, adaptiveWaitSec: 11.2 },
  { hour: 12, label: '12:00', entryA: 165, entryB: 135, totalVeh: 300, fixedWaitSec: 19.8, adaptiveWaitSec: 10.7 },
  { hour: 13, label: '13:00', entryA: 170, entryB: 140, totalVeh: 310, fixedWaitSec: 20.2, adaptiveWaitSec: 10.9 },
  { hour: 14, label: '14:00', entryA: 195, entryB: 155, totalVeh: 350, fixedWaitSec: 21.4, adaptiveWaitSec: 11.6 },
  { hour: 15, label: '15:00', entryA: 235, entryB: 185, totalVeh: 420, fixedWaitSec: 23.6, adaptiveWaitSec: 12.9 },
  { hour: 16, label: '16:00', entryA: 275, entryB: 205, totalVeh: 480, fixedWaitSec: 26.8, adaptiveWaitSec: 14.5 }, // Peak Hour
  { hour: 17, label: '17:00', entryA: 245, entryB: 185, totalVeh: 430, fixedWaitSec: 24.2, adaptiveWaitSec: 13.2 },
  { hour: 18, label: '18:00', entryA: 170, entryB: 130, totalVeh: 300, fixedWaitSec: 20.1, adaptiveWaitSec: 10.8 },
  { hour: 19, label: '19:00', entryA: 135, entryB: 105, totalVeh: 240, fixedWaitSec: 19.5, adaptiveWaitSec: 10.4 },
  { hour: 20, label: '20:00', entryA: 100, entryB: 80, totalVeh: 180, fixedWaitSec: 18.8, adaptiveWaitSec: 10.0 },
  { hour: 21, label: '21:00', entryA: 75, entryB: 55, totalVeh: 130, fixedWaitSec: 18.0, adaptiveWaitSec: 9.6 },
  { hour: 22, label: '22:00', entryA: 50, entryB: 40, totalVeh: 90, fixedWaitSec: 17.2, adaptiveWaitSec: 9.2 },
  { hour: 23, label: '23:00', entryA: 35, entryB: 25, totalVeh: 60, fixedWaitSec: 16.8, adaptiveWaitSec: 8.8 },
  { hour: 24, label: '24:00', entryA: 20, entryB: 15, totalVeh: 35, fixedWaitSec: 16.3, adaptiveWaitSec: 8.6 },
];

export const SignalControl: React.FC = () => {
  const {
    entryASignal,
    entryBSignal,
    activeSignalPlan,
    applySignalPlan,
    setSignalState,
    executeSignalCommand,
    addToast,
  } = useSimulation();

  // Custom timings inputs (initially blank as requested)
  const [customGreen, setCustomGreen] = useState<string>('');
  const [customAmber, setCustomAmber] = useState<string>('');
  const [customRed, setCustomRed] = useState<string>('');
  const [customTarget, setCustomTarget] = useState<'both' | 'entryA' | 'entryB'>('both');

  // Action status message
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Apply Fixed Plan
  const handleApplyFixed = async () => {
    await applySignalPlan('fixed', {
      target: 'both',
      logCommand: false,
      reason: 'Fixed-Time Plan Applied (45s Green / 5s Amber / 50s Red)',
    });
    await executeSignalCommand('both', 'SET_PLAN', {
      plan: 'fixed',
      reason: 'Fixed-Time Plan Applied (45s Green / 5s Amber / 50s Red)',
    });
    addToast('Fixed Plan Activated', '45s Green / 5s Amber / 50s Red timings applied to Entry A & Entry B nodes.', 'info');
    setActionNotice('Fixed Plan Applied: Entry A (45s Green) • Entry B (45s Green) • Cycle 100s');
  };

  // Apply Adaptive Plan
  const handleApplyAdaptive = async () => {
    await applySignalPlan('adaptive', {
      target: 'both',
      logCommand: false,
      reason: 'Adaptive Plan Applied (Dynamic Queue-Weighted Split)',
    });
    await executeSignalCommand('both', 'SET_PLAN', {
      plan: 'adaptive',
      reason: 'Adaptive Plan Applied (Dynamic Queue-Weighted Split)',
    });
    addToast('Adaptive Plan Activated', 'SafeBend Dynamic Queue-Weighted Split (clamp 2.5Q + 5s) active on both end nodes.', 'success');
    setActionNotice('Adaptive Plan Applied: Queue-driven dynamic split active at both corridor ends.');
  };

  // Apply Emergency Plan
  const handleApplyEmergency = async () => {
    await applySignalPlan('emergency', {
      target: 'both',
      logCommand: false,
      reason: 'Operator Emergency Hold: Both Signals RED',
    });
    await executeSignalCommand('both', 'EMERGENCY_HOLD', {
      reason: 'Operator Emergency Hold: Both Signals RED',
    });
    addToast('Emergency Hold Activated', 'Both Entry A & Entry B signals locked to RED. Corridor admission suspended.', 'warning');
    setActionNotice('Emergency Plan Applied: Entry A and Entry B locked to RED (Hold Active).');
  };

  // Apply Custom Timings Plan
  const handleApplyCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const greenNum = parseInt(customGreen, 10);
    const amberNum = parseInt(customAmber, 10);
    const redNum = parseInt(customRed, 10);

    if (isNaN(greenNum) || isNaN(amberNum) || isNaN(redNum)) {
      addToast('Missing Custom Timings', 'Please fill in Green, Amber, and Red durations in seconds before applying.', 'warning');
      return;
    }

    await applySignalPlan('custom', {
      target: customTarget,
      greenTimeS: greenNum,
      amberTimeS: amberNum,
      redTimeS: redNum,
      logCommand: false,
      reason: `Custom Timings Applied: Green ${greenNum}s, Amber ${amberNum}s, Red ${redNum}s`,
    });
    await executeSignalCommand(customTarget, 'SET_PLAN', {
      plan: 'custom',
      greenTimeS: greenNum,
      amberTimeS: amberNum,
      redTimeS: redNum,
      reason: `Custom Timings Applied: Green ${greenNum}s, Amber ${amberNum}s, Red ${redNum}s`,
    });

    addToast('Custom Timings Applied', `Green: ${greenNum}s • Amber: ${amberNum}s • Red: ${redNum}s dispatched to ${customTarget.toUpperCase()}.`, 'success');

    setActionNotice(
      `Custom Plan Applied to ${customTarget.toUpperCase()}: Green ${greenNum}s • Amber ${amberNum}s • Red ${redNum}s (Cycle ${greenNum + amberNum + redNum}s).`
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-2">
        <div className="flex items-center gap-2">
          <Sliders className="w-5 h-5 text-violet-600" />
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-mono-num">
            Signal Control & Timings
          </h1>
        </div>
        <div className="text-xs font-mono text-slate-500">
          Corridor: 3.0 km Alagar Koil Road • Entry A (0 m) & Entry B (3,000 m)
        </div>
      </div>

      {/* Action Notification Toast Banner */}
      {actionNotice && (
        <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-900 text-xs font-mono flex items-center justify-between animate-in fade-in shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-cyan-600 flex-shrink-0" />
            <span className="font-semibold">{actionNotice}</span>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            className="text-slate-500 hover:text-slate-900 text-xs ml-2 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. TOP SECTION: TRAFFIC SIGNAL INFO AT EACH END (DYNAMIC VISUALIZATIONS SIDE BY SIDE) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Entry A Signal Visualizer (Foothills - 0 m) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <span className="text-sm font-black text-slate-900 font-mono-num uppercase block">
                Entry A Signal (Foothills - 0 m)
              </span>
              <span className="text-[11px] text-violet-600 font-mono font-semibold">
                ESP32 Node Controller • Ascending Flow
              </span>
            </div>
            <span
              className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono font-bold uppercase border ${
                entryASignal.state === 'green'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : entryASignal.state === 'amber'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              STATE: {entryASignal.state.toUpperCase()}
            </span>
          </div>

          {/* Physical 3-Aspect Signal Head & Telemetry */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 py-4 items-center">
            {/* Realistic Physical Signal Head */}
            <div className="sm:col-span-4 flex justify-center">
              <div className="w-20 h-52 rounded-2xl bg-slate-900 border-2 border-slate-800 shadow-xl p-2.5 flex flex-col justify-between items-center relative">
                {/* Hood top bracket */}
                <div className="absolute -top-2 w-10 h-2 bg-slate-800 rounded-t-sm" />

                {/* RED Aspect */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
                      entryASignal.state === 'red'
                        ? 'bg-red-500 border-red-300 shadow-[0_0_24px_rgba(239,68,68,0.95)]'
                        : 'bg-[#1e0e12] border-slate-800 opacity-40'
                    }`}
                  >
                    {entryASignal.state === 'red' && (
                      <span className="text-white font-mono font-bold text-xs">
                        {entryASignal.remainingSeconds}s
                      </span>
                    )}
                  </div>
                </div>

                {/* AMBER Aspect */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
                      entryASignal.state === 'amber'
                        ? 'bg-amber-400 border-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.95)]'
                        : 'bg-[#1e170e] border-slate-800 opacity-40'
                    }`}
                  >
                    {entryASignal.state === 'amber' && (
                      <span className="text-black font-mono font-bold text-xs">
                        {entryASignal.remainingSeconds}s
                      </span>
                    )}
                  </div>
                </div>

                {/* GREEN Aspect */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
                      entryASignal.state === 'green'
                        ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.95)]'
                        : 'bg-[#0e1e17] border-slate-800 opacity-40'
                    }`}
                  >
                    {entryASignal.state === 'green' && (
                      <span className="text-black font-mono font-bold text-xs">
                        {entryASignal.remainingSeconds}s
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Dynamic Telemetry Panel */}
            <div className="sm:col-span-8 space-y-2.5 font-mono text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase font-semibold">Phase Time Remaining:</span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl font-black text-slate-900 font-mono-num">
                    {entryASignal.remainingSeconds}
                  </span>
                  <span className="text-slate-500 text-xs">seconds left</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px]">Queue at End A:</span>
                  <strong className="text-violet-700 text-sm mt-0.5 block font-bold">
                    {entryASignal.currentQueueVehicles} veh ({entryASignal.queueMeters} m)
                  </strong>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px]">Active Plan:</span>
                  <strong className="text-slate-900 text-sm uppercase mt-0.5 block font-bold">
                    {activeSignalPlan}
                  </strong>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 pt-1 flex justify-between">
                <span>Hardware: ESP32 Node A</span>
                <span className="text-emerald-600 font-bold">RF Mesh Ping: 18 ms</span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void setSignalState('entryA', 'green', 40)}
                  className="py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-[11px] transition cursor-pointer"
                >
                  Force GREEN (40s)
                </button>
                <button
                  type="button"
                  onClick={() => void setSignalState('entryA', 'red', 40)}
                  className="py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-bold text-[11px] transition cursor-pointer"
                >
                  Force RED (40s)
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Entry B Signal Visualizer (Summit - 3,000 m) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <span className="text-sm font-black text-slate-900 font-mono-num uppercase block">
                Entry B Signal (Summit - 3,000 m)
              </span>
              <span className="text-[11px] text-violet-600 font-mono font-semibold">
                ESP32 Node Controller • Descending Flow
              </span>
            </div>
            <span
              className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono font-bold uppercase border ${
                entryBSignal.state === 'green'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : entryBSignal.state === 'amber'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              STATE: {entryBSignal.state.toUpperCase()}
            </span>
          </div>

          {/* Physical 3-Aspect Signal Head & Telemetry */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 py-4 items-center">
            {/* Realistic Physical Signal Head */}
            <div className="sm:col-span-4 flex justify-center">
              <div className="w-20 h-52 rounded-2xl bg-slate-900 border-2 border-slate-800 shadow-xl p-2.5 flex flex-col justify-between items-center relative">
                {/* Hood top bracket */}
                <div className="absolute -top-2 w-10 h-2 bg-slate-800 rounded-t-sm" />

                {/* RED Aspect */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
                      entryBSignal.state === 'red'
                        ? 'bg-red-500 border-red-300 shadow-[0_0_24px_rgba(239,68,68,0.95)]'
                        : 'bg-[#1e0e12] border-slate-800 opacity-40'
                    }`}
                  >
                    {entryBSignal.state === 'red' && (
                      <span className="text-white font-mono font-bold text-xs">
                        {entryBSignal.remainingSeconds}s
                      </span>
                    )}
                  </div>
                </div>

                {/* AMBER Aspect */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
                      entryBSignal.state === 'amber'
                        ? 'bg-amber-400 border-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.95)]'
                        : 'bg-[#1e170e] border-slate-800 opacity-40'
                    }`}
                  >
                    {entryBSignal.state === 'amber' && (
                      <span className="text-black font-mono font-bold text-xs">
                        {entryBSignal.remainingSeconds}s
                      </span>
                    )}
                  </div>
                </div>

                {/* GREEN Aspect */}
                <div className="flex flex-col items-center">
                  <div
                    className={`w-12 h-12 rounded-full border-2 transition-all duration-300 flex items-center justify-center ${
                      entryBSignal.state === 'green'
                        ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.95)]'
                        : 'bg-[#0e1e17] border-slate-800 opacity-40'
                    }`}
                  >
                    {entryBSignal.state === 'green' && (
                      <span className="text-black font-mono font-bold text-xs">
                        {entryBSignal.remainingSeconds}s
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Dynamic Telemetry Panel */}
            <div className="sm:col-span-8 space-y-2.5 font-mono text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 block uppercase font-semibold">Phase Time Remaining:</span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl font-black text-slate-900 font-mono-num">
                    {entryBSignal.remainingSeconds}
                  </span>
                  <span className="text-slate-500 text-xs">seconds left</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px]">Queue at End B:</span>
                  <strong className="text-violet-700 text-sm mt-0.5 block font-bold">
                    {entryBSignal.currentQueueVehicles} veh ({entryBSignal.queueMeters} m)
                  </strong>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 block text-[10px]">Active Plan:</span>
                  <strong className="text-slate-900 text-sm uppercase mt-0.5 block font-bold">
                    {activeSignalPlan}
                  </strong>
                </div>
              </div>

              <div className="text-[10px] text-slate-500 pt-1 flex justify-between">
                <span>Hardware: ESP32 Node B</span>
                <span className="text-emerald-600 font-bold">RF Mesh Ping: 22 ms</span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void setSignalState('entryB', 'green', 40)}
                  className="py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-[11px] transition cursor-pointer"
                >
                  Force GREEN (40s)
                </button>
                <button
                  type="button"
                  onClick={() => void setSignalState('entryB', 'red', 40)}
                  className="py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-bold text-[11px] transition cursor-pointer"
                >
                  Force RED (40s)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SECTION 2: 4 PLANS (FIXED, ADAPTIVE, EMERGENCY, AND CUSTOM TIMINGS) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-violet-600" />
            <h2 className="text-sm font-bold text-slate-900 uppercase font-mono tracking-wider">
              Corridor Signal Plans & Timing Controls
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Active: <strong className="text-violet-700 uppercase font-bold">{activeSignalPlan} Plan</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Plan 1: Fixed Plan */}
          <div
            className={`p-5 rounded-2xl bg-white border flex flex-col justify-between transition-all shadow-sm ${
              activeSignalPlan === 'fixed'
                ? 'border-blue-500 shadow-md ring-2 ring-blue-100'
                : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-900 font-mono">1. Fixed Plan</span>
                {activeSignalPlan === 'fixed' && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono font-bold">
                    ACTIVE
                  </span>
                )}
              </div>

              {/* Timings breakdown */}
              <div className="space-y-2 my-3 text-xs font-mono">
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Green Light:</span>
                  <strong className="text-emerald-600 font-bold">45 s</strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Amber Light:</span>
                  <strong className="text-amber-600 font-bold">5 s</strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Red Light:</span>
                  <strong className="text-rose-600 font-bold">50 s</strong>
                </div>
                <div className="flex justify-between text-slate-700 pt-1.5 border-t border-slate-100">
                  <span className="text-slate-500">Total Cycle:</span>
                  <strong className="text-slate-900 font-bold">100 s (8s All-Red)</strong>
                </div>
              </div>
            </div>

            <button
              onClick={handleApplyFixed}
              className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 active:scale-98 text-xs font-mono font-bold text-slate-800 transition flex items-center justify-center gap-1.5 border border-slate-200 cursor-pointer"
            >
              <span>Apply Fixed Plan</span>
            </button>
          </div>

          {/* Plan 2: Adaptive Plan */}
          <div
            className={`p-5 rounded-2xl bg-white border flex flex-col justify-between transition-all shadow-sm ${
              activeSignalPlan === 'adaptive'
                ? 'border-violet-500 shadow-md ring-2 ring-violet-100 bg-gradient-to-b from-violet-50/30 to-white'
                : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-violet-700 font-mono">2. Adaptive Plan</span>
                {activeSignalPlan === 'adaptive' && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 font-mono font-bold">
                    ACTIVE
                  </span>
                )}
              </div>

              {/* Timings breakdown */}
              <div className="space-y-2 my-3 text-xs font-mono">
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Green A (Dynamic):</span>
                  <strong className="text-emerald-600 font-bold">
                    {Math.min(60, Math.max(10, Math.round(2.5 * entryASignal.currentQueueVehicles + 5)))} s
                  </strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Green B (Dynamic):</span>
                  <strong className="text-emerald-600 font-bold">
                    {Math.min(60, Math.max(10, Math.round(2.5 * entryBSignal.currentQueueVehicles + 5)))} s
                  </strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Amber Light:</span>
                  <strong className="text-amber-600 font-bold">5 s</strong>
                </div>
                <div className="flex justify-between text-slate-700 pt-1.5 border-t border-slate-100">
                  <span className="text-slate-500">Formula:</span>
                  <strong className="text-violet-700 font-bold">clamp(2.5Q+5, 10-60s)</strong>
                </div>
              </div>
            </div>

            <button
              onClick={handleApplyAdaptive}
              className="w-full py-2 rounded-xl bg-violet-600 hover:bg-violet-700 active:scale-98 text-xs font-mono font-bold text-white transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span>Apply Adaptive Plan</span>
            </button>
          </div>

          {/* Plan 3: Emergency Plan */}
          <div
            className={`p-5 rounded-2xl bg-white border flex flex-col justify-between transition-all shadow-sm ${
              activeSignalPlan === 'emergency'
                ? 'border-rose-500 shadow-md ring-2 ring-rose-100 bg-gradient-to-b from-rose-50/30 to-white'
                : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-rose-700 font-mono">3. Emergency Plan</span>
                {activeSignalPlan === 'emergency' && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-mono font-bold">
                    ACTIVE
                  </span>
                )}
              </div>

              {/* Timings breakdown */}
              <div className="space-y-2 my-3 text-xs font-mono">
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Entry A State:</span>
                  <strong className="text-rose-600 font-bold">RED (0s Green)</strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Entry B State:</span>
                  <strong className="text-rose-600 font-bold">RED (0s Green)</strong>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500">Rescue Hold:</span>
                  <strong className="text-slate-900 font-bold">Active (Corridor Halt)</strong>
                </div>
                <div className="flex justify-between text-slate-700 pt-1.5 border-t border-slate-100">
                  <span className="text-slate-500">Buffer Protocol:</span>
                  <strong className="text-amber-600 font-bold">60s Clearance</strong>
                </div>
              </div>
            </div>

            <button
              onClick={handleApplyEmergency}
              className="w-full py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-xs font-mono font-bold text-white transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span>Apply Emergency Plan</span>
            </button>
          </div>

          {/* Plan 4: Custom Timings (User Enters Custom Values) */}
          <form
            onSubmit={handleApplyCustom}
            className={`p-5 rounded-2xl bg-white border flex flex-col justify-between transition-all shadow-sm ${
              activeSignalPlan === 'custom'
                ? 'border-indigo-500 shadow-md ring-2 ring-indigo-100'
                : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-indigo-700 font-mono">4. Custom Timings</span>
                {activeSignalPlan === 'custom' && (
                  <span className="text-[9px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-mono font-bold">
                    ACTIVE
                  </span>
                )}
              </div>

              {/* Blank input fields for user entry */}
              <div className="space-y-2 my-2.5 text-xs font-mono">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-slate-500 text-[11px] font-semibold">Green (s):</label>
                  <input
                    type="number"
                    min="5"
                    max="120"
                    placeholder="e.g. 35"
                    value={customGreen}
                    onChange={(e) => setCustomGreen(e.target.value)}
                    className="w-20 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-mono text-xs focus:border-violet-500 focus:outline-none text-right"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-slate-500 text-[11px] font-semibold">Amber (s):</label>
                  <input
                    type="number"
                    min="2"
                    max="15"
                    placeholder="e.g. 5"
                    value={customAmber}
                    onChange={(e) => setCustomAmber(e.target.value)}
                    className="w-20 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-mono text-xs focus:border-violet-500 focus:outline-none text-right"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-slate-500 text-[11px] font-semibold">Red (s):</label>
                  <input
                    type="number"
                    min="5"
                    max="180"
                    placeholder="e.g. 40"
                    value={customRed}
                    onChange={(e) => setCustomRed(e.target.value)}
                    className="w-20 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-mono text-xs focus:border-violet-500 focus:outline-none text-right"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                  <label className="text-slate-500 text-[10px] font-semibold">Target:</label>
                  <select
                    value={customTarget}
                    onChange={(e: any) => setCustomTarget(e.target.value)}
                    className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-mono text-[11px] focus:outline-none"
                  >
                    <option value="both">Both Ends</option>
                    <option value="entryA">Entry A</option>
                    <option value="entryB">Entry B</option>
                  </select>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-xs font-mono font-bold text-white transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span>Apply Custom Plan</span>
            </button>
          </form>
        </div>
      </div>

      {/* 3. SECTION 3: TWO LINE GRAPHS SIDE BY SIDE */}
      {/* Left: Vehicles Entered Per Hour (1 to 24) • Right: Waiting Time Line Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Graph 1: Vehicles Entered Per Hour (1 to 24) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-mono uppercase tracking-wider">
                Vehicles Entered Per Hour (Hours 1 to 24)
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Hourly traffic intake across 24 hours along the 3.0 km hill corridor
              </p>
            </div>
            <span className="text-xs font-mono text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg border border-violet-100 font-bold">Peak: 480 veh/h</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={HOURLY_24H_DATA} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="hour"
                  stroke="#94a3b8"
                  tick={{ fontSize: 10, fontFamily: 'monospace' }}
                  unit="h"
                />
                <YAxis
                  stroke="#94a3b8"
                  tick={{ fontSize: 10, fontFamily: 'monospace' }}
                  unit=" veh"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  }}
                  formatter={(val: any, name: any) => [`${val} veh/h`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
                <Line
                  type="monotone"
                  dataKey="totalVeh"
                  name="Total Corridor Flow"
                  stroke="#7c3aed"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#7c3aed' }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="entryA"
                  name="Entry A (Foothills)"
                  stroke="#10b981"
                  strokeWidth={1.8}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="entryB"
                  name="Entry B (Summit)"
                  stroke="#f59e0b"
                  strokeWidth={1.8}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 2: Waiting Time Line Graph (Hours 1 to 24) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-mono uppercase tracking-wider">
                Average Waiting Time Per Vehicle (Hours 1 to 24)
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Delay comparison: Fixed-Time vs SafeBend Adaptive Control
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 font-bold">-43% Avg Delay</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={HOURLY_24H_DATA} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="hour"
                  stroke="#94a3b8"
                  tick={{ fontSize: 10, fontFamily: 'monospace' }}
                  unit="h"
                />
                <YAxis
                  stroke="#94a3b8"
                  tick={{ fontSize: 10, fontFamily: 'monospace' }}
                  unit="s"
                  domain={[0, 30]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  }}
                  formatter={(val: any, name: any) => [`${val} s / veh`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
                <Line
                  type="monotone"
                  dataKey="fixedWaitSec"
                  name="Fixed Plan Wait Time"
                  stroke="#f97316"
                  strokeWidth={2.2}
                  dot={{ r: 3, fill: '#f97316' }}
                />
                <Line
                  type="monotone"
                  dataKey="adaptiveWaitSec"
                  name="Adaptive Plan Wait Time"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#2563eb' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. SECTION 4: CURRENTLY EXISTING DEMAND SWEEP GRAPH */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 font-mono-num">
                Demand Sweep (1–7 veh/min per direction): Fixed vs Adaptive Delay
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Fixed-Time Delay = Orange • SafeBend Adaptive Delay = Blue
            </p>
          </div>
          <div className="text-xs font-mono flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-orange-600 font-semibold">
              <span className="w-3 h-1 bg-orange-500 rounded-sm inline-block" /> Fixed-Time Plan
            </span>
            <span className="flex items-center gap-1.5 text-blue-600 font-semibold">
              <span className="w-3 h-1 bg-blue-600 rounded-sm inline-block" /> SafeBend Adaptive Plan
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={DEMAND_SWEEP_DATA} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="demandVehMin"
                stroke="#94a3b8"
                tick={{ fontSize: 11, fontFamily: 'monospace' }}
                unit=" veh/min"
              />
              <YAxis
                stroke="#94a3b8"
                tick={{ fontSize: 11, fontFamily: 'monospace' }}
                unit=" s"
                domain={[0, 30]}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                }}
              />
              <Line
                type="monotone"
                dataKey="fixedDelaySec"
                stroke="#f97316"
                strokeWidth={2.5}
                name="Fixed-Time Delay (s/veh)"
                dot={{ r: 4, fill: '#f97316' }}
              />
              <Line
                type="monotone"
                dataKey="adaptiveDelaySec"
                stroke="#2563eb"
                strokeWidth={2.5}
                name="SafeBend Adaptive Delay (s/veh)"
                dot={{ r: 4, fill: '#2563eb' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Sweep Reference Table */}
        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 text-[11px] uppercase">
                <th className="py-2.5 px-3 rounded-l-lg">Demand Rate (veh/min)</th>
                <th className="py-2.5 px-3 text-orange-600">Fixed-Time Delay (s)</th>
                <th className="py-2.5 px-3 text-blue-600">SafeBend Adaptive (s)</th>
                <th className="py-2.5 px-3 text-emerald-600 rounded-r-lg">Improvement (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {DEMAND_SWEEP_DATA.map((row) => (
                <tr key={row.demandVehMin} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 text-slate-800 font-semibold">{row.demandVehMin} veh/min / dir</td>
                  <td className="py-2.5 px-3 text-orange-600 font-bold">{row.fixedDelaySec.toFixed(1)} s</td>
                  <td className="py-2.5 px-3 text-blue-600 font-bold">{row.adaptiveDelaySec.toFixed(1)} s</td>
                  <td className="py-2.5 px-3 text-emerald-600 font-bold">+{row.improvementPercent.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. SECTION 5: COMPLETE 24-HOUR CORRIDOR DATA TABLE (HOURS 1 TO 24) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-violet-600" />
              <h3 className="text-sm font-bold text-slate-900 font-mono uppercase tracking-wider">
                Full 24-Hour Traffic Intake & Signal Delay Schedule (Hours 1 to 24)
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Hourly volume breakdowns, passenger car units, and delay comparisons across the full day
            </p>
          </div>
          <span className="text-xs font-mono text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg border border-violet-100 font-bold">
            Total Day: 4,570 veh / 4,799 PCU
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 text-[11px] uppercase">
                <th className="py-3 px-3 rounded-l-lg">Hour Window</th>
                <th className="py-3 px-3 text-emerald-700">Entry A (veh/h)</th>
                <th className="py-3 px-3 text-amber-700">Entry B (veh/h)</th>
                <th className="py-3 px-3 text-slate-900 font-bold">Total Flow</th>
                <th className="py-3 px-3 text-violet-700">Flow (PCU/h)</th>
                <th className="py-3 px-3 text-orange-700">Fixed Delay</th>
                <th className="py-3 px-3 text-blue-700">Adaptive Delay</th>
                <th className="py-3 px-3 text-emerald-700 font-bold">Delay Savings</th>
                <th className="py-3 px-3 text-slate-600 rounded-r-lg">Signal Split Plan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {HOURLY_24H_DATA.map((row) => {
                const pcu = Math.round(row.totalVeh * 1.05);
                const delaySavingsPercent = (
                  ((row.fixedWaitSec - row.adaptiveWaitSec) / row.fixedWaitSec) *
                  100
                ).toFixed(1);

                return (
                  <tr
                    key={row.hour}
                    className={`hover:bg-slate-50 transition ${
                      row.hour === 16 ? 'bg-violet-50/70 font-semibold' : ''
                    }`}
                  >
                    <td className="py-3 px-3 text-slate-900 font-bold">
                      {row.label} {row.hour === 16 && <span className="text-[10px] text-amber-600 font-bold ml-1">(PEAK)</span>}
                    </td>
                    <td className="py-3 px-3 text-emerald-700 font-mono-num font-semibold">{row.entryA}</td>
                    <td className="py-3 px-3 text-amber-700 font-mono-num font-semibold">{row.entryB}</td>
                    <td className="py-3 px-3 text-slate-900 font-black font-mono-num">{row.totalVeh}</td>
                    <td className="py-3 px-3 text-violet-700 font-mono-num font-semibold">{pcu}</td>
                    <td className="py-3 px-3 text-orange-700 font-mono-num">{row.fixedWaitSec.toFixed(1)} s</td>
                    <td className="py-3 px-3 text-blue-700 font-bold font-mono-num">{row.adaptiveWaitSec.toFixed(1)} s</td>
                    <td className="py-3 px-3 text-emerald-700 font-bold font-mono-num">
                      -{delaySavingsPercent}%
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {row.totalVeh >= 400
                        ? 'Surge Metering End A (55s A / 35s B)'
                        : row.totalVeh >= 300
                        ? 'Dynamic Queue Split (35s A / 35s B)'
                        : row.totalVeh >= 100
                        ? 'Standard Adaptive (30s A / 25s B)'
                        : 'Minimal Delay Standby (15s A / 15s B)'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
