import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Filter,
  TrendingUp,
  CloudRain,
  ShieldAlert,
  Zap,
  Car,
  Compass,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { HOURLY_TRAFFIC_HISTORY } from '../data/demoTraffic';
import { useSimulation } from '../context/SimulationContext';

export const Analytics: React.FC = () => {
  const { bends, trafficStats } = useSimulation();
  const [dateRange, setDateRange] = useState<'today' | '7days' | '30days'>('today');

  // 1. Hourly Vehicle Flow Data
  const hourlyData = HOURLY_TRAFFIC_HISTORY;

  // 2. Daily Traffic Volume (past 7 days)
  const dailyVolume = [
    { day: 'Mon', total: 1140, accidents: 0, anomalies: 2 },
    { day: 'Tue', total: 1080, accidents: 1, anomalies: 3 },
    { day: 'Wed', total: 1220, accidents: 0, anomalies: 1 },
    { day: 'Thu', total: 1190, accidents: 0, anomalies: 4 },
    { day: 'Fri', total: 1480, accidents: 2, anomalies: 6 },
    { day: 'Sat', total: 1890, accidents: 3, anomalies: 8 },
    { day: 'Sun', total: 1720, accidents: 1, anomalies: 5 },
  ];

  // 3. Bend-Wise Congestion Index
  const bendCongestion = bends.map((b) => ({
    bend: b.id,
    congestion: Math.min(100, Math.floor((b.vehicleCount / 40) * 100)),
    avgSpeed: b.averageSpeedKmh,
  }));

  // 4. Direction Ratio Pie Data
  const directionData = [
    { name: 'Uphill Traffic', value: trafficStats.uphillPercentage, color: '#06b6d4' },
    { name: 'Downhill Traffic', value: trafficStats.downhillPercentage, color: '#64748b' },
  ];

  // 5. Weather vs Traffic Correlation
  const weatherImpactData = [
    { condition: 'Clear Sky', avgHourlyFlow: 142, speedAvg: 44.5, incidentRate: 0.2 },
    { condition: 'Light Mist', avgHourlyFlow: 128, speedAvg: 38.0, incidentRate: 0.5 },
    { condition: 'Dense Fog', avgHourlyFlow: 86, speedAvg: 26.5, incidentRate: 1.8 },
    { condition: 'Heavy Rain', avgHourlyFlow: 72, speedAvg: 22.0, incidentRate: 2.6 },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Date Range Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono-num tracking-wide">
              Corridor Historical Analytics & Trends
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Statistical aggregation across vehicle counts, micro-anomalies, velocity decay, and weather impact
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900/80 p-1 rounded-lg border border-slate-800 text-xs">
          <Calendar className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
          {(['today', '7days', '30days'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setDateRange(r)}
              className={`px-3 py-1 rounded-md text-[11px] font-medium transition ${
                dateRange === r
                  ? 'bg-cyan-600 text-white font-bold shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {r === 'today' ? 'Today' : r === '7days' ? 'Last 7 Days' : 'Last 30 Days'}
            </button>
          ))}
        </div>
      </div>

      {/* Row 1: Hourly Flow Area Chart & Daily Volume Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Hourly Vehicle Count */}
        <div className="p-4 rounded-xl glass-panel border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              1. 24-Hour Diurnal Flow Curve (Vehicles/Hour)
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">00:00 - 24:00</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyData}>
                <defs>
                  <linearGradient id="areaFlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1527',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="entryFlow"
                  name="Ingress Rate"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#areaFlow)"
                />
                <Area
                  type="monotone"
                  dataKey="exitFlow"
                  name="Egress Rate"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={0.2}
                  fill="#10b981"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Daily Traffic Volume (Past Week) */}
        <div className="p-4 rounded-xl glass-panel border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Car className="w-4 h-4 text-cyan-400" />
              2. 7-Day Cumulative Volume & Incidents
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">Weekly Total: 9,920</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyVolume}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="day" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1527',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="total" name="Total Vehicles" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="anomalies" name="Sensor Anomalies" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Bend Congestion Heatmap & Direction Ratio & Speed Gradients */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 3. Bend-Wise Congestion & Speed */}
        <div className="md:col-span-2 p-4 rounded-xl glass-panel border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              3. Bend Congestion Index vs Average Speed
            </h3>
            <span className="text-[10px] text-slate-400 font-mono">B1 to B8</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bendCongestion}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="bend" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c1527',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="congestion" name="Congestion Index (%)" fill="#f97316" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgSpeed" name="Avg Velocity (km/h)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Direction Ratio Pie */}
        <div className="p-4 rounded-xl glass-panel border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2 mb-2">
              <Compass className="w-4 h-4 text-cyan-400" />
              4. Directional Ratio
            </h3>
            <p className="text-[11px] text-slate-400">Current corridor ingress distribution</p>

            <div className="h-44 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={directionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {directionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0c1527',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '11px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-1.5 text-xs font-mono pt-2 border-t border-slate-800">
            <div className="flex justify-between text-cyan-300">
              <span>Uphill (Ascent):</span>
              <span className="font-bold">{trafficStats.uphillPercentage}%</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Downhill (Descent):</span>
              <span className="font-bold">{trafficStats.downhillPercentage}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Weather vs Traffic Correlation */}
      <div className="p-4 rounded-xl glass-panel border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <CloudRain className="w-4 h-4 text-blue-400" />
            5. Weather Condition vs Highway Throughput & Incident Frequency
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">Microclimate Correlation</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#090f1d] text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-2.5">Weather Condition</th>
                <th className="px-4 py-2.5">Avg Hourly Flow</th>
                <th className="px-4 py-2.5">Speed Variance</th>
                <th className="px-4 py-2.5">Accident Risk Multiplier</th>
                <th className="px-4 py-2.5">Recommended Signal Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {weatherImpactData.map((item) => (
                <tr key={item.condition} className="hover:bg-slate-850/50">
                  <td className="px-4 py-2.5 font-bold text-white">{item.condition}</td>
                  <td className="px-4 py-2.5 font-mono">{item.avgHourlyFlow} veh/hr</td>
                  <td className="px-4 py-2.5 font-mono">{item.speedAvg} km/h</td>
                  <td className="px-4 py-2.5 font-mono">
                    <span
                      className={`font-bold ${
                        item.incidentRate > 2
                          ? 'text-red-400'
                          : item.incidentRate > 1
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }`}
                    >
                      {item.incidentRate}x
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-400">
                    {item.incidentRate > 2
                      ? 'Meter entrance flow by 35% & flash fog warning'
                      : item.incidentRate > 1
                      ? 'Extend yellow transition time on hairpin approaches'
                      : 'Standard adaptive pacing'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
