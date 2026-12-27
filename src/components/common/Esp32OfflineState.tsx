import React from 'react';
import { WifiOff, RefreshCw, Play, AlertTriangle, LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useSimulation } from '../../context/SimulationContext';
import { useAuth } from '../../context/AuthContext';

interface Esp32OfflineStateProps {
  title?: string;
  compact?: boolean;
}

export const Esp32OfflineState: React.FC<Esp32OfflineStateProps> = ({
  title = 'ESP32 not connected',
  compact = false,
}) => {
  const navigate = useNavigate();
  const { rtdbLoading, rtdbError, retryRtdb, setDataMode } = useSimulation();
  const { user } = useAuth();

  if (rtdbLoading) {
    return (
      <div
        className={`rounded-2xl bg-white border border-slate-200 shadow-sm ${
          compact ? 'p-4' : 'p-6'
        } space-y-3 animate-pulse motion-reduce:animate-none`}
        aria-busy="true"
        aria-label="Loading live ESP32 telemetry"
      >
        <div className="flex items-center justify-between">
          <div className="h-4 w-48 bg-slate-200 rounded" />
          <div className="h-5 w-24 bg-slate-200 rounded-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="h-24 bg-slate-100 rounded-xl" />
          <div className="h-24 bg-slate-100 rounded-xl" />
        </div>
      </div>
    );
  }

  const isAuthError = Boolean(
    rtdbError && /permission_denied|permission denied|unauthorized/i.test(rtdbError)
  );

  return (
    <div
      className={`rounded-2xl bg-white border ${
        rtdbError ? 'border-rose-200 bg-rose-50/30' : 'border-slate-200'
      } shadow-sm ${compact ? 'p-4' : 'p-6 sm:p-8'} text-center space-y-4`}
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600">
        {rtdbError ? (
          <AlertTriangle className="w-6 h-6 text-rose-600" />
        ) : (
          <WifiOff className="w-6 h-6 text-slate-500" />
        )}
      </div>

      <div className="space-y-1.5 max-w-lg mx-auto">
        <h3 className="text-base sm:text-lg font-extrabold text-slate-900 font-mono-num">
          {title}
        </h3>
        {rtdbError ? (
          <p className="text-xs text-rose-700 font-mono leading-relaxed">
            Realtime Database error: {rtdbError}
            {isAuthError && user?.isDemoUser
              ? ' — Sign in with your Firebase account to read live hardware data.'
              : ''}
          </p>
        ) : (
          <p className="text-xs text-slate-600 leading-relaxed">
            No live heartbeat received from <code className="px-1 py-0.5 bg-slate-100 rounded">/status</code> within
            the last 15 seconds (server time verified). Stale values are hidden so offline readings are never shown as live.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setDataMode('demo')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Switch to Demo Mode</span>
        </button>

        <button
          type="button"
          onClick={retryRtdb}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>

        {isAuthError && (
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </div>
  );
};

