import React from 'react';
import {
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Sliders,
  Sparkles,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { useSimulation } from '../../context/SimulationContext';
import { useNavigate } from 'react-router-dom';

export const TrafficFlowSection: React.FC = () => {
  const { trafficStats, applySignalRecommendation, signalRecommendation } = useSimulation();
  const navigate = useNavigate();

  const flowData = trafficStats.flowBreakdown.map((item) => ({
    name: item.point,
    flow: item.vehiclesPerHour,
    stopped: item.stoppedVehicles,
    speed: item.avgSpeedKmh,
  }));

  const isImbalanced = trafficStats.imbalanceDetected || trafficStats.uphillPercentage > 65;

  return (
    <div className="rounded-xl glass-panel border border-slate-800/80 p-4 shadow-xl flex flex-col justify-between">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-400" />
          <h3 className="font-bold text-white text-xs uppercase tracking-wider">
            Corridor Flow Progression & Direction Balance
          </h3>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Pacing Rate:</span>
          <span className="font-bold text-cyan-300 font-mono">
            {trafficStats.currentFlowRate} veh/min
          </span>
        </div>
      </div>

      {/* Main Flow Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 my-3">
        {/* Left: Recharts Area Chart of Flow Rates */}
        <div className="lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Vehicles Per Hour Across Route (Entry → B1..B8 → Exit)</span>
            <span className="text-cyan-400 font-mono text-[11px]">
              Avg Speed: {trafficStats.averageCorridorSpeedKmh} km/h
            </span>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={flowData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="flowGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1527',
                    borderColor: '#1e293b',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                  formatter={(val: any) => [`${val} veh/hr`, 'Traffic Ingress']}
                />
                <ReferenceLine y={350} stroke="#f59e0b" strokeDasharray="3 3" />
                <Area
                  type="monotone"
                  dataKey="flow"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#flowGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Quick Bend Flow Stepper */}
          <div className="hidden sm:flex items-center justify-between text-[10px] text-slate-400 mt-2 px-1 font-mono">
            {trafficStats.flowBreakdown.map((item, idx) => (
              <div key={item.point} className="flex flex-col items-center">
                <span className="text-white font-bold">{item.vehiclesPerHour}</span>
                <span className="text-slate-500">{item.point}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Direction Split Gauge & Imbalance Detection */}
        <div className="flex flex-col justify-between p-3.5 rounded-lg bg-slate-900/80 border border-slate-800">
          <div>
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              Traffic Direction Split
            </div>

            {/* Split Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-cyan-300 font-semibold">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>UPHILL</span>
                </div>
                <span className="font-mono font-bold text-white text-sm">
                  {trafficStats.uphillPercentage}%
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden flex">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500"
                  style={{ width: `${trafficStats.uphillPercentage}%` }}
                />
                <div
                  className="h-full bg-gradient-to-r from-slate-600 to-slate-500 transition-all duration-500"
                  style={{ width: `${trafficStats.downhillPercentage}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  <span>DOWNHILL</span>
                </div>
                <span className="font-mono font-semibold text-slate-300 text-sm">
                  {trafficStats.downhillPercentage}%
                </span>
              </div>
            </div>
          </div>

          {/* Imbalance Alert Box (Section 12) */}
          {isImbalanced ? (
            <div className="mt-3 p-3 rounded-lg bg-amber-950/60 border border-amber-500/50 shadow text-xs space-y-1.5">
              <div className="flex items-center gap-1.5 text-amber-300 font-bold uppercase text-[11px]">
                <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span>TRAFFIC IMBALANCE DETECTED</span>
              </div>
              <p className="text-amber-100 text-[11px] leading-tight">
                UPHILL traffic is significantly higher ({trafficStats.uphillPercentage}%). Adaptive traffic control recommended.
              </p>
              <button
                onClick={applySignalRecommendation}
                className="w-full mt-2 py-1.5 px-2.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] transition flex items-center justify-center gap-1.5 shadow"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Apply Adaptive Recommendation</span>
              </button>
            </div>
          ) : (
            <div className="mt-3 p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-800/40 text-[11px] text-emerald-300">
              Corridor directional load is balanced. Uphill/downhill pacing within acceptable tolerance.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
