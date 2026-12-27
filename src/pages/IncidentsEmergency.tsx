import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertOctagon,
  CheckCircle2,
  Clock,
  MapPin,
  Lock,
  Sparkles,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { useAuth } from '../context/AuthContext';
import {
  getSensorLocation,
  formatIstTimestamp,
  SignalEvent,
} from '../services/signalControl';
import { SourceBadge } from '../components/common/SourceBadge';
import { Esp32OfflineState } from '../components/common/Esp32OfflineState';
import { EmergencyConfirmModal } from '../components/common/EmergencyConfirmModal';

export const IncidentsEmergency: React.FC = () => {
  const { user } = useAuth();
  const {
    dataMode,
    esp32Online,
    signalStatus,
    signalEvents,
    signalAcks,
    sensorMap,
    acknowledgeSignalEvent,
    applyHardwarePlan,
    controlState,
    addToast,
  } = useSimulation();

  const [ackingId, setAckingId] = useState<string | null>(null);
  const [emergencyModalOpen, setEmergencyModalOpen] = useState(false);
  const [sendingEmergency, setSendingEmergency] = useState(false);

  const canApplyEmergency = true;
  const sourceType = dataMode === 'live' ? 'Live sensor' : 'Simulated';
  const hardwareLive = dataMode === 'demo' || esp32Online;

  // Events sorted newest first
  const sortedEvents = [...signalEvents].sort((a, b) => b.ts - a.ts);

  // Critical alerts persist until acknowledged
  const unacknowledgedCritical = sortedEvents.filter(
    (ev) => ev.type === 'vehicle_blockage' && !signalAcks[ev.id]
  );

  const hasActiveBlockage = Boolean(hardwareLive && signalStatus?.blocked);
  const shouldSuggestEmergency =
    (hasActiveBlockage || unacknowledgedCritical.length > 0) &&
    !(hardwareLive && signalStatus?.hold);

  const handleAcknowledge = async (ev: SignalEvent) => {
    setAckingId(ev.id);
    try {
      await acknowledgeSignalEvent(ev.id);
      addToast(
        'Alert Acknowledged',
        `${getSensorLocation(ev.sensor, sensorMap)} (sensor ${ev.sensor}) recorded in /acks.`,
        'success'
      );
    } catch (err: any) {
      addToast('Acknowledge Failed', err?.message || 'Unable to write /acks entry.', 'error');
    } finally {
      setAckingId(null);
    }
  };

  const handleConfirmEmergency = async () => {
    setSendingEmergency(true);
    try {
      const seq = await applyHardwarePlan('emergency');
      addToast(
        'Emergency Plan Sent',
        `Emergency All-RED command dispatched to ESP32 (seq #${seq}).`,
        'warning'
      );
      setEmergencyModalOpen(false);
    } catch (err: any) {
      addToast('Command Failed', err?.message || 'Unable to send Emergency plan.', 'error');
    } finally {
      setSendingEmergency(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 motion-reduce:animate-none">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 font-mono-num">
              Incidents &amp; Emergency Response
            </h1>
            <SourceBadge source={sourceType} size="sm" />
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Realtime Database /events log &amp; operator acknowledgements (/acks)
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <span
            className={`px-3 py-1 rounded-full font-bold border ${
              unacknowledgedCritical.length > 0
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            Unacknowledged Critical: {unacknowledgedCritical.length}
          </span>
        </div>
      </div>

      {/* Live Connection Empty State when Live & Offline */}
      {dataMode === 'live' && !esp32Online && (
        <Esp32OfflineState title="ESP32 not connected" compact />
      )}

      {/* Suggested-Action Card on Blockage (Never switches automatically unless admin turned on autoEmergency) */}
      {shouldSuggestEmergency && (
        <div
          className="rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 border border-rose-200 p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
          role="region"
          aria-label="Suggested operator action"
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 border border-rose-200 flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 font-mono-num">
                  Consider Emergency plan
                </h2>
                <SourceBadge source={sourceType} />
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {signalStatus?.blocked && signalStatus?.blockSensor
                  ? `Vehicle blockage detected (possible): sensor ${signalStatus.blockSensor} — ${getSensorLocation(
                      signalStatus.blockSensor,
                      sensorMap
                    )}. `
                  : 'Unacknowledged possible vehicle blockage detected. '}
                {controlState?.autoEmergency
                  ? 'Auto-emergency policy is enabled in Settings.'
                  : 'Manual confirmation is required before switching signals to All-RED hold.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEmergencyModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm transition cursor-pointer flex-shrink-0"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Emergency Plan...</span>
          </button>
        </div>
      )}

      {/* Persistent Unacknowledged Critical Alerts Section */}
      {unacknowledgedCritical.length > 0 && (
        <div className="rounded-2xl bg-rose-50/60 border border-rose-200 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-rose-800 font-extrabold text-xs sm:text-sm font-mono uppercase tracking-wider">
              <AlertOctagon className="w-4 h-4 text-rose-600" />
              <span>Critical Alerts Requiring Acknowledgement ({unacknowledgedCritical.length})</span>
            </div>
            <SourceBadge source={sourceType} />
          </div>

          <div className="space-y-2.5">
            {unacknowledgedCritical.map((ev) => {
              const loc = getSensorLocation(ev.sensor, sensorMap);
              return (
                <div
                  key={`crit-${ev.id}`}
                  className="rounded-xl bg-white border border-rose-300 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-mono font-bold uppercase">
                        Critical
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-mono font-bold uppercase">
                        Detected
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900 font-mono-num">
                        Vehicle blockage detected (possible): {loc} (sensor {ev.sensor})
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {formatIstTimestamp(ev.ts)}
                      </span>
                      {ev.detail && <span>• {ev.detail}</span>}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={ackingId === ev.id}
                    onClick={() => handleAcknowledge(ev)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-60 flex-shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{ackingId === ev.id ? 'Saving...' : 'Acknowledge'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Complete /events Timeline Table / List (Newest First) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 font-mono uppercase tracking-wider">
              Hardware Blockage Events Feed
            </h2>
            <SourceBadge source={sourceType} />
          </div>
          <span className="text-xs font-mono text-slate-500">
            Showing {sortedEvents.length} event{sortedEvents.length === 1 ? '' : 's'} (newest first, IST)
          </span>
        </div>

        {sortedEvents.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-bold text-slate-800">No blockage events recorded</p>
            <p className="text-xs text-slate-500 font-mono">
              {dataMode === 'live'
                ? 'Listening on Realtime Database /events for Arduino Uno + ESP32 IR notifications.'
                : 'Inject Scenario 5 (Accidents Happened) or 6 (Vehicle Stoppage Detected) from the header to preview simulated events.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedEvents.map((ev) => {
              const isBlockage = ev.type === 'vehicle_blockage';
              const ack = signalAcks[ev.id];
              const loc = getSensorLocation(ev.sensor, sensorMap);

              return (
                <div
                  key={ev.id}
                  className={`rounded-xl border p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 transition ${
                    isBlockage && !ack
                      ? 'bg-rose-50/40 border-rose-200'
                      : 'bg-slate-50/70 border-slate-200'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Severity Chip */}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                          isBlockage
                            ? 'bg-rose-100 text-rose-800 border-rose-200'
                            : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {isBlockage ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {isBlockage ? 'Critical' : 'Resolved'}
                      </span>

                      {/* Status: Detected / Cleared */}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                          isBlockage
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {isBlockage ? 'Detected' : 'Cleared'}
                      </span>

                      {/* Mapped Location */}
                      <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-slate-900">
                        <MapPin className="w-3.5 h-3.5 text-violet-600 flex-shrink-0" />
                        <span>
                          {loc} (sensor {ev.sensor})
                        </span>
                      </span>

                      <SourceBadge source={sourceType} />
                    </div>

                    <div className="text-[11px] font-mono text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {formatIstTimestamp(ev.ts)}
                      </span>
                      <span>Source: {ev.source}</span>
                      {ev.detail && <span>• {ev.detail}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {ack ? (
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          Acked by {ack.acknowledgedBy} ({formatIstTimestamp(ack.acknowledgedAt)})
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={ackingId === ev.id}
                        onClick={() => handleAcknowledge(ev)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{ackingId === ev.id ? 'Saving...' : 'Acknowledge'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Same Emergency Confirmation Modal as Signal Control */}
      <EmergencyConfirmModal
        open={emergencyModalOpen}
        loading={sendingEmergency}
        onCancel={() => setEmergencyModalOpen(false)}
        onConfirm={handleConfirmEmergency}
      />
    </div>
  );
};
