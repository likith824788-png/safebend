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
  const sizeClasses = size === 'xs' ? 'text-[9px] px-1.5 py-0.5' : 'text-[10px] px-2 py-0.5';

  if (source === 'Live sensor') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded font-mono font-semibold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 ${sizeClasses} ${className}`}
        title="Live telemetry packet streamed from physical ESP32 / sensor unit"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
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
      className={`inline-flex items-center gap-1 rounded font-mono font-semibold uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30 ${sizeClasses} ${className}`}
      title="Synthetically modeled in-browser simulation telemetry"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
      Simulated
    </span>
  );
};

