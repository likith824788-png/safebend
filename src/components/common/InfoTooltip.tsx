import React, { useState } from 'react';
import { Info } from 'lucide-react';

const PRESET_DEFINITIONS: Record<string, string> = {
  pcu: 'Passenger Car Unit (PCU): factor normalizing mixed vehicle dimensions and performance (2W=0.5, Car=1.0, Bus/Truck=3.0) against capacity.',
  vc: 'Volume-to-capacity (v/c) ratio: corridor traffic volume divided by design capacity (1,000 PCU/h). Indicates congestion level.',
  los: 'Level of Service (LOS): qualitative roadway operational rating from A (free flow, v/c ≤ 0.2) to F (breakdown, v/c > 1.0).',
  hiddenObstacle: 'Hidden-obstacle approach event: a vehicle arriving at a queue whose tail is inside a sight-limited curve zone (±40 m). A safety risk proxy.',
  rescueHold: 'Rescue hold: corridor-wide all-red phase holding entrance traffic to grant emergency responders uninterrupted access and clearance.',
  freeSpeed: 'Free flow speed: nominal unimpeded speed along corridor tangent sections (30 km/h; 25 km/h at hairpin bends).',
  capacity: 'Corridor capacity: design threshold for the 3.0 km two-lane undivided hill road (1,000 PCU/h both directions).',
  latencyChain: 'Latency chain: ~25 s ± 5 s total elapsed time from bend sensor trigger to server inference and road-end ESP32 red light display.',
};

interface InfoTooltipProps {
  term?: 'pcu' | 'vc' | 'los' | 'hiddenObstacle' | 'rescueHold' | 'freeSpeed' | 'capacity' | 'latencyChain';
  text?: string;
  className?: string;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({ term, text, className = '' }) => {
  const [visible, setVisible] = useState(false);
  const explanation = text || (term ? PRESET_DEFINITIONS[term] : '');

  if (!explanation) return null;

  return (
    <span
      className={`relative inline-flex items-center align-middle ml-1 cursor-help ${className}`}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onClick={() => setVisible(!visible)}
      role="tooltip"
      aria-label={explanation}
    >
      <Info className="w-3.5 h-3.5 text-slate-400 hover:text-cyan-400 transition" />
      {visible && (
        <span className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 rounded-lg bg-slate-900/95 text-slate-200 text-xs font-normal border border-slate-700/80 shadow-2xl backdrop-blur-md pointer-events-none transition-all animate-in fade-in zoom-in-95">
          <span className="block text-[11px] leading-relaxed text-slate-300">
            {explanation}
          </span>
          <span className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 border-4 border-transparent border-t-slate-900" />
        </span>
      )}
    </span>
  );
};

