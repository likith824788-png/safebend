import React, { useState } from 'react';
import {
  TrendingUp,
  Filter,
  Car,
  Clock,
  Gauge,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Sliders,
  AlertTriangle,
  OctagonAlert,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useSimulation } from '../context/SimulationContext';
import { HOURLY_TRAFFIC_HISTORY } from '../data/demoTraffic';

export const TrafficMonitor: React.FC = () => {
  const { trafficStats, bends } = useSimulation();
  const [timeFilter, setTimeFilter] = useState<'15m' | '1h' | '6h' | 'today' | 'custom'>('1h');

  // Multi-point real-time vehicle flow data based on filter
  const timeSeriesData =
    timeFilter === '15m'
      ? [
          { time: '-15m', entry: 72, exit: 64, corridor: 45 },
          { time: '-12m', entry: 78, exit: 69, corridor: 49 },
          { time: '-9m', entry: 82, exit: 74, corridor: 54 },
          { time: '-6m', entry: 88, exit: 79, corridor: 61 },
          { time: '-3m', entry: 85, exit: 76, corridor: 58 },
          { time: 'Now', entry: trafficStats.currentFlowRate, exit: 78, corridor: 62 },
        ]
      : timeFilter === '1h'
      ? [
          { time: '-60m', entry: 65, exit: 58, corridor: 38 },
          { time: '-45m', entry: 70, exit: 62, corridor: 44 },
          { time: '-30m', entry: 82, exit: 71, corridor: 52 },
          { time: '-15m', entry: 90, exit: 80, corridor: 60 },
          { time: 'Now', entry: trafficStats.currentFlowRate, exit: 78, corridor: 62 },
        ]
      : HOURLY_TRAFFIC_HISTORY.map((h: any) => ({
          time: h.time,
          entry: h.entryFlow,
          exit: h.exitFlow,
          corridor: h.internalCorridorCount,
        }));

  // Bend-wise vehicle distribution data
  const bendDistribution = bends.map((b) => ({
    bend: b.id,
    vehicles: b.vehicleCount,
    stopped: b.stoppedVehicles,
    speed: b.averageSpeedKmh,
  }));

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Top Header & Filter Controls (Section 13) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cyan-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono-num tracking-wide">
              Traffic Flow & Corridor Analytics
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Continuous vehicle volume, speed gradients, queue bottlenecks, and directional balance
          </p>
        </div>

        {/* Time filters */}
        <div className="flex items-center gap-1.5 bg-slate-900/80 p-1 rounded-lg border border-slate-800 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
          {(['15m', '1h', '6h', 'today', 'custom'] as const).map((filter) => (
            <button
              key={filter}
              onClick={() => setTimeFilter(filter)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                timeFilter === filter
                  ? 'bg-cyan-600 text-white font-bold shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {filter === '15m'
                ? 'Last 15m'
                : filter === '1h'
                ? 'Last 1h'
                : filter === '6h'
                ? 'Last 6h'
                : filter === 'today'
                ? 'Today'
                : 'Custom'}
            </button>
          ))}
        </div>
      </div>

      {/* Corridor Telemetry Cards (Sections D, E, F, G) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {/* Average Speed */}
        <div className="p-3.5 rounded-xl glass-panel border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Average Speed</span>
            <Gauge className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-black font-mono-num text-white">
              {trafficStats.averageCorridorSpeedKmh} km/h
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">Corridor-wide velocity</p>
          </div>
        </div>

        {/* Stopped Vehicles */}
        <div className="p-3.5 rounded-xl glass-panel border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Stopped Vehicles</span>
            <OctagonAlert className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-black font-mono-num text-amber-400">
              {trafficStats.totalStoppedVehicles}
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">Stationary on hairpins</p>
          </div>
        </div>

        {/* Queue Length */}
        <div className="p-3.5 rounded-xl glass-panel border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Queue Length</span>
            <Layers className="w-4 h-4 text-purple-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-black font-mono-num text-white">
              {trafficStats.queueLengthMeters} m
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">Max congestion backup</p>
          </div>
        </div>

        {/* Congestion Level */}
        <div className="p-3.5 rounded-xl glass-panel border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Congestion Level</span>
            <AlertTriangle className="w-4 h-4 text-orange-400" />
          </div>
          <div className="mt-2">
            <span className="text-xl sm:text-2xl font-black font-mono-num text-orange-400">
              {trafficStats.congestionLevel}
            </span>
            <p className="text-[10px] text-slate-400 mt-0.5">AI Traffic Density</p>
          </div>
        </div>
      </div>

      {/* Live Traffic Flow Chart (Section A) */}
      <div className="p-4 rounded-xl glass-panel border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              A. Live Traffic Flow (Vehicles vs Time)
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-cyan-400">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Entry Rate
            </span>
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Exit Rate
            </span>
            <span className="flex items-center gap-1.5 text-purple-400">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400" /> Active on Corridor
            </span>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeSeriesData}>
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
              <Line
                type="monotone"
                dataKey="entry"
                name="Entry Rate"
                stroke="#06b6d4"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="exit"
                name="Exit Rate"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="corridor"
                name="In Corridor"
                stroke="#a855f7"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid: Vehicle Distribution (B) + Direction Analysis (C) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* B. Bend-Wise Vehicle Distribution */}
        <div className="lg:col-span-2 p-4 rounded-xl glass-panel border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Car className="w-4 h-4 text-cyan-400" />
              B. Bend-Wise Vehicle Density Distribution
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">Bends B1 to B8</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bendDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="bend" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1527',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="vehicles" name="Vehicles at Bend" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="stopped" name="Stopped" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* C. Direction Analysis (Uphill vs Downhill) */}
        <div className="p-4 rounded-xl glass-panel border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 mb-3">
              <Sliders className="w-4 h-4 text-cyan-400" />
              C. Direction Analysis
            </h3>

            <div className="space-y-4 my-3">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-cyan-300 font-semibold flex items-center gap-1.5">
                    <ArrowUpRight className="w-4 h-4 text-cyan-400" /> Uphill Volume
                  </span>
                  <span className="font-mono font-bold text-white text-base">
                    {trafficStats.uphillPercentage}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-cyan-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${trafficStats.uphillPercentage}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400">Entry ESP32 ascent traffic</p>
              </div>

              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <ArrowDownRight className="w-4 h-4 text-slate-400" /> Downhill Volume
                  </span>
                  <span className="font-mono font-bold text-white text-base">
                    {trafficStats.downhillPercentage}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-slate-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${trafficStats.downhillPercentage}%` }}
                  />
                </div>
                <p className="text-[10px] text-slate-400">Exit ESP32 descent traffic</p>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-850 text-[11px] text-slate-400">
            {trafficStats.imbalanceDetected ? (
              <span className="text-amber-300 font-medium">
                ⚠ Directional imbalance active. Recommended to hold uphill entrance gates.
              </span>
            ) : (
              <span className="text-emerald-400">
                ✓ Pacing balanced. No asymmetric bottleneck on hairpins.
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
