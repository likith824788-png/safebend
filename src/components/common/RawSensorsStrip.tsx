import React from 'react';
import { Radio, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import {
  parseSensorsMask,
  getSensorLocation,
} from '../../services/signalControl';
import { SourceBadge } from './SourceBadge';

interface RawSensorsStripProps {
  compact?: boolean;
}

export const RawSensorsStrip: React.FC<RawSensorsStripProps> = ({ compact = false }) => {
  const { dataMode, esp32Online, signalStatus, sensorMap } = useSimulation();

  const hardwareLive = dataMode === 'demo' || esp32Online;
  const sourceType = dataMode === 'live' ? 'Live sensor' : 'Simulated';

  if (!hardwareLive || !signalStatus) {
    return null;
  }

  const mask = parseSensorsMask(signalStatus.sensors);

  return (
    <div
      className={`rounded-2xl bg-white border border-slate-200 shadow-sm ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      } space-y-3`}
      role="region"
      aria-label="Raw Arduino Uno IR sensor states"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-violet-600" />
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 font-mono uppercase tracking-wider">
            IR Sensors (4-Channel Array)
          </h3>
          <SourceBadge source={sourceType} />
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          Raw mask: <strong className="text-slate-900">{signalStatus.sensors}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {([1, 2, 3, 4] as const).map((sensorNum, idx) => {
          const detecting = mask[idx];
          const location = getSensorLocation(sensorNum, sensorMap);

          return (
            <div
              key={sensorNum}
              role="status"
              aria-label={`Sensor ${sensorNum} at ${location}: ${detecting ? 'detecting' : 'clear'}`}
              className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition ${
                detecting
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-emerald-50/50 border-emerald-200 text-slate-800'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase font-bold text-slate-500">
                  Sensor {sensorNum}
                </div>
                <div className="text-xs font-bold text-slate-900 truncate" title={location}>
                  {location}
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold uppercase flex-shrink-0 border ${
                  detecting
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                }`}
              >
                {detecting ? (
                  <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                )}
                <span>{detecting ? 'Detecting' : 'Clear'}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

