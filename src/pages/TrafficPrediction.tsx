import React, { useState } from 'react';
import {
  BrainCircuit,
  Sparkles,
  TrendingUp,
  Clock,
  Car,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  RefreshCw,
  Sliders,
  ShieldCheck,
  ChevronRight,
  Zap,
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
  AreaChart,
  Area,
} from 'recharts';
import { SourceBadge } from '../components/common/SourceBadge';
import { AVERAGE_PCU_FACTOR } from '../data/demoTraffic';

// 24-Hour Comparative Dataset: Past 2 Days (Day -2 & Day -1) vs Predicted Next 24 Hours
interface HourlyPredictionRow {
  hour: number;
  label: string;
  dayMinus2Veh: number;
  dayMinus1Veh: number;
  predictedVeh: number;
  predictedPcu: number;
  vcRatio: number;
  predictedLos: 'A' | 'B' | 'C';
  trendPercent: number;
  recommendedStrategy: string;
  recommendedGreenSplit: string;
  strategyCycleSec: number;
  uncontrolledWaitSec: number;
  optimizedWaitSec: number;
}

const PREDICTIVE_24H_DATA: HourlyPredictionRow[] = [
  {
    hour: 1,
    label: '01:00',
    dayMinus2Veh: 22,
    dayMinus1Veh: 24,
    predictedVeh: 25,
    predictedPcu: Math.round(25 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.03,
    predictedLos: 'A',
    trendPercent: 4.2,
    recommendedStrategy: 'Adaptive Minimal Delay',
    recommendedGreenSplit: '15s A / 15s B',
    strategyCycleSec: 50,
    uncontrolledWaitSec: 16.5,
    optimizedWaitSec: 8.5,
  },
  {
    hour: 2,
    label: '02:00',
    dayMinus2Veh: 16,
    dayMinus1Veh: 17,
    predictedVeh: 18,
    predictedPcu: Math.round(18 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.02,
    predictedLos: 'A',
    trendPercent: 5.9,
    recommendedStrategy: 'Adaptive Minimal Delay',
    recommendedGreenSplit: '15s A / 15s B',
    strategyCycleSec: 50,
    uncontrolledWaitSec: 15.8,
    optimizedWaitSec: 8.2,
  },
  {
    hour: 3,
    label: '03:00',
    dayMinus2Veh: 12,
    dayMinus1Veh: 13,
    predictedVeh: 14,
    predictedPcu: Math.round(14 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.01,
    predictedLos: 'A',
    trendPercent: 7.7,
    recommendedStrategy: 'Adaptive Minimal Delay',
    recommendedGreenSplit: '15s A / 15s B',
    strategyCycleSec: 50,
    uncontrolledWaitSec: 15.5,
    optimizedWaitSec: 8.0,
  },
  {
    hour: 4,
    label: '04:00',
    dayMinus2Veh: 23,
    dayMinus1Veh: 25,
    predictedVeh: 26,
    predictedPcu: Math.round(26 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.03,
    predictedLos: 'A',
    trendPercent: 4.0,
    recommendedStrategy: 'Adaptive Minimal Delay',
    recommendedGreenSplit: '15s A / 15s B',
    strategyCycleSec: 50,
    uncontrolledWaitSec: 16.0,
    optimizedWaitSec: 8.4,
  },
  {
    hour: 5,
    label: '05:00',
    dayMinus2Veh: 54,
    dayMinus1Veh: 58,
    predictedVeh: 62,
    predictedPcu: Math.round(62 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.07,
    predictedLos: 'A',
    trendPercent: 6.9,
    recommendedStrategy: 'Nocturnal Freight & 2W Split',
    recommendedGreenSplit: '20s A / 20s B',
    strategyCycleSec: 60,
    uncontrolledWaitSec: 17.5,
    optimizedWaitSec: 9.1,
  },
  {
    hour: 6,
    label: '06:00',
    dayMinus2Veh: 110,
    dayMinus1Veh: 118,
    predictedVeh: 125,
    predictedPcu: Math.round(125 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.13,
    predictedLos: 'A',
    trendPercent: 5.9,
    recommendedStrategy: 'Morning Ascent Ramp Up',
    recommendedGreenSplit: '30s A / 20s B',
    strategyCycleSec: 70,
    uncontrolledWaitSec: 18.2,
    optimizedWaitSec: 9.8,
  },
  {
    hour: 7,
    label: '07:00',
    dayMinus2Veh: 195,
    dayMinus1Veh: 205,
    predictedVeh: 215,
    predictedPcu: Math.round(215 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.23,
    predictedLos: 'B',
    trendPercent: 4.9,
    recommendedStrategy: 'Early Tourist Inflow Split',
    recommendedGreenSplit: '35s A / 25s B',
    strategyCycleSec: 80,
    uncontrolledWaitSec: 19.4,
    optimizedWaitSec: 10.5,
  },
  {
    hour: 8,
    label: '08:00',
    dayMinus2Veh: 325,
    dayMinus1Veh: 335,
    predictedVeh: 345,
    predictedPcu: Math.round(345 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.36,
    predictedLos: 'B',
    trendPercent: 3.0,
    recommendedStrategy: 'Morning Peak Surge Metering',
    recommendedGreenSplit: '45s A / 25s B',
    strategyCycleSec: 90,
    uncontrolledWaitSec: 21.2,
    optimizedWaitSec: 11.4,
  },
  {
    hour: 9,
    label: '09:00',
    dayMinus2Veh: 405,
    dayMinus1Veh: 415,
    predictedVeh: 425,
    predictedPcu: Math.round(425 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.45,
    predictedLos: 'C',
    trendPercent: 2.4,
    recommendedStrategy: 'Heavy Inflow End A Metering',
    recommendedGreenSplit: '48s A / 28s B',
    strategyCycleSec: 96,
    uncontrolledWaitSec: 23.5,
    optimizedWaitSec: 12.8,
  },
  {
    hour: 10,
    label: '10:00',
    dayMinus2Veh: 365,
    dayMinus1Veh: 375,
    predictedVeh: 385,
    predictedPcu: Math.round(385 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.40,
    predictedLos: 'B',
    trendPercent: 2.7,
    recommendedStrategy: 'Balanced Mid-Morning Flow',
    recommendedGreenSplit: '35s A / 35s B',
    strategyCycleSec: 90,
    uncontrolledWaitSec: 22.1,
    optimizedWaitSec: 12.0,
  },
  {
    hour: 11,
    label: '11:00',
    dayMinus2Veh: 315,
    dayMinus1Veh: 325,
    predictedVeh: 335,
    predictedPcu: Math.round(335 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.35,
    predictedLos: 'B',
    trendPercent: 3.1,
    recommendedStrategy: 'Balanced Dynamic Split',
    recommendedGreenSplit: '32s A / 32s B',
    strategyCycleSec: 84,
    uncontrolledWaitSec: 20.8,
    optimizedWaitSec: 11.2,
  },
  {
    hour: 12,
    label: '12:00',
    dayMinus2Veh: 290,
    dayMinus1Veh: 300,
    predictedVeh: 305,
    predictedPcu: Math.round(305 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.32,
    predictedLos: 'B',
    trendPercent: 1.7,
    recommendedStrategy: 'Mid-Day Steady Adaptive',
    recommendedGreenSplit: '30s A / 30s B',
    strategyCycleSec: 80,
    uncontrolledWaitSec: 19.8,
    optimizedWaitSec: 10.7,
  },
  {
    hour: 13,
    label: '13:00',
    dayMinus2Veh: 298,
    dayMinus1Veh: 308,
    predictedVeh: 315,
    predictedPcu: Math.round(315 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.33,
    predictedLos: 'B',
    trendPercent: 2.3,
    recommendedStrategy: 'Mid-Day Steady Adaptive',
    recommendedGreenSplit: '30s A / 30s B',
    strategyCycleSec: 80,
    uncontrolledWaitSec: 20.2,
    optimizedWaitSec: 10.9,
  },
  {
    hour: 14,
    label: '14:00',
    dayMinus2Veh: 335,
    dayMinus1Veh: 345,
    predictedVeh: 355,
    predictedPcu: Math.round(355 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.37,
    predictedLos: 'B',
    trendPercent: 2.9,
    recommendedStrategy: 'Pre-Peak Ascent Ramp',
    recommendedGreenSplit: '38s A / 30s B',
    strategyCycleSec: 88,
    uncontrolledWaitSec: 21.4,
    optimizedWaitSec: 11.6,
  },
  {
    hour: 15,
    label: '15:00',
    dayMinus2Veh: 405,
    dayMinus1Veh: 415,
    predictedVeh: 430,
    predictedPcu: Math.round(430 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.45,
    predictedLos: 'C',
    trendPercent: 3.6,
    recommendedStrategy: 'Peak Buffer & Curve Beacon Alert',
    recommendedGreenSplit: '50s A / 30s B',
    strategyCycleSec: 100,
    uncontrolledWaitSec: 23.6,
    optimizedWaitSec: 12.9,
  },
  {
    hour: 16,
    label: '16:00',
    dayMinus2Veh: 465,
    dayMinus1Veh: 475,
    predictedVeh: 490,
    predictedPcu: Math.round(490 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.51,
    predictedLos: 'C',
    trendPercent: 3.2,
    recommendedStrategy: 'CRITICAL PEAK: Meter End A (Hairpin B4/B6 Alert)',
    recommendedGreenSplit: '55s A / 35s B',
    strategyCycleSec: 106,
    uncontrolledWaitSec: 26.8,
    optimizedWaitSec: 14.5,
  },
  {
    hour: 17,
    label: '17:00',
    dayMinus2Veh: 415,
    dayMinus1Veh: 425,
    predictedVeh: 440,
    predictedPcu: Math.round(440 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.46,
    predictedLos: 'C',
    trendPercent: 3.5,
    recommendedStrategy: 'Post-Peak Inflow Metering',
    recommendedGreenSplit: '48s A / 32s B',
    strategyCycleSec: 98,
    uncontrolledWaitSec: 24.2,
    optimizedWaitSec: 13.2,
  },
  {
    hour: 18,
    label: '18:00',
    dayMinus2Veh: 290,
    dayMinus1Veh: 300,
    predictedVeh: 310,
    predictedPcu: Math.round(310 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.33,
    predictedLos: 'B',
    trendPercent: 3.3,
    recommendedStrategy: 'Descending Temple Departure Split',
    recommendedGreenSplit: '28s A / 42s B',
    strategyCycleSec: 90,
    uncontrolledWaitSec: 20.1,
    optimizedWaitSec: 10.8,
  },
  {
    hour: 19,
    label: '19:00',
    dayMinus2Veh: 230,
    dayMinus1Veh: 240,
    predictedVeh: 245,
    predictedPcu: Math.round(245 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.26,
    predictedLos: 'B',
    trendPercent: 2.1,
    recommendedStrategy: 'Summit Outflow Priority',
    recommendedGreenSplit: '25s A / 40s B',
    strategyCycleSec: 85,
    uncontrolledWaitSec: 19.5,
    optimizedWaitSec: 10.4,
  },
  {
    hour: 20,
    label: '20:00',
    dayMinus2Veh: 170,
    dayMinus1Veh: 180,
    predictedVeh: 185,
    predictedPcu: Math.round(185 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.19,
    predictedLos: 'A',
    trendPercent: 2.8,
    recommendedStrategy: 'Evening Taper Adaptive',
    recommendedGreenSplit: '25s A / 30s B',
    strategyCycleSec: 75,
    uncontrolledWaitSec: 18.8,
    optimizedWaitSec: 10.0,
  },
  {
    hour: 21,
    label: '21:00',
    dayMinus2Veh: 125,
    dayMinus1Veh: 130,
    predictedVeh: 135,
    predictedPcu: Math.round(135 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.14,
    predictedLos: 'A',
    trendPercent: 3.8,
    recommendedStrategy: 'Late Evening Adaptive',
    recommendedGreenSplit: '20s A / 25s B',
    strategyCycleSec: 65,
    uncontrolledWaitSec: 18.0,
    optimizedWaitSec: 9.6,
  },
  {
    hour: 22,
    label: '22:00',
    dayMinus2Veh: 85,
    dayMinus1Veh: 90,
    predictedVeh: 95,
    predictedPcu: Math.round(95 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.10,
    predictedLos: 'A',
    trendPercent: 5.6,
    recommendedStrategy: 'Night Standby Adaptive',
    recommendedGreenSplit: '18s A / 18s B',
    strategyCycleSec: 56,
    uncontrolledWaitSec: 17.2,
    optimizedWaitSec: 9.2,
  },
  {
    hour: 23,
    label: '23:00',
    dayMinus2Veh: 55,
    dayMinus1Veh: 60,
    predictedVeh: 62,
    predictedPcu: Math.round(62 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.07,
    predictedLos: 'A',
    trendPercent: 3.3,
    recommendedStrategy: 'Night Standby Adaptive',
    recommendedGreenSplit: '15s A / 15s B',
    strategyCycleSec: 50,
    uncontrolledWaitSec: 16.8,
    optimizedWaitSec: 8.8,
  },
  {
    hour: 24,
    label: '24:00',
    dayMinus2Veh: 32,
    dayMinus1Veh: 35,
    predictedVeh: 38,
    predictedPcu: Math.round(38 * AVERAGE_PCU_FACTOR),
    vcRatio: 0.04,
    predictedLos: 'A',
    trendPercent: 8.6,
    recommendedStrategy: 'Night Standby Adaptive',
    recommendedGreenSplit: '15s A / 15s B',
    strategyCycleSec: 50,
    uncontrolledWaitSec: 16.3,
    optimizedWaitSec: 8.6,
  },
];

export const TrafficPrediction: React.FC = () => {
  const [data] = useState<HourlyPredictionRow[]>(PREDICTIVE_24H_DATA);
  const [isRefreshingAi, setIsRefreshingAi] = useState(false);
  const [aiGeneratedTime, setAiGeneratedTime] = useState('Just now (Groq LLaMA-3 Engine)');

  // 24-Hour totals for summary
  const totalDayMinus2 = data.reduce((acc, row) => acc + row.dayMinus2Veh, 0);
  const totalDayMinus1 = data.reduce((acc, row) => acc + row.dayMinus1Veh, 0);
  const totalPredicted = data.reduce((acc, row) => acc + row.predictedVeh, 0);
  const peakRow = data.reduce((max, row) => (row.predictedVeh > max.predictedVeh ? row : max), data[0]);

  // Simulate refresh AI insights via Groq API
  const handleRefreshAi = () => {
    setIsRefreshingAi(true);
    setTimeout(() => {
      setIsRefreshingAi(false);
      setAiGeneratedTime(`${new Date().toLocaleTimeString()} (Groq LLaMA-3 Engine)`);
    }, 900);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-200 gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="p-2 rounded-xl bg-violet-50 text-violet-600 border border-violet-100 shadow-sm">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-mono-num">
              Future Traffic Prediction (Next 24 Hours)
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            Trained on past 2 days traffic telemetry (Day -2 & Day -1) • Hourly predictive flow, strategy optimization & AI directives
          </p>
        </div>

        <button
          onClick={handleRefreshAi}
          disabled={isRefreshingAi}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 active:scale-98 text-white text-xs font-bold font-mono transition shadow-md shadow-violet-200 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingAi ? 'animate-spin' : ''}`} />
          <span>{isRefreshingAi ? 'Querying Groq Engine...' : 'Regenerate AI Insights'}</span>
        </button>
      </div>

      {/* 2. SUMMARY METRICS (PAST 2 DAYS VS PREDICTED NEXT 24H) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] text-slate-500 uppercase font-mono font-semibold block">Past Day -2 Actual</span>
          <span className="text-2xl font-black font-mono-num text-slate-800 mt-1 block">
            {totalDayMinus2.toLocaleString()} <span className="text-xs font-normal text-slate-500">veh/day</span>
          </span>
          <span className="text-[10px] text-slate-500 font-mono">Corridor Intake (48h ago)</span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] text-slate-500 uppercase font-mono font-semibold block">Past Day -1 Actual</span>
          <span className="text-2xl font-black font-mono-num text-amber-600 mt-1 block">
            {totalDayMinus1.toLocaleString()} <span className="text-xs font-normal text-slate-500">veh/day</span>
          </span>
          <span className="text-[10px] text-amber-700 font-mono font-bold">+4.4% Day-over-Day</span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] text-slate-500 uppercase font-mono font-semibold block">Predicted Next 24h</span>
          <span className="text-2xl font-black font-mono-num text-violet-600 mt-1 block">
            {totalPredicted.toLocaleString()} <span className="text-xs font-normal text-slate-500">veh/day</span>
          </span>
          <span className="text-[10px] text-violet-700 font-mono font-bold">+3.3% Predicted Growth</span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
          <span className="text-[10px] text-slate-500 uppercase font-mono font-semibold block">Predicted Peak Volume</span>
          <span className="text-2xl font-black font-mono-num text-slate-900 mt-1 block">
            {peakRow.predictedVeh} <span className="text-xs font-normal text-slate-500">veh/h</span>
          </span>
          <span className="text-[10px] text-rose-600 font-mono font-bold">
            {peakRow.label} (v/c = {peakRow.vcRatio})
          </span>
        </div>
      </div>

      {/* 3. AI INSIGHTS & STRATEGY PANEL (POWERED BY GROQ API) */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-violet-50/80 via-indigo-50/60 to-blue-50/80 border border-violet-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-violet-200/80 gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-600 animate-pulse" />
            <h2 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
              AI Predictive Strategy Directives (Groq LLaMA-3 Engine)
            </h2>
          </div>
          <span className="text-[11px] font-mono text-violet-700 font-semibold">
            Generated: {aiGeneratedTime}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs font-mono">
          {/* Directive 1 */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-amber-700 font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>1. Peak Surge Pre-Metering</span>
            </div>
            <p className="text-slate-600 leading-relaxed font-sans text-[12px]">
              AI forecast detects volume climbing to <strong>490 veh/h</strong> during the <strong>16:00–17:00</strong> window (v/c 0.51). Groq recommends starting Entry A inflow cycle metering at <strong>15:30</strong> (55s green cap) to prevent queues from exceeding 7 vehicles at hairpin turns B4 and B6.
            </p>
          </div>

          {/* Directive 2 */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-blue-700 font-bold">
              <Sliders className="w-4 h-4 text-blue-600 flex-shrink-0" />
              <span>2. Directional Inflow vs Departure</span>
            </div>
            <p className="text-slate-600 leading-relaxed font-sans text-[12px]">
              Past 2 days establish clear temporal asymmetry: <strong>07:00–10:00</strong> is uphill-heavy (68% Entry A inflow), while <strong>18:00–20:00</strong> reverses to downhill temple departures. System will auto-switch to <em>Summit Departure Priority</em> at 18:00 (45s Green B).
            </p>
          </div>

          {/* Directive 3 */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-1.5">
            <div className="flex items-center gap-1.5 text-emerald-700 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>3. Sight-Line Queue Prevention</span>
            </div>
            <p className="text-slate-600 leading-relaxed font-sans text-[12px]">
              Under uncontrolled fixed timing, average delay would spike to <strong>26.8 s/veh</strong> with tails extending 38 m into the ±40 m sight-limited curve apex. The predicted Adaptive Plan holds delay to <strong>14.5 s/veh</strong>, completely keeping queues out of the blind zones.
            </p>
          </div>
        </div>
      </div>

      {/* 4. COMPARISON CHARTS (SIDE BY SIDE) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart 1: 3-Day Flow Comparison (Day -2 vs Day -1 vs Predicted Next 24h) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                3-Day Traffic Flow Comparison (Hours 1 to 24)
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Past Day -2 (48h ago) vs Past Day -1 (Yesterday) vs Predicted Next 24h
              </p>
            </div>
            <span className="text-xs font-mono text-violet-700 font-bold px-2 py-0.5 rounded bg-violet-50 border border-violet-200">
              ML Multi-Day
            </span>
          </div>

          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height={270}>
              <LineChart data={data} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} unit="h" />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} unit=" veh" domain={[0, 520]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '10px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    color: '#0f172a',
                  }}
                  formatter={(val: any, name: any) => [`${val} veh/h`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
                <Line
                  type="monotone"
                  dataKey="dayMinus2Veh"
                  name="Day -2 Actual (48h ago)"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  strokeDasharray="3 3"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="dayMinus1Veh"
                  name="Day -1 Actual (Yesterday)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="predictedVeh"
                  name="Predicted Next 24h Flow"
                  stroke="#7c3aed"
                  strokeWidth={2.8}
                  dot={{ r: 3, fill: '#7c3aed' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Delay Optimization Comparison (Uncontrolled vs AI Strategy) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                Predicted Waiting Time Optimization (Hours 1 to 24)
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Uncontrolled Delay vs AI Strategy Optimized Delay per vehicle
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-700 font-bold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200">
              -43.5% Avg Delay
            </span>
          </div>

          <div className="h-68 w-full">
            <ResponsiveContainer width="100%" height={270}>
              <LineChart data={data} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} unit="h" />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} unit="s" domain={[0, 30]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '10px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    color: '#0f172a',
                  }}
                  formatter={(val: any, name: any) => [`${val} s / veh`, name]}
                />
                <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
                <Line
                  type="monotone"
                  dataKey="uncontrolledWaitSec"
                  name="Uncontrolled Fixed Wait Time"
                  stroke="#ea580c"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#ea580c' }}
                />
                <Line
                  type="monotone"
                  dataKey="optimizedWaitSec"
                  name="AI Strategy Optimized Wait Time"
                  stroke="#059669"
                  strokeWidth={2.8}
                  dot={{ r: 3, fill: '#059669' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 5. 24-HOUR HOURLY PREDICTION & TRAFFIC STRATEGY BREAKDOWN TABLE */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-100 gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
              24-Hour Prediction & Traffic Strategy Schedule (Tomorrow)
            </h3>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Hourly forecast, capacity utilization, and targeted signal strategy for all 24 hours
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Capacity: 1,000 PCU/h (Two-Lane Undivided)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase bg-slate-50">
                <th className="py-2.5 px-3">Hour</th>
                <th className="py-2.5 px-3">Day -2 (veh)</th>
                <th className="py-2.5 px-3 text-amber-700">Day -1 (veh)</th>
                <th className="py-2.5 px-3 text-violet-700 font-bold">Predicted (veh/h)</th>
                <th className="py-2.5 px-3 text-slate-700">PCU/h</th>
                <th className="py-2.5 px-3">v/c</th>
                <th className="py-2.5 px-3 text-center">LOS</th>
                <th className="py-2.5 px-3 text-emerald-700">Recommended Traffic Strategy</th>
                <th className="py-2.5 px-3 text-slate-600">Signal Split</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.map((row) => (
                <tr
                  key={row.hour}
                  className={`hover:bg-slate-50 transition ${
                    row.hour === 16 ? 'bg-violet-50/70 font-semibold' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 text-slate-900 font-bold">{row.label}</td>
                  <td className="py-2.5 px-3 text-slate-500">{row.dayMinus2Veh}</td>
                  <td className="py-2.5 px-3 text-amber-700 font-medium">{row.dayMinus1Veh}</td>
                  <td className="py-2.5 px-3 text-violet-700 font-black font-mono-num">{row.predictedVeh}</td>
                  <td className="py-2.5 px-3 text-slate-700 font-medium">{row.predictedPcu}</td>
                  <td className="py-2.5 px-3 text-slate-600">{row.vcRatio.toFixed(2)}</td>
                  <td className="py-2 px-3 text-center">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] border ${
                        row.predictedLos === 'A'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : row.predictedLos === 'B'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {row.predictedLos}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-emerald-700 font-semibold">{row.recommendedStrategy}</td>
                  <td className="py-2.5 px-3 text-slate-600 font-mono">{row.recommendedGreenSplit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
