import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sliders,
  Cpu,
  ShieldAlert,
  Clock,
  Info,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  RefreshCw,
  Timer,
  Radio,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { useAuth } from '../context/AuthContext';
import {
  SignalPlan,
  SignalHeadColor,
  computeAdaptiveGreen,
  formatIstTimestamp,
} from '../services/signalControl';
import { SourceBadge } from '../components/common/SourceBadge';
import { Esp32OfflineState } from '../components/common/Esp32OfflineState';
import { EmergencyConfirmModal } from '../components/common/EmergencyConfirmModal';
import { SignalReferenceCharts } from '../components/signals/SignalReferenceCharts';

interface CommandFeedback {
  seq: number;
  plan: SignalPlan;
  state: 'sending' | 'sent' | 'applied' | 'timeout';
  retryPayload?: () => Promise<void>;
  errorMessage?: string;
}

const HeadVisual: React.FC<{
  endLabel: string;
  title: string;
  color: SignalHeadColor;
  queue: number;
  greenS: number;
  remainingS: number;
  hold: boolean;
  fallback: boolean;
  onForceGreen?: () => void;
  onForceRed?: () => void;
  onToggle?: () => void;
}> = ({
  endLabel,
  title,
  color,
  queue,
  greenS,
  remainingS,
  hold,
  fallback,
  onForceGreen,
  onForceRed,
  onToggle,
}) => {
  const effectiveLabel = fallback ? 'FLASHING AMBER' : color;
  const badgeStyle =
    fallback || color === 'YELLOW'
      ? 'bg-amber-50 text-amber-800 border-amber-300'
      : color === 'GREEN'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
      : 'bg-rose-50 text-rose-800 border-rose-300';

  const StateIcon =
    fallback || color === 'YELLOW'
      ? AlertTriangle
      : color === 'GREEN'
      ? CheckCircle2
      : OctagonAlert;

  return (
    <div
      className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-4"
      role="region"
      aria-label={`${title}: signal ${effectiveLabel}, estimated queue ${queue} vehicles, green time ${greenS} seconds, ${remainingS} seconds remaining`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-bold">
            {endLabel}
          </span>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 font-mono-num">
            {title}
          </h3>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-mono font-extrabold uppercase ${badgeStyle}`}
        >
          <StateIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{effectiveLabel}</span>
        </span>
      </div>

      {/* Physical 3-Aspect Signal Head Indicator */}
      <div className="flex items-center gap-4 sm:gap-5">
        <div
          className="flex flex-col items-center gap-2 p-2.5 rounded-2xl bg-slate-900 border border-slate-700 shadow-inner"
          aria-hidden="true"
        >
          <span
            className={`w-6 h-6 rounded-full border ${
              !fallback && color === 'RED'
                ? 'bg-rose-500 border-rose-300 shadow-[0_0_12px_rgba(244,63,94,0.85)]'
                : 'bg-slate-800 border-slate-700 opacity-35'
            }`}
          />
          <span
            className={`w-6 h-6 rounded-full border ${
              fallback || color === 'YELLOW'
                ? `bg-amber-400 border-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.85)] ${
                    fallback ? 'animate-pulse motion-reduce:animate-none' : ''
                  }`
                : 'bg-slate-800 border-slate-700 opacity-35'
            }`}
          />
          <span
            className={`w-6 h-6 rounded-full border ${
              !fallback && color === 'GREEN'
                ? 'bg-emerald-500 border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.85)]'
                : 'bg-slate-800 border-slate-700 opacity-35'
            }`}
          />
        </div>

        <div className="flex-1 grid grid-cols-3 gap-2 font-mono">
          <div className="p-2.5 rounded-xl bg-white border border-slate-200">
            <span className="block text-[10px] uppercase text-slate-500 font-semibold">
              Estimated queue
            </span>
            <span className="text-base sm:text-lg font-black text-slate-900 font-mono-num">
              {queue} veh
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-white border border-slate-200">
            <span className="block text-[10px] uppercase text-slate-500 font-semibold">
              Green time
            </span>
            <span className="text-base sm:text-lg font-black text-blue-700 font-mono-num">
              {greenS} s
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-white border border-slate-200">
            <span className="block text-[10px] uppercase text-slate-500 font-semibold">
              Remaining
            </span>
            <span className="text-base sm:text-lg font-black text-violet-700 font-mono-num">
              {hold ? 'HOLD' : `${remainingS} s`}
            </span>
          </div>
        </div>
      </div>

      {/* Direct Interactive Signal Controls */}
      <div className="pt-2.5 border-t border-slate-200 flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-mono uppercase text-slate-500 font-bold mr-1">
          Direct Override:
        </span>
        <button
          type="button"
          onClick={onForceGreen}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[11px] font-bold transition cursor-pointer active:scale-95 shadow-2xs"
          title="Force this signal to GREEN for 40 seconds"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Force GREEN (40s)
        </button>

        <button
          type="button"
          onClick={onForceRed}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-[11px] font-bold transition cursor-pointer active:scale-95 shadow-2xs"
          title="Force this signal to RED for 40 seconds"
        >
          <span className="w-2 h-2 rounded-full bg-rose-500" />
          Force RED (40s)
        </button>

        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-250 text-slate-800 text-[11px] font-bold transition cursor-pointer active:scale-95 shadow-2xs"
          title="Toggle signal between GREEN and RED"
        >
          <RefreshCw className="w-3 h-3 text-slate-600" />
          Toggle Signal
        </button>
      </div>
    </div>
  );
};

export const SignalControl: React.FC = () => {
  const { user } = useAuth();
  const {
    dataMode,
    signalStatus,
    esp32Online,
    applyHardwarePlan,
    controlState,
    addToast,
    entryASignal,
    entryBSignal,
    activeSignalPlan,
    setSignalState,
    manualToggleSignal,
  } = useSimulation();

  // Fixed plan editable inputs (defaults 45, 5, 8 -> cycle 116 s)
  const [fixedGreen, setFixedGreen] = useState<number>(45);
  const [fixedAmber, setFixedAmber] = useState<number>(5);
  const [fixedAllRed, setFixedAllRed] = useState<number>(8);

  // Custom plan inputs (validated: green 5..120, amber 3..10, red 10..300, target A/B/both)
  const [customGreen, setCustomGreen] = useState<number>(30);
  const [customAmber, setCustomAmber] = useState<number>(5);
  const [customRed, setCustomRed] = useState<number>(45);
  const [customTarget, setCustomTarget] = useState<'A' | 'B' | 'both'>('both');

  // Adaptive tooltip visibility
  const [showAdaptiveInfo, setShowAdaptiveInfo] = useState<boolean>(false);

  // Emergency confirm modal
  const [emergencyModalOpen, setEmergencyModalOpen] = useState<boolean>(false);
  const [sendingEmergency, setSendingEmergency] = useState<boolean>(false);

  // Sync Fixed/Custom defaults when /control loads initially
  const controlSyncedRef = useRef(false);
  useEffect(() => {
    if (controlState && !controlSyncedRef.current) {
      controlSyncedRef.current = true;
      if (controlState.fixed) {
        setFixedGreen(controlState.fixed.green ?? 45);
        setFixedAmber(controlState.fixed.amber ?? 5);
        setFixedAllRed(controlState.fixed.allRed ?? 8);
      }
      if (controlState.custom) {
        setCustomGreen(controlState.custom.green ?? 30);
        setCustomAmber(controlState.custom.amber ?? 5);
        setCustomRed(controlState.custom.red ?? 45);
        setCustomTarget(controlState.custom.target ?? 'both');
      }
    }
  }, [controlState]);

  // Command feedback tracker
  const [feedback, setFeedback] = useState<CommandFeedback | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingTimeout = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => () => clearPendingTimeout(), []);

  // Watch ackSeq from ESP32 /status
  useEffect(() => {
    if (!feedback || feedback.state !== 'sent') return;
    if (signalStatus && signalStatus.ackSeq === feedback.seq) {
      clearPendingTimeout();
      setFeedback((prev) => (prev ? { ...prev, state: 'applied' } : null));
      addToast(
        'Applied by ESP32',
        `Plan "${feedback.plan.toUpperCase()}" acknowledged (seq #${feedback.seq}).`,
        'success'
      );
    }
  }, [signalStatus, feedback, addToast]);

  const sendPlanCommand = useCallback(
    async (
      plan: SignalPlan,
      execute: () => Promise<number>,
      retryFn: () => Promise<void>
    ) => {
      clearPendingTimeout();
      setFeedback({ seq: 0, plan, state: 'sending', retryPayload: retryFn });
      try {
        const seq = await execute();

        if (dataMode === 'live' && esp32Online) {
          setFeedback({ seq, plan, state: 'sent', retryPayload: retryFn });
          timeoutRef.current = setTimeout(() => {
            setFeedback((prev) => {
              if (!prev || prev.seq !== seq || prev.state !== 'sent') return prev;
              addToast(
                'ESP32 not responding',
                `Command "${plan.toUpperCase()}" (seq #${seq}) timed out after 10 s.`,
                'error'
              );
              return { ...prev, state: 'timeout' };
            });
          }, 10000);
        } else {
          setFeedback({ seq, plan, state: 'applied', retryPayload: retryFn });
          addToast(
            'Plan Applied to Cloud',
            `Plan "${plan.toUpperCase()}" active in Realtime Database /control (seq #${seq}).`,
            'success'
          );
        }
      } catch (err: any) {
        const msg = err?.message || 'Failed to write /control to Realtime Database.';
        setFeedback({
          seq: 0,
          plan,
          state: 'timeout',
          retryPayload: retryFn,
          errorMessage: msg,
        });
        addToast('Command Failed', msg, 'error');
      }
    },
    [dataMode, esp32Online, addToast]
  );

  // Manual signal controls
  const handleManualSignalChange = async (target: 'entryA' | 'entryB', color: 'green' | 'red') => {
    await setSignalState(target, color, 40);
    addToast(
      'Signal Override Applied',
      `${target === 'entryA' ? 'Entry A' : 'Entry B'} forced to ${color.toUpperCase()} (40s).`,
      'success'
    );
  };

  const handleManualToggle = (target: 'entryA' | 'entryB') => {
    manualToggleSignal(target);
    addToast(
      'Signal Toggled',
      `${target === 'entryA' ? 'Entry A' : 'Entry B'} toggled between GREEN and RED.`,
      'info'
    );
  };

  // Plan Handlers
  const handleApplyFixed = async () => {
    const g = Math.max(5, Math.min(120, Math.round(Number(fixedGreen) || 45)));
    const a = Math.max(3, Math.min(10, Math.round(Number(fixedAmber) || 5)));
    const r = Math.max(2, Math.min(30, Math.round(Number(fixedAllRed) || 8)));
    setFixedGreen(g);
    setFixedAmber(a);
    setFixedAllRed(r);
    await sendPlanCommand(
      'fixed',
      () => applyHardwarePlan('fixed', { fixed: { green: g, amber: a, allRed: r } }),
      handleApplyFixed
    );
  };

  const handleApplyAdaptive = async () => {
    await sendPlanCommand(
      'adaptive',
      () => applyHardwarePlan('adaptive'),
      handleApplyAdaptive
    );
  };

  const handleConfirmEmergency = async () => {
    setSendingEmergency(true);
    try {
      await sendPlanCommand(
        'emergency',
        () => applyHardwarePlan('emergency'),
        async () => {
          await sendPlanCommand(
            'emergency',
            () => applyHardwarePlan('emergency'),
            handleConfirmEmergency
          );
        }
      );
      setEmergencyModalOpen(false);
    } finally {
      setSendingEmergency(false);
    }
  };

  // Custom validation
  const customErrors: string[] = [];
  if (!Number.isFinite(customGreen) || customGreen < 5 || customGreen > 120) {
    customErrors.push('Green must be 5 to 120 s.');
  }
  if (!Number.isFinite(customAmber) || customAmber < 3 || customAmber > 10) {
    customErrors.push('Amber must be 3 to 10 s.');
  }
  if (!Number.isFinite(customRed) || customRed < 10 || customRed > 300) {
    customErrors.push('Red must be 10 to 300 s.');
  }
  const customValid = customErrors.length === 0;

  const handleApplyCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customValid) return;
    const payload = {
      green: Math.round(customGreen),
      amber: Math.round(customAmber),
      red: Math.round(customRed),
      target: customTarget,
    };
    await sendPlanCommand(
      'custom',
      () => applyHardwarePlan('custom', { custom: payload }),
      async () => {
        await sendPlanCommand(
          'custom',
          () => applyHardwarePlan('custom', { custom: payload }),
          async () => {}
        );
      }
    );
  };

  const activePlan = (signalStatus?.plan || controlState?.plan || activeSignalPlan || 'fixed').toLowerCase();
  const wantPlan = signalStatus?.wantPlan || controlState?.plan || activePlan;
  const planSyncPending = Boolean(
    esp32Online && signalStatus && signalStatus.plan !== signalStatus.wantPlan
  );

  // Computed Fixed cycle: 2 * (green + amber + allRed); Red = other end's green + amber + clearance
  const fixedOtherRed = (Number(fixedGreen) || 0) + (Number(fixedAmber) || 0) + (Number(fixedAllRed) || 0);
  const fixedTotalCycle = 2 * fixedOtherRed;

  const hardwareLive = dataMode === 'demo' || esp32Online;
  const canApplyEmergency = true;
  const sourceType = dataMode === 'live' ? 'Live sensor' : 'Simulated';

  // Effective signal head states with fallbacks for zero downtime
  const effectiveStateA: SignalHeadColor = signalStatus
    ? signalStatus.fallback
      ? 'YELLOW'
      : signalStatus.A.state
    : (entryASignal.state.toUpperCase() as SignalHeadColor);

  const effectiveStateB: SignalHeadColor = signalStatus
    ? signalStatus.fallback
      ? 'YELLOW'
      : signalStatus.B.state
    : (entryBSignal.state.toUpperCase() as SignalHeadColor);

  const effectiveQueueA = signalStatus?.A?.queue ?? entryASignal.currentQueueVehicles;
  const effectiveQueueB = signalStatus?.B?.queue ?? entryBSignal.currentQueueVehicles;
  const effectiveGreenA = signalStatus?.A?.green ?? entryASignal.currentGreenSeconds;
  const effectiveGreenB = signalStatus?.B?.green ?? entryBSignal.currentGreenSeconds;
  const effectiveRemainingA = signalStatus?.remainingS ?? entryASignal.remainingSeconds;
  const effectiveRemainingB = signalStatus?.remainingS ?? entryBSignal.remainingSeconds;
  const effectiveHold = Boolean(
    signalStatus?.hold || (activeSignalPlan as string) === 'emergency' || (activeSignalPlan as string) === 'emergency_hold'
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-200 motion-reduce:animate-none">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 font-mono-num">
              Adaptive Signal Timing &amp; Control
            </h1>
            <SourceBadge source={sourceType} size="sm" />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time ESP32 two-end signal telemetry via Firebase Realtime Database (/control &amp; /status)
          </p>
        </div>

        {/* Active Plan Chip & Command Feedback Chip */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-xs text-xs font-mono">
            <Sliders className="w-3.5 h-3.5 text-violet-600" />
            <span className="text-slate-500 font-semibold">Active:</span>
            <span className="font-black text-slate-900 uppercase">
              {activePlan ? activePlan : 'Offline'}
            </span>
            {planSyncPending && (
              <span className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                <Loader2 className="w-3 h-3 animate-spin motion-reduce:animate-none" />
                Waiting for ESP32... ({wantPlan})
              </span>
            )}
          </div>

          {feedback && (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono font-bold shadow-xs ${
                feedback.state === 'applied'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : feedback.state === 'timeout'
                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                  : 'bg-blue-50 text-blue-800 border-blue-200'
              }`}
            >
              {(feedback.state === 'sending' || feedback.state === 'sent') && (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin motion-reduce:animate-none" />
                  <span>
                    {feedback.state === 'sending' ? 'Sending...' : `Sent (seq #${feedback.seq})`}
                  </span>
                </>
              )}
              {feedback.state === 'applied' && (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Applied by ESP32</span>
                </>
              )}
              {feedback.state === 'timeout' && (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                  <span>{feedback.errorMessage || 'ESP32 not responding'}</span>
                  {feedback.retryPayload && (
                    <button
                      type="button"
                      onClick={() => feedback.retryPayload?.()}
                      className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SECTION 1: LIVE SIGNAL HEADS (END A & END B) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm font-bold text-slate-900 font-mono uppercase tracking-wider">
              Live Signal Heads (End A &amp; End B)
            </h2>
            <SourceBadge source={sourceType} />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-600">
            <span>
              Phase:{' '}
              <strong className="text-slate-900">
                {signalStatus?.phase ||
                  (effectiveStateA === 'GREEN'
                    ? 'A_GREEN'
                    : effectiveStateB === 'GREEN'
                    ? 'B_GREEN'
                    : 'ALL_RED')}
              </strong>
            </span>
            <span>•</span>
            <span>
              Updated:{' '}
              <strong className="text-slate-800">
                {signalStatus ? formatIstTimestamp(signalStatus.updatedAt) : 'Live Cloud Connected'}
              </strong>
            </span>
          </div>
        </div>

        {dataMode === 'live' && !esp32Online && (
          <div className="p-3 rounded-xl bg-violet-50 border border-violet-200 text-violet-900 text-xs font-mono flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-violet-600 animate-pulse flex-shrink-0" />
              <span>
                <strong>Live Cloud Control Active:</strong> Direct signal overrides and plans write immediately to Realtime Database (<code className="bg-violet-100 px-1 py-0.5 rounded text-violet-800 font-bold">/control</code>).
              </span>
            </div>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white border border-violet-200 text-violet-700 font-bold">
              ESP32 Standby
            </span>
          </div>
        )}

        {/* Emergency Hold / Clearance / Fallback Status Banners */}
        {signalStatus?.fallback && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-mono font-bold flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>ESP32 lost the cloud: flashing amber</span>
          </div>
        )}

        {signalStatus && signalStatus.clearanceLeftS > 0 && (
          <div
            role="status"
            className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-mono font-bold flex items-center gap-2"
          >
            <Timer className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>
              Road-clear check: {signalStatus.clearanceLeftS}s remaining, signals stay RED
            </span>
          </div>
        )}

        {effectiveHold && (!signalStatus || signalStatus.clearanceLeftS <= 0) && (
          <div
            role="status"
            className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-mono font-bold flex items-center gap-2"
          >
            <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>Emergency hold active</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <HeadVisual
            endLabel="End A • Chainage 0 m"
            title="Entry A (Foothills - Chithirai)"
            color={effectiveStateA}
            queue={effectiveQueueA}
            greenS={effectiveGreenA}
            remainingS={effectiveRemainingA}
            hold={effectiveHold}
            fallback={Boolean(signalStatus?.fallback)}
            onForceGreen={() => handleManualSignalChange('entryA', 'green')}
            onForceRed={() => handleManualSignalChange('entryA', 'red')}
            onToggle={() => handleManualToggle('entryA')}
          />
          <HeadVisual
            endLabel="End B • Chainage 3,000 m"
            title="Entry B (Summit - Alagar Koil)"
            color={effectiveStateB}
            queue={effectiveQueueB}
            greenS={effectiveGreenB}
            remainingS={effectiveRemainingB}
            hold={effectiveHold}
            fallback={Boolean(signalStatus?.fallback)}
            onForceGreen={() => handleManualSignalChange('entryB', 'green')}
            onForceRed={() => handleManualSignalChange('entryB', 'red')}
            onToggle={() => handleManualToggle('entryB')}
          />
        </div>
      </div>

      {/* SECTION 2: 4 PLANS (FIXED, ADAPTIVE, EMERGENCY, AND CUSTOM) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Fixed Plan */}
        <div
          className={`rounded-2xl bg-white border p-5 shadow-sm flex flex-col justify-between space-y-4 ${
            activePlan === 'fixed' ? 'border-orange-400 ring-1 ring-orange-200' : 'border-slate-200'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-orange-50 border border-orange-200 text-orange-600">
                  <Clock className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Fixed Plan</h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Equal split cycle = 2 × (green + amber + all-red)
                  </p>
                </div>
              </div>
              {activePlan === 'fixed' && (
                <span className="px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-[10px] font-mono font-bold uppercase">
                  Active
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs font-mono">
              <label className="space-y-1">
                <span className="block text-[10px] uppercase text-slate-500 font-bold">Green (s)</span>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={fixedGreen}
                  onChange={(e) => setFixedGreen(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[10px] uppercase text-slate-500 font-bold">Amber (s)</span>
                <input
                  type="number"
                  min={3}
                  max={10}
                  value={fixedAmber}
                  onChange={(e) => setFixedAmber(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[10px] uppercase text-slate-500 font-bold">All-Red (s)</span>
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={fixedAllRed}
                  onChange={(e) => setFixedAllRed(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                />
              </label>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-600">
                Red (other end&apos;s green + amber + clearance):{' '}
                <strong className="text-slate-900">{fixedOtherRed} s</strong>
              </span>
              <span className="text-orange-700 font-bold">
                Total cycle: {fixedTotalCycle} s
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyFixed}
            className="w-full py-2.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            Apply Fixed Plan
          </button>
        </div>

        {/* Card 2: Adaptive Plan */}
        <div
          className={`rounded-2xl bg-white border p-5 shadow-sm flex flex-col justify-between space-y-4 ${
            activePlan === 'adaptive' ? 'border-blue-400 ring-1 ring-blue-200' : 'border-slate-200'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-600">
                  <Cpu className="w-5 h-5" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">Adaptive Plan</h3>
                    <SourceBadge source={sourceType} />
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 relative">
                    <span className="text-[11px] font-mono text-slate-600">
                      Formula: <strong className="text-blue-700">clamp(2.5Q+5, 10, 60)</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAdaptiveInfo((v) => !v)}
                      aria-label="Explain adaptive green formula"
                      aria-expanded={showAdaptiveInfo}
                      className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-100 text-blue-700 hover:bg-blue-200 text-[10px] font-bold cursor-pointer"
                    >
                      <Info className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
              {activePlan === 'adaptive' && (
                <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-mono font-bold uppercase">
                  Active
                </span>
              )}
            </div>

            {showAdaptiveInfo && (
              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-900 font-mono">
                Green time per approach is bounded between 10 s and 60 s using queue length Q:
                Green = clamp(2.5 × Q + 5, 10, 60).
                {hardwareLive && signalStatus && (
                  <div className="mt-1 text-blue-700">
                    Current formula preview: End A = {computeAdaptiveGreen(signalStatus.A.queue)} s •
                    End B = {computeAdaptiveGreen(signalStatus.B.queue)} s
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 font-mono">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] uppercase text-slate-500 font-bold block">
                  Live Green A
                </span>
                <span className="text-lg font-black text-blue-700 font-mono-num">
                  {hardwareLive && signalStatus ? `${signalStatus.A.green} s` : '—'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] uppercase text-slate-500 font-bold block">
                  Live Green B
                </span>
                <span className="text-lg font-black text-blue-700 font-mono-num">
                  {hardwareLive && signalStatus ? `${signalStatus.B.green} s` : '—'}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyAdaptive}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            Apply Adaptive Plan
          </button>
        </div>

        {/* Card 3: Emergency Plan */}
        <div
          className={`rounded-2xl bg-white border p-5 shadow-sm flex flex-col justify-between space-y-4 ${
            activePlan === 'emergency' ? 'border-rose-400 ring-1 ring-rose-200' : 'border-slate-200'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600">
                  <ShieldAlert className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Emergency Plan</h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    All-RED corridor lock • Instant all-red hold
                  </p>
                </div>
              </div>
              {activePlan === 'emergency' && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-mono font-bold uppercase">
                  Active
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs text-rose-900 space-y-1 font-mono">
              <p className="font-bold">All-RED Hold &amp; Release Protocol:</p>
              <p className="text-[11px] text-rose-800">
                Both ends hold RED indefinitely until you apply another plan. Releasing runs a mandatory{' '}
                <strong>60 s road-clear check</strong> while signals stay RED.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEmergencyModalOpen(true)}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition cursor-pointer active:scale-[0.99]"
          >
            Apply Emergency Plan
          </button>
        </div>

        {/* Card 4: Custom Plan */}
        <form
          onSubmit={handleApplyCustom}
          className={`rounded-2xl bg-white border p-5 shadow-sm flex flex-col justify-between space-y-4 ${
            activePlan === 'custom' ? 'border-violet-400 ring-1 ring-violet-200' : 'border-slate-200'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-violet-50 border border-violet-200 text-violet-600">
                  <Sliders className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Custom Plan</h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Green 5–120 s • Amber 3–10 s • Red 10–300 s
                  </p>
                </div>
              </div>
              {activePlan === 'custom' && (
                <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[10px] font-mono font-bold uppercase">
                  Active
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
              <label className="space-y-1">
                <span className="block text-[10px] uppercase text-slate-500 font-bold">Green (5–120)</span>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={customGreen}
                  onChange={(e) => setCustomGreen(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[10px] uppercase text-slate-500 font-bold">Amber (3–10)</span>
                <input
                  type="number"
                  min={3}
                  max={10}
                  value={customAmber}
                  onChange={(e) => setCustomAmber(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[10px] uppercase text-slate-500 font-bold">Red (10–300)</span>
                <input
                  type="number"
                  min={10}
                  max={300}
                  value={customRed}
                  onChange={(e) => setCustomRed(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                />
              </label>
              <label className="space-y-1">
                <span className="block text-[10px] uppercase text-slate-500 font-bold">Target</span>
                <select
                  value={customTarget}
                  onChange={(e) => setCustomTarget(e.target.value as 'A' | 'B' | 'both')}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                >
                  <option value="both">Both</option>
                  <option value="A">End A</option>
                  <option value="B">End B</option>
                </select>
              </label>
            </div>

            {!customValid && (
              <p className="text-[11px] font-mono text-rose-600 font-semibold" role="alert">
                {customErrors.join(' ')}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!customValid}
            className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            Apply Custom Plan
          </button>
        </form>
      </div>

      {/* Empirical 24-Hour & Demand Sweep Reference Charts */}
      <SignalReferenceCharts />

      {/* Emergency Confirm Modal */}
      <EmergencyConfirmModal
        open={emergencyModalOpen}
        loading={sendingEmergency}
        onCancel={() => setEmergencyModalOpen(false)}
        onConfirm={handleConfirmEmergency}
      />
    </div>
  );
};
