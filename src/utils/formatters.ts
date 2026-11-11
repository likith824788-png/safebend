export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-IN').format(num);
}

export function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 30) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export function getStatusColor(status: string): {
  bg: string;
  text: string;
  border: string;
  glow?: string;
  dot: string;
} {
  switch (status.toLowerCase()) {
    case 'critical':
      return {
        bg: 'bg-red-950/40',
        text: 'text-red-400',
        border: 'border-red-500/50',
        glow: 'shadow-[0_0_15px_rgba(239,68,68,0.35)]',
        dot: 'bg-red-500',
      };
    case 'congestion':
    case 'high':
      return {
        bg: 'bg-orange-950/40',
        text: 'text-orange-400',
        border: 'border-orange-500/50',
        glow: 'shadow-[0_0_15px_rgba(249,115,22,0.3)]',
        dot: 'bg-orange-500',
      };
    case 'caution':
    case 'warning':
    case 'medium':
      return {
        bg: 'bg-amber-950/40',
        text: 'text-amber-400',
        border: 'border-amber-500/50',
        glow: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
        dot: 'bg-amber-500',
      };
    case 'normal':
    case 'low':
    case 'optimal':
    case 'online':
    default:
      return {
        bg: 'bg-emerald-950/40',
        text: 'text-emerald-400',
        border: 'border-emerald-500/40',
        glow: 'shadow-[0_0_10px_rgba(16,185,129,0.2)]',
        dot: 'bg-emerald-500',
      };
  }
}
