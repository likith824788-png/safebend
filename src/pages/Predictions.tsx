import React from 'react';
import {
  BrainCircuit,
  Sparkles,
  TrendingUp,
  ShieldAlert,
  Cpu,
  Info,
  Clock,
  Zap,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { AI_MODELS, INITIAL_TRAFFIC_PREDICTIONS } from '../data/demoPredictions';
import { useSimulation } from '../context/SimulationContext';
import { getStatusColor } from '../utils/formatters';

export const Predictions: React.FC = () => {
  const { bends, setSelectedBend } = useSimulation();

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-cyan-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono-num tracking-wide">
              AI Predictive Models & Safety Intelligence
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time inference pipeline forecasting congestion, anomalous stoppage, and hazard probabilities
          </p>
        </div>

        {/* Disclaimer Badge (Section 17) */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono">
          <Info className="w-3.5 h-3.5 text-amber-400" />
          <span>DEMO / SIMULATED AI OUTPUT</span>
        </div>
      </div>

      {/* 5 AI Model Cards (Section 17) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {AI_MODELS.map((model) => (
          <div
            key={model.id}
            className="p-3.5 rounded-xl glass-panel border border-slate-800 hover:border-cyan-500/50 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-extrabold text-sm text-cyan-300 font-mono tracking-wider">
                  {model.name}
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800 font-mono">
                  ACC {model.accuracy}
                </span>
              </div>
              <h4 className="text-xs font-bold text-white tracking-wide">{model.task}</h4>
              <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">{model.details}</p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5">
              <div className="p-2 rounded bg-slate-900 border border-slate-850">
                <span className="text-[10px] text-slate-500 uppercase font-bold block">
                  Current Inference:
                </span>
                <span className="text-xs font-semibold text-amber-300">
                  {model.currentPrediction}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <span>{model.metricLabel}:</span>
                <span className="text-white font-bold">{model.metricValue}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Next 30 Minutes Traffic Prediction Chart (Section 18) */}
      <div className="p-4 rounded-xl glass-panel border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              Next 30 Minutes Traffic Forecast (LSTM Model)
            </h3>
            <p className="text-[11px] text-slate-400">
              Ingress rate extrapolation with 95% confidence bands (Vehicles / Minute)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-cyan-400">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Actual Flow
            </span>
            <span className="flex items-center gap-1.5 text-purple-400">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> LSTM Predicted
            </span>
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="w-3 h-2 bg-slate-700/50 rounded-sm" /> Confidence Interval
            </span>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={INITIAL_TRAFFIC_PREDICTIONS}>
              <defs>
                <linearGradient id="confidenceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0c1527',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  fontSize: '11px',
                }}
              />
              {/* Confidence interval area */}
              <Area
                type="monotone"
                dataKey="upperConfidence"
                stroke="transparent"
                fill="url(#confidenceGrad)"
                name="Confidence Upper"
              />
              <Area
                type="monotone"
                dataKey="lowerConfidence"
                stroke="transparent"
                fill="#070b16"
                name="Confidence Lower"
              />
              {/* Predicted Line */}
              <Line
                type="monotone"
                dataKey="predicted"
                name="Predicted Traffic"
                stroke="#a855f7"
                strokeWidth={2.5}
                strokeDasharray="4 4"
                dot={{ r: 3 }}
              />
              {/* Actual Line */}
              <Line
                type="monotone"
                dataKey="actual"
                name="Actual Traffic"
                stroke="#06b6d4"
                strokeWidth={2.5}
                dot={{ r: 4 }}
                connectNulls={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bend Risk Heatmap (Section 19) */}
      <div className="p-4 rounded-xl glass-panel border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              Corridor Bend Risk Heatmap (Random Forest Classification)
            </h3>
            <p className="text-[11px] text-slate-400">
              Composite danger index factoring radius, gradient, moisture, surface vibration, and stoppage
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-emerald-400 text-[11px]">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Low (0-30%)
            </span>
            <span className="flex items-center gap-1 text-amber-400 text-[11px]">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Medium (31-60%)
            </span>
            <span className="flex items-center gap-1 text-orange-400 text-[11px]">
              <span className="w-2 h-2 rounded-full bg-orange-500" /> High (61-80%)
            </span>
            <span className="flex items-center gap-1 text-red-400 text-[11px]">
              <span className="w-2 h-2 rounded-full bg-red-500" /> Critical (81-100%)
            </span>
          </div>
        </div>

        {/* Horizontal Risk Bars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
          {bends.map((bend) => {
            const riskCategory =
              bend.riskScore > 80
                ? 'CRITICAL'
                : bend.riskScore > 60
                ? 'HIGH'
                : bend.riskScore > 30
                ? 'MEDIUM'
                : 'LOW';

            const barColor =
              bend.riskScore > 80
                ? 'bg-red-500'
                : bend.riskScore > 60
                ? 'bg-orange-500'
                : bend.riskScore > 30
                ? 'bg-amber-500'
                : 'bg-emerald-500';

            return (
              <div
                key={bend.id}
                onClick={() => setSelectedBend(bend)}
                className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-slate-700 cursor-pointer transition space-y-2 group"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-slate-800 text-cyan-300 font-mono font-bold flex items-center justify-center text-[10px]">
                      {bend.id}
                    </span>
                    <span className="font-bold text-white group-hover:text-cyan-300 transition">
                      {bend.name}
                    </span>
                  </div>
                  <span
                    className={`font-mono font-bold text-xs ${
                      bend.riskScore > 80
                        ? 'text-red-400'
                        : bend.riskScore > 60
                        ? 'text-orange-400'
                        : bend.riskScore > 30
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {riskCategory} ({bend.riskScore}%)
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${Math.max(8, bend.riskScore)}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>Elev: {bend.elevationMeters}m • Curve: {bend.curvatureRadiusM}m</span>
                  <span>Vehicles: {bend.vehicleCount}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
