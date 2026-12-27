import React from 'react';
import { AlertOctagon, Eye, ShieldAlert, Timer, Radio } from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import { useNavigate } from 'react-router-dom';
import { getSensorLocation } from '../../services/signalControl';
import { SourceBadge } from '../common/SourceBadge';

export const EmergencyBanner: React.FC = () => {
  const {
    dataMode,
    esp32Online,
    signalStatus,
    sensorMap,
    emergencyModeActive,
  } = useSimulation();

  const navigate = useNavigate();

  const hardwareActive = dataMode === 'demo' || esp32Online;
  const blocked = hardwareActive && Boolean(signalStatus?.blocked);
  const hold = hardwareActive && Boolean(signalStatus?.hold);
  const clearanceLeftS = hardwareActive ? Number(signalStatus?.clearanceLeftS || 0) : 0;
  const fallback = hardwareActive && Boolean(signalStatus?.fallback);
  const showDemoEmergency = dataMode === 'demo' && emergencyModeActive && !blocked && !hold;

  if (!blocked && !hold && clearanceLeftS <= 0 && !fallback && !showDemoEmergency) {
    return null;
  }

  const blockSensor = signalStatus?.blockSensor ?? null;
  const mappedLocation = getSensorLocation(blockSensor, sensorMap);

  return (
    <div
      className="w-full space-y-0 z-40"
      role="alert"
      aria-live="assertive"
    >
      {/* Persistent red banner whenever status.blocked is true */}
      {blocked && (
        <div className="w-full bg-gradient-to-r from-red-600 via-rose-600 to-red-600 text-white shadow-lg px-3 sm:px-5 py-3">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="p-2 rounded-full bg-white/20 text-white flex-shrink-0 animate-pulse motion-reduce:animate-none">
                <AlertOctagon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-xs sm:text-sm tracking-wide text-white font-mono-num">
                    Vehicle blockage detected (possible): sensor {blockSensor ?? '?'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white text-red-700 text-[11px] font-mono font-bold shadow-xs">
                    {mappedLocation}
                  </span>
                  <SourceBadge source={dataMode === 'live' ? 'Live sensor' : 'Simulated'} />
                </div>
                <p className="text-[11px] text-white/90 mt-0.5 font-mono">
                  Continuous IR blockage &gt;= 5 s reported at {mappedLocation} (sensor {blockSensor ?? '?'}).
                  Inspect incident and consider Emergency plan if verified.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
              <button
                type="button"
                onClick={() => navigate('/incidents')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Review Incident</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/signal-control')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-semibold transition cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Signal Control</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Emergency Hold / Clearance Check Strip */}
      {(hold || clearanceLeftS > 0 || showDemoEmergency) && (
        <div className="w-full bg-rose-900 text-white px-3 sm:px-5 py-2 border-t border-rose-700/60">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <ShieldAlert className="w-4 h-4 text-amber-300 flex-shrink-0" />
              <span className="font-bold uppercase tracking-wide">
                {clearanceLeftS > 0
                  ? `Road-clear check: ${clearanceLeftS}s remaining, signals stay RED`
                  : 'Emergency hold active — Both ends locked RED'}
              </span>
              {clearanceLeftS > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 font-mono font-bold">
                  <Timer className="w-3 h-3" />
                  {clearanceLeftS}s
                </span>
              )}
              <SourceBadge source={dataMode === 'live' ? 'Live sensor' : 'Simulated'} />
            </div>

            <button
              type="button"
              onClick={() => navigate('/corridor-live')}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/90 hover:text-white underline cursor-pointer self-start sm:self-auto"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Corridor Live View</span>
            </button>
          </div>
        </div>
      )}

      {/* Cloud Lost Fallback Warning Strip */}
      {fallback && (
        <div className="w-full bg-amber-500 text-slate-950 px-3 sm:px-5 py-1.5 text-xs font-bold font-mono">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <span>ESP32 lost the cloud: flashing amber</span>
            <SourceBadge source={dataMode === 'live' ? 'Live sensor' : 'Simulated'} />
          </div>
        </div>
      )}
    </div>
  );
};
