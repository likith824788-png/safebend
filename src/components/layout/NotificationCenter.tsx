import React, { useState } from 'react';
import {
  X,
  Bell,
  Mail,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Send,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import { emailDispatchService } from '../../services/emailService';
import { EmailLogEntry } from '../../types/alert';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({ isOpen, onClose }) => {
  const { alerts, addToast } = useSimulation();
  const [activeTab, setActiveTab] = useState<'alerts' | 'emails'>('alerts');
  const [emailLogs, setEmailLogs] = useState<EmailLogEntry[]>(emailDispatchService.getEmailLogs());

  if (!isOpen) return null;

  const refreshLogs = () => {
    setEmailLogs([...emailDispatchService.getEmailLogs()]);
  };

  const handleTestEmail = async () => {
    const success = await emailDispatchService.sendTestEmail('control-room@safebend.madurai.gov.in');
    refreshLogs();
    if (success) {
      addToast('Test Email Dispatched', 'Dispatched test payload via backend proxy service.', 'success');
    } else {
      addToast('Email Dispatch Queued', 'Recorded in local delivery log.', 'info');
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[440px] bg-white border-l border-slate-200 shadow-2xl flex flex-col font-sans">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-2 bg-amber-50 border border-amber-200 rounded-lg text-amber-600">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Notifications & Dispatch Hub</h3>
            <p className="text-xs text-slate-500">Real-time alerts and Resend email audit trail</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 bg-white px-4">
        <button
          onClick={() => setActiveTab('alerts')}
          className={`py-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'alerts'
              ? 'border-violet-600 text-violet-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Active Alerts</span>
          <span className="ml-1 px-1.5 py-0.2 bg-slate-100 text-slate-700 rounded-full text-[10px] font-bold">
            {alerts.length}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('emails');
            refreshLogs();
          }}
          className={`py-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'emails'
              ? 'border-violet-600 text-violet-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Email Logs (Resend)</span>
          <span className="ml-1 px-1.5 py-0.2 bg-slate-100 text-slate-700 rounded-full text-[10px] font-bold">
            {emailLogs.length}
          </span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
        {activeTab === 'alerts' ? (
          alerts.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500 opacity-90" />
              <p className="font-semibold text-slate-700">No active anomalies or blockage alerts.</p>
              <p className="text-xs text-slate-500 mt-1">Corridor B1-B8 functioning within normal parameters.</p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-3 rounded-xl border text-xs space-y-1.5 shadow-xs ${
                  alert.severity === 'critical'
                    ? 'bg-rose-50 border-rose-200 text-rose-900'
                    : alert.severity === 'high'
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-white border-slate-200 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                    {alert.title}
                  </span>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full font-bold bg-white/80 border border-current">
                    {alert.severity}
                  </span>
                </div>
                <p className="text-slate-700 text-[11px] leading-relaxed">{alert.message}</p>
                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1.5 border-t border-slate-200/60">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    {alert.timeAgo || new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                  {alert.bendId && (
                    <span className="bg-slate-100 px-2 py-0.5 rounded font-mono font-semibold text-violet-700">
                      Bend: {alert.bendId}
                    </span>
                  )}
                </div>
              </div>
            ))
          )
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-500 font-semibold">Resend Relay Proxy Logs</span>
              <div className="flex gap-2">
                <button
                  onClick={refreshLogs}
                  className="p-1 hover:bg-slate-200 rounded text-slate-500 hover:text-slate-800 cursor-pointer"
                  title="Refresh Logs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleTestEmail}
                  className="text-xs px-2.5 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-semibold flex items-center gap-1 shadow-xs cursor-pointer"
                >
                  <Send className="w-3 h-3" /> Test
                </button>
              </div>
            </div>

            {emailLogs.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-sm">
                <Mail className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                <p className="font-semibold text-slate-700">No email dispatches recorded yet.</p>
                <p className="text-xs text-slate-500 mt-1">
                  Emails trigger on verified emergency or blockage events.
                </p>
              </div>
            ) : (
              emailLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1.5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 truncate max-w-[240px]">
                      {log.subject}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                        log.status === 'sent' || log.status === 'delivered'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : log.status === 'rate_limited'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : log.status === 'failed'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    To: <span className="text-slate-800 font-mono font-medium">{log.recipient}</span>
                  </div>
                  {log.bodySnippet && (
                    <p className="text-[11px] text-slate-600 italic bg-slate-50 p-2 rounded-lg border border-slate-100">
                      "{log.bodySnippet}"
                    </p>
                  )}
                  <div className="text-[10px] text-slate-400 flex items-center justify-between pt-1.5 border-t border-slate-100">
                    <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                    {(log.retryCount ?? 0) > 0 && <span>Retries: {log.retryCount}</span>}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-slate-100 bg-white text-center text-[11px] text-slate-400">
        Resend Proxy rate limit: Max 1 email / 5 min per incident class.
      </div>
    </div>
  );
};
