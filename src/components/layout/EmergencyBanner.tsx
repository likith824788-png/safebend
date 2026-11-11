import React, { useState } from 'react';
import { AlertOctagon, CheckCircle2, Eye, ShieldAlert, Timer, Lock, RefreshCw } from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import { useNavigate } from 'react-router-dom';
import { SourceBadge } from '../common/SourceBadge';

export const EmergencyBanner: React.FC = () => {
  const {
    emergencyModeActive,
    rescueHoldRemainingSec,
    confirmationPending,
    confirmSafetyAndRelease,
    setSelectedBend,
    bends,
  } = useSimulation();

  const navigate = useNavigate();
  const [confirmDialogOpen, setConfirmDialogOpen] = useState<boolean>(false);

  if (!emergencyModeActive) return null;

  const handleViewCorridor = () => {
    const targetBend = bends.find((b) => b.status === 'critical') || bends[3];
    setSelectedBend(targetBend);
    navigate('/corridor-live');
  };

  return (
    <>
      <div className="w-full bg-gradient-to-r from-red-600 via-rose-600 to-red-600 text-white shadow-lg px-4 py-3 z-40 transition-all select-none">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Alert Title & Telemetry */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-full bg-white/20 text-white flex-shrink-0 animate-pulse">
              <AlertOctagon className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-sm md:text-base tracking-wide text-white uppercase font-mono-num">
                  ⚠ CORRIDOR EMERGENCY HOLD ACTIVE
                </span>
                <span className="px-2 py-0.5 rounded-md bg-white text-red-700 text-xs font-mono font-bold shadow-xs">
                  ENTRY SIGNALS LOCKED RED
                </span>
              </div>
              <div className="text-xs text-white/90 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Corridor Status:{' '}
                  <strong className="text-white font-mono underline decoration-amber-300">
                    Rescue Hold Phase Active
                  </strong>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-mono text-amber-200 font-bold">
                  <Timer className="w-3.5 h-3.5" />
                  Hold Release Countdown: {rescueHoldRemainingSec} s
                </span>
                <span>•</span>
                <span>
                  Signals: <strong className="text-amber-200 font-mono">Entry A [RED]</strong> &{' '}
                  <strong className="text-amber-200 font-mono">Entry B [RED]</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleViewCorridor}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/30 text-xs font-semibold transition shadow-xs cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-white" />
              <span>Corridor Live View</span>
            </button>

            <button
              onClick={() => setConfirmDialogOpen(true)}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-bold transition shadow-md cursor-pointer border border-emerald-400/50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirm Road Clear & Release</span>
            </button>
          </div>
        </div>
      </div>

      {/* Safety Confirmation Dialog (Requirement 2.3) */}
      {confirmDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl text-slate-800">
            <div className="flex items-center gap-3 text-red-600">
              <ShieldAlert className="w-6 h-6 flex-shrink-0" />
              <h3 className="text-lg font-bold text-slate-900 font-mono-num">
                Emergency Hold Safety Release
              </h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Before resuming adaptive traffic flow on the 3.0 km Alagar Koil hill road, verify that:
            </p>

            <ul className="text-xs text-slate-700 space-y-1.5 list-disc list-inside bg-slate-50 p-3 rounded-lg border border-slate-200">
              <li>Incident vehicle has cleared the sight-limited zone (±40 m).</li>
              <li>IR sensor continuous beam is restored without occlusion.</li>
              <li>Emergency response vehicles have exited the corridor.</li>
              <li>60 s clearance confirmation protocol is fulfilled.</li>
            </ul>

            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              <strong>Trade-off Notice:</strong> Releasing signals will resume entry flow. Ensure no tail queue is hidden inside blind curves.
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmDialogOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  confirmSafetyAndRelease();
                  setConfirmDialogOpen(false);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-md cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirm Clear & Release</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
