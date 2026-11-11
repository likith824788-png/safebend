import React from 'react';
import {
  AlertTriangle,
  AlertOctagon,
  Clock,
  Zap,
  ArrowRight,
  ShieldCheck,
  Compass,
  CheckCircle,
  Eye,
} from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import { useNavigate } from 'react-router-dom';
import { getStatusColor } from '../../utils/formatters';

export const ActiveAlertPanel: React.FC = () => {
  const { alerts, activateEmergencyStop, setSelectedBend, bends, resolveIncident } = useSimulation();
  const navigate = useNavigate();

  const activeAlerts = alerts.filter((a) => a.status === 'active');
  const criticalAlert = activeAlerts.find((a) => a.severity === 'critical');
  const otherAlerts = activeAlerts.filter((a) => a.id !== criticalAlert?.id);

  const handleViewIncident = (bendId: string) => {
    const bend = bends.find((b) => b.id === bendId);
    if (bend) {
      setSelectedBend(bend);
    }
    navigate('/alerts');
  };

  return (
    <div className="flex flex-col h-full rounded-xl glass-panel border border-slate-800/80 p-4 shadow-xl">
      {/* Panel Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <AlertOctagon className="w-4 h-4 text-red-400" />
          <h3 className="font-bold text-white text-xs uppercase tracking-wider">
            Active Alerts & Hazards
          </h3>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full bg-red-950 text-red-300 border border-red-800/80 font-mono font-bold">
          {activeAlerts.length} Active
        </span>
      </div>

      {/* Critical Alert Spotlight (Section 11) */}
      <div className="mt-3 space-y-3 flex-1 overflow-y-auto pr-1">
        {criticalAlert ? (
          <div className="p-3.5 rounded-lg bg-gradient-to-b from-red-950/70 to-red-900/40 border border-red-500/60 shadow-lg shadow-red-950/40 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black uppercase tracking-wider animate-pulse">
                CRITICAL ALERT
              </span>
              <span className="text-[11px] font-mono text-red-300">
                Confidence: {Math.round(criticalAlert.confidence * 100)}%
              </span>
            </div>

            <h4 className="text-sm font-bold text-white tracking-wide">
              {criticalAlert.bendName}
            </h4>
            <p className="text-xs text-red-200 font-medium mt-0.5">
              {criticalAlert.title}
            </p>

            <div className="mt-2.5 p-2 rounded bg-black/40 border border-red-900/60 text-[11px] space-y-1">
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Detected:</span>
                <span className="font-mono text-white">{criticalAlert.detectedAt}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Sensor Fusion:</span>
                <span className="font-mono text-cyan-300">
                  {criticalAlert.sensorFusion.join(' + ')}
                </span>
              </div>
              <div className="pt-1 text-amber-200">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">
                  Recommended Action:
                </span>
                <span className="font-bold text-amber-300">
                  {criticalAlert.recommendedAction}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                onClick={() => activateEmergencyStop()}
                className="py-1.5 px-2 rounded-md bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] transition shadow flex items-center justify-center gap-1"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Emergency Control</span>
              </button>
              <button
                onClick={() => handleViewIncident(criticalAlert.bendId)}
                className="py-1.5 px-2 rounded-md bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 font-medium text-[11px] transition flex items-center justify-center gap-1"
              >
                <Eye className="w-3.5 h-3.5 text-cyan-400" />
                <span>View Incident</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-800/40 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>No critical emergencies currently active.</span>
          </div>
        )}

        {/* Other Active Alerts */}
        <div className="space-y-2 pt-1">
          <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
            Subordinate Alerts & Cautions
          </div>

          {otherAlerts.length === 0 ? (
            <p className="text-xs text-slate-500 italic">No secondary alerts reported.</p>
          ) : (
            otherAlerts.map((alert) => {
              const status = getStatusColor(alert.severity);
              return (
                <div
                  key={alert.id}
                  onClick={() => handleViewIncident(alert.bendId)}
                  className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-slate-700 cursor-pointer transition text-xs space-y-1 group"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white group-hover:text-cyan-300 transition">
                      {alert.bendName.split(' - ')[0]}
                    </span>
                    <span
                      className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded border ${status.bg} ${status.text} ${status.border}`}
                    >
                      {alert.severity}
                    </span>
                  </div>
                  <p className="text-slate-300 text-[11px] font-medium leading-tight">
                    {alert.title}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span>Fusion: {alert.sensorFusion.slice(0, 2).join(' + ')}</span>
                    <span className="text-cyan-400 group-hover:translate-x-0.5 transition flex items-center gap-0.5">
                      Inspect <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Footer Link */}
      <div className="pt-3 border-t border-slate-800/80 mt-2">
        <button
          onClick={() => navigate('/alerts')}
          className="w-full py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium border border-slate-800 transition flex items-center justify-center gap-1.5"
        >
          <span>View All Corridors Logs</span>
          <ArrowRight className="w-3.5 h-3.5 text-cyan-400" />
        </button>
      </div>
    </div>
  );
};
