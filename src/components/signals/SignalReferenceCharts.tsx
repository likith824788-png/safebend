import React from 'react';
import { Clock } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { DEMAND_SWEEP_DATA } from '../../data/demoTraffic';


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

export const SignalReferenceCharts: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* 3. SECTION 3: TWO LINE GRAPHS SIDE BY SIDE */}
      {/* Left: Vehicles Entered Per Hour (1 to 24) â€¢ Right: Waiting Time Line Graph */}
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
                Demand Sweep (1â€“7 veh/min per direction): Fixed vs Adaptive Delay
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Fixed-Time Delay = Orange â€¢ SafeBend Adaptive Delay = Blue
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
