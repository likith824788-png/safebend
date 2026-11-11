import React, { useState } from 'react';
import {
  AlertTriangle,
  AlertOctagon,
  Filter,
  CheckCircle2,
  Clock,
  Eye,
  Sliders,
  ShieldAlert,
  ArrowRight,
  X,
  Radio,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { Alert } from '../types/alert';
import { getStatusColor } from '../utils/formatters';

export const Alerts: React.FC = () => {
  const { alerts, resolveIncident, setSelectedBend, bends, activateEmergencyStop } = useSimulation();

  const [activeFilter, setActiveFilter] = useState<
    'all' | 'active' | 'resolved' | 'accident' | 'congestion' | 'sensor_anomaly' | 'landslide_risk'
  >('all');

  const [selectedIncident, setSelectedIncident] = useState<Alert | null>(null);

  const filteredAlerts = alerts.filter((alert) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'active') return alert.status === 'active';
    if (activeFilter === 'resolved') return alert.status === 'resolved';
    if (activeFilter === 'accident') return alert.type === 'possible_accident';
    if (activeFilter === 'congestion') return alert.type === 'traffic_congestion';
    if (activeFilter === 'sensor_anomaly') return alert.type === 'abnormal_vibration';
    if (activeFilter === 'landslide_risk') return alert.type === 'potential_hazard';
    return true;
  });

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono-num tracking-wide">
              Alerts & Incident Dispatch Log
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time multi-sensor fusion detections, anomalous vibration alerts, and safety interventions
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 flex-wrap text-xs bg-slate-900/80 p-1.5 rounded-lg border border-slate-800">
          <Filter className="w-3.5 h-3.5 text-slate-400 ml-1 mr-1" />
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'resolved', label: 'Resolved' },
            { id: 'accident', label: 'Accident' },
            { id: 'congestion', label: 'Congestion' },
            { id: 'sensor_anomaly', label: 'Sensor Anomaly' },
            { id: 'landslide_risk', label: 'Landslide Risk' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id as any)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
                activeFilter === f.id
                  ? 'bg-cyan-600 text-white font-bold shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Incidents Table (Section 20) */}
      <div className="rounded-xl glass-panel border border-slate-800 overflow-hidden shadow-xl">
        <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/60 flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-white tracking-wider">
            Incident Records ({filteredAlerts.length})
          </span>
          <span className="text-[11px] text-slate-400">
            Click any row to open incident dossier
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#090f1d] text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Bend Node</th>
                <th className="px-4 py-3">Incident Type</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">AI Confidence</th>
                <th className="px-4 py-3">Sensor Fusion</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500 italic">
                    No incidents matching selected filter.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => {
                  const statusStyle = getStatusColor(alert.severity);
                  const isResolved = alert.status === 'resolved';

                  return (
                    <tr
                      key={alert.id}
                      onClick={() => setSelectedIncident(alert)}
                      className="hover:bg-slate-850/60 cursor-pointer transition"
                    >
                      {/* Time */}
                      <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          <span>{alert.detectedAt}</span>
                        </div>
                      </td>

                      {/* Bend */}
                      <td className="px-4 py-3 font-bold text-white whitespace-nowrap">
                        <span className="text-cyan-300 font-mono mr-1.5">[{alert.bendId}]</span>
                        <span>{alert.bendName.split(' - ')[0]}</span>
                      </td>

                      {/* Type */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-semibold text-slate-200">{alert.title}</span>
                      </td>

                      {/* Severity */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${statusStyle.bg} ${statusStyle.text} border ${statusStyle.border}`}
                        >
                          {alert.severity}
                        </span>
                      </td>

                      {/* Confidence */}
                      <td className="px-4 py-3 font-mono text-cyan-300 whitespace-nowrap">
                        {Math.round(alert.confidence * 100)}%
                      </td>

                      {/* Sensor Fusion */}
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap text-[11px]">
                        {alert.sensorFusion.join(' + ')}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            isResolved
                              ? 'bg-slate-800 text-slate-400 border border-slate-700'
                              : 'bg-red-950 text-red-300 border border-red-800 animate-pulse'
                          }`}
                        >
                          {alert.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedIncident(alert);
                            }}
                            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                            title="Inspect Incident Dossier"
                          >
                            <Eye className="w-3.5 h-3.5 text-cyan-400" />
                          </button>

                          {!isResolved && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                resolveIncident(alert.id);
                              }}
                              className="px-2.5 py-1 rounded bg-emerald-600/80 hover:bg-emerald-600 text-white font-bold text-[11px] transition shadow"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Incident Dossier Detail Modal */}
      {selectedIncident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150">
          <div className="relative w-full max-w-2xl rounded-xl bg-[#0c1322] border border-slate-700 shadow-2xl p-5 text-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-red-950 border border-red-800 text-red-400">
                  <AlertOctagon className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-bold text-white text-base tracking-wide">
                    Incident Dossier: {selectedIncident.id}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {selectedIncident.bendName} • Detected at {selectedIncident.detectedAt}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedIncident(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Classification:</span>
                  <span className="font-bold text-white uppercase">{selectedIncident.title}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Severity Level:</span>
                  <span className="font-bold text-red-400 uppercase font-mono">
                    {selectedIncident.severity}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Confidence Metric:</span>
                  <span className="font-bold text-cyan-300 font-mono">
                    {Math.round(selectedIncident.confidence * 100)}% (Multi-Sensor Fusion)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Sensor Evidence:</span>
                  <span className="text-white font-mono">
                    {selectedIncident.sensorFusion.join(' + ')}
                  </span>
                </div>
              </div>

              {/* Recorded Metrics */}
              {selectedIncident.metrics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {Object.entries(selectedIncident.metrics).map(([key, val]) => (
                    <div key={key} className="p-2.5 rounded bg-slate-900/60 border border-slate-800">
                      <span className="block text-[10px] uppercase text-slate-500 font-bold">
                        {key.replace(/([A-Z])/g, ' $1')}
                      </span>
                      <span className="font-mono text-white font-bold">{val}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Recommended Action */}
              <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-500/40">
                <span className="text-[10px] font-bold uppercase text-amber-400 block mb-1">
                  Control Room Protocol Recommendation:
                </span>
                <p className="text-amber-100 font-semibold text-xs">
                  {selectedIncident.recommendedAction}
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                onClick={() => {
                  const bend = bends.find((b) => b.id === selectedIncident.bendId);
                  if (bend) setSelectedBend(bend);
                  setSelectedIncident(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-medium"
              >
                Inspect Bend Telemetry
              </button>

              <div className="flex items-center gap-2">
                {selectedIncident.status === 'active' && (
                  <button
                    onClick={() => {
                      resolveIncident(selectedIncident.id);
                      setSelectedIncident(null);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md"
                  >
                    Mark as Resolved
                  </button>
                )}
                <button
                  onClick={() => setSelectedIncident(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
