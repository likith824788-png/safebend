import React from 'react';

export type DataSourceType = 'Simulated' | 'Case study' | 'Live sensor';

interface SourceBadgeProps {
  source?: DataSourceType;
  className?: string;
  size?: 'xs' | 'sm';
}

export const SourceBadge: React.FC<SourceBadgeProps> = ({
  source = 'Case study',
  className = '',
  size = 'xs',
}) => {
  const sizeClasses = size === 'xs' ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-0.5';

  if (source === 'Live sensor') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 ${sizeClasses} ${className}`}
        title="Live telemetry packet streamed from physical ESP32 / sensor unit via Realtime Database"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" />
        Live sensor
      </span>
    );
  }

  if (source === 'Case study') {
    return null;
  }

  // Simulated
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 ${sizeClasses} ${className}`}
      title="Synthetically modeled in-memory simulation telemetry (Demo Mode)"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
      Simulated
    </span>
  );
};
