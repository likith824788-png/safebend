import React, { useState } from 'react';
import {
  MapPin,
  Filter,
  Eye,
  AlertTriangle,
  Car,
  Compass,
  RadioTower,
  Sparkles,
  Info,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { LiveHillRoadMap } from '../components/map/LiveHillRoadMap';
import { Bend } from '../types/bend';
import { getStatusColor } from '../utils/formatters';

export const LiveMap: React.FC = () => {
  const { bends, setSelectedBend, entrySignal, exitSignal } = useSimulation();
  const [statusFilter, setStatusFilter] = useState<'all' | 'normal' | 'caution' | 'critical'>('all');

  const filteredBends = bends.filter((b) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'caution') return b.status === 'caution' || b.status === 'congestion';
    return b.status === statusFilter;
  });

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-cyan-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono-num tracking-wide">
              Live Hill-Road Corridor Map
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Geographic spatial positioning of all 8 critical hairpin bends and road-end ESP32 control nodes
          </p>
        </div>

        {/* Filter controls */}
        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-400 hidden sm:inline">Filter Bends:</span>
          {(['all', 'normal', 'caution', 'critical'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-md capitalize font-medium transition ${
                statusFilter === st
                  ? 'bg-cyan-600 text-white shadow-cyan-950 shadow'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Full Height Map + Bend Nodes Inspector Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-stretch">
        {/* Map View Area (3 columns) */}
        <div className="lg:col-span-3 flex flex-col">
          <LiveHillRoadMap heightClass="h-[640px]" />
        </div>

        {/* Bend Corridor List Sidebar (1 column) */}
        <div className="lg:col-span-1 rounded-xl glass-panel border border-slate-800 p-3.5 flex flex-col justify-between h-[640px]">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
            <span className="text-xs font-bold uppercase text-white tracking-wider">
              Bend Nodes ({filteredBends.length})
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Km 0.0 → 14.8</span>
          </div>

          {/* Scrollable Bend Nodes */}
          <div className="my-2 space-y-2 flex-1 overflow-y-auto pr-1">
            {filteredBends.map((bend) => {
              const statusStyle = getStatusColor(bend.status);
              return (
                <div
                  key={bend.id}
                  onClick={() => setSelectedBend(bend)}
                  className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 hover:border-cyan-500/60 cursor-pointer transition text-xs group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-slate-800 font-mono font-bold text-[10px] text-cyan-300 flex items-center justify-center border border-slate-700">
                        {bend.id}
                      </span>
                      <span className="font-bold text-white group-hover:text-cyan-300 transition">
                        {bend.name.split(' - ')[0]}
                      </span>
                    </div>
                    <span
                      className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                    >
                      {bend.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1 text-[10px] font-mono text-slate-400 mt-2 pt-1 border-t border-slate-800/60">
                    <div>
                      <span className="block text-slate-500 text-[9px]">Vehicles</span>
                      <span className="text-white font-semibold">{bend.vehicleCount}</span>
                    </div>
                    <div>
                      <span className="block text-slate-500 text-[9px]">Stopped</span>
                      <span
                        className={bend.stoppedVehicles > 0 ? 'text-amber-400 font-bold' : 'text-slate-300'}
                      >
                        {bend.stoppedVehicles}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-500 text-[9px]">Risk</span>
                      <span
                        className={
                          bend.riskScore > 70
                            ? 'text-red-400 font-bold'
                            : bend.riskScore > 40
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }
                      >
                        {bend.riskScore}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 text-[10px] text-slate-400 flex items-center justify-between">
                    <span>Elev: {bend.elevationMeters}m</span>
                    <span className="text-cyan-400 font-medium group-hover:translate-x-0.5 transition flex items-center gap-0.5">
                      Inspect Telemetry →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Road End Nodes Footprint */}
          <div className="pt-2 border-t border-slate-800 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-300">ENTRY ESP32 (Before B1):</span>
              <span className="font-bold text-emerald-400 font-mono uppercase">
                {entrySignal.state} ({entrySignal.remainingSeconds}s)
              </span>
            </div>
            <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
              <span className="text-slate-300">EXIT ESP32 (After B8):</span>
              <span className="font-bold text-red-400 font-mono uppercase">
                {exitSignal.state} ({exitSignal.remainingSeconds}s)
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
