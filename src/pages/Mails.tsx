import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  Inbox,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  Search,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  ShieldAlert,
  Sparkles,
  X,
  Copy,
  Check,
  ChevronRight,
  RefreshCw,
  FileText,
  User,
  Shield,
  ExternalLink,
} from 'lucide-react';
import { emailDispatchService, ADMIN_EMAIL } from '../services/emailService';
import { EmailLogEntry } from '../types/alert';
import { SourceBadge } from '../components/common/SourceBadge';
import { useSimulation } from '../context/SimulationContext';
import { useNavigate } from 'react-router-dom';

export const Mails: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useSimulation();

  const [emailLogs, setEmailLogs] = useState<EmailLogEntry[]>([]);
  const [selectedMail, setSelectedMail] = useState<EmailLogEntry | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'received' | 'sent'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Send Custom Mail Modal State
  const [showSendModal, setShowSendModal] = useState(false);
  const [customTo, setCustomTo] = useState(ADMIN_EMAIL);
  const [customSubject, setCustomSubject] = useState('');
  const [customBody, setCustomBody] = useState('');
  const [customActionRequired, setCustomActionRequired] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Load emails from service
  const loadEmails = () => {
    const logs = emailDispatchService.getEmailLogs();
    setEmailLogs(logs);
    if (!selectedMail && logs.length > 0) {
      setSelectedMail(logs[0]);
    } else if (selectedMail) {
      const refreshed = logs.find((l) => l.id === selectedMail.id);
      if (refreshed) setSelectedMail(refreshed);
    }
  };

  useEffect(() => {
    loadEmails();
  }, []);

  // Filtered emails based on tab (all / received / sent) and search query
  const filteredEmails = emailLogs.filter((mail) => {
    const isSent = mail.direction === 'sent' || (!mail.direction && mail.recipient === ADMIN_EMAIL);
    const isReceived = mail.direction === 'received';

    if (activeTab === 'received' && !isReceived) return false;
    if (activeTab === 'sent' && !isSent) return false;

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchSubject = mail.subject?.toLowerCase().includes(q);
      const matchBody = (mail.body || mail.bodySnippet || '')?.toLowerCase().includes(q);
      const matchTo = (mail.to || mail.recipient || '')?.toLowerCase().includes(q);
      const matchFrom = (mail.from || mail.sender || '')?.toLowerCase().includes(q);
      const matchAction = mail.actionRequired?.toLowerCase().includes(q);
      const matchBend = mail.bendId?.toLowerCase().includes(q);
      return matchSubject || matchBody || matchTo || matchFrom || matchAction || matchBend;
    }

    return true;
  });

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Dispatch Custom Email
  const handleSendCustomMail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTo.trim() || !customSubject.trim() || !customBody.trim()) {
      addToast('Validation Error', 'Please fill in recipient, subject, and body.', 'warning');
      return;
    }

    setIsSending(true);

    try {
      const res = await emailDispatchService.sendCustomEmail({
        to: customTo.trim(),
        subject: customSubject.trim(),
        body: customBody.trim(),
        actionRequired: customActionRequired.trim() || 'Immediate review requested by corridor controller.',
        from: 'SafeBend Autonomous Control <alerts@safebend.gov.in>',
        severity: 'Warning',
      });

      if (res.success) {
        addToast(
          'Email Dispatched via Resend',
          `Custom mail transmitted to ${customTo} (Resend ID: ${res.resendId})`,
          'success'
        );
        loadEmails();
        const updatedLogs = emailDispatchService.getEmailLogs();
        if (updatedLogs.length > 0) {
          setSelectedMail(updatedLogs[0]);
        }
        setShowSendModal(false);
        setCustomSubject('');
        setCustomBody('');
        setCustomActionRequired('');
      } else {
        addToast('Dispatch Error', res.error || 'Failed to dispatch email.', 'error');
      }
    } catch (err: any) {
      addToast('Dispatch Exception', err?.message || 'Email relay error.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      {/* 1. TOP HEADER BAR: TITLE & TOP-RIGHT "SEND MAIL" BUTTON */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="p-2 rounded-xl bg-violet-100 text-violet-700">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black tracking-wide text-slate-900 font-mono-num">
                Mails
              </h1>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              Sent & received incident alerts, telemetry reports, and operational correspondence
            </p>
          </div>
        </div>

        {/* Top-Right Option: SEND MAIL */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={() => loadEmails()}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition flex items-center gap-1.5 text-xs font-mono shadow-2xs cursor-pointer"
            title="Refresh Mails"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowSendModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold font-mono transition shadow-sm cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Send Mail</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN MAILS INTERFACE: LIST OF MAILS SENT & RECEIVED (LEFT) & OPENED MAIL FORMAT (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-h-[640px]">
        {/* LEFT COLUMN: LIST OF MAILS SENT & RECEIVED */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-4 space-y-3 shadow-sm flex flex-col h-full">
          {/* Tabs: All / Received / Sent */}
          <div className="flex items-center justify-between gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex-1 py-1.5 rounded-lg text-center font-bold transition cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-white text-violet-700 shadow-xs border border-violet-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({emailLogs.length})
            </button>
            <button
              onClick={() => setActiveTab('received')}
              className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1 font-bold transition cursor-pointer ${
                activeTab === 'received'
                  ? 'bg-white text-emerald-700 shadow-xs border border-emerald-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Received ({emailLogs.filter((m) => m.direction === 'received').length})</span>
            </button>
            <button
              onClick={() => setActiveTab('sent')}
              className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1 font-bold transition cursor-pointer ${
                activeTab === 'sent'
                  ? 'bg-white text-blue-700 shadow-xs border border-blue-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Sent ({emailLogs.filter((m) => m.direction !== 'received').length})</span>
            </button>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by subject, body, or recipient..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 font-mono focus:outline-none focus:border-violet-500"
            />
          </div>

          {/* Email Items List */}
          <div className="space-y-2 overflow-y-auto max-h-[580px] pr-1 flex-1">
            {filteredEmails.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400 font-mono space-y-2">
                <Inbox className="w-8 h-8 mx-auto text-slate-300" />
                <p>No mails found matching criteria.</p>
              </div>
            ) : (
              filteredEmails.map((mail) => {
                const isSelected = selectedMail?.id === mail.id;
                const isReceived = mail.direction === 'received';
                const isCrit = mail.severity === 'Critical' || mail.severity === 'critical';

                return (
                  <div
                    key={mail.id}
                    onClick={() => setSelectedMail(mail)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer font-mono ${
                      isSelected
                        ? 'bg-violet-50/70 border-violet-500 shadow-sm ring-1 ring-violet-400'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-slate-100/70'
                    }`}
                  >
                    {/* Item Top: Direction Badge & Timestamp */}
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold uppercase border ${
                            isReceived
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border-blue-200'
                          }`}
                        >
                          {isReceived ? (
                            <>
                              <ArrowDownLeft className="w-2.5 h-2.5" />
                              <span>Received</span>
                            </>
                          ) : (
                            <>
                              <ArrowUpRight className="w-2.5 h-2.5" />
                              <span>Sent</span>
                            </>
                          )}
                        </span>

                        {isCrit && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold uppercase text-[9px]">
                            Critical
                          </span>
                        )}

                        {mail.bendId && (
                          <span className="text-violet-700 font-bold">{mail.bendId}</span>
                        )}
                      </div>

                      <span className="text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {mail.timeFormatted}
                      </span>
                    </div>

                    {/* Subject */}
                    <div className="text-xs font-bold text-slate-900 mt-2 line-clamp-1 leading-snug">
                      {mail.subject}
                    </div>

                    {/* From / To line */}
                    <div className="text-[11px] text-slate-500 mt-1 truncate">
                      {isReceived ? (
                        <span>
                          From: <strong className="text-slate-700">{mail.from || mail.sender}</strong>
                        </span>
                      ) : (
                        <span>
                          To: <strong className="text-violet-700">{mail.to || mail.recipient}</strong>
                        </span>
                      )}
                    </div>

                    {/* Snippet */}
                    <p className="text-[10px] text-slate-600 mt-1 line-clamp-1">
                      {mail.body || mail.bodySnippet || 'Telemetry dispatch recorded.'}
                    </p>

                    {/* Resend Tag */}
                    <div className="flex items-center justify-between text-[9px] text-slate-400 mt-2 pt-1.5 border-t border-slate-200">
                      <span className="truncate">Resend ID: {mail.resendId || mail.id}</span>
                      <span className="text-emerald-600 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        {isReceived ? 'Received' : 'Delivered'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: OPENED MAIL IN PROPER EMAIL FORMAT */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm min-h-[580px] flex flex-col justify-between">
          {selectedMail ? (
            <div className="space-y-4 flex-1">
              {/* Envelope Header (From, To, Date/Time, Subject) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 font-mono">
                <div className="flex items-center justify-between flex-wrap gap-2 pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase border ${
                        selectedMail.direction === 'received'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      {selectedMail.direction === 'received' ? (
                        <>
                          <ArrowDownLeft className="w-3 h-3" />
                          <span>Received Mail</span>
                        </>
                      ) : (
                        <>
                          <ArrowUpRight className="w-3 h-3" />
                          <span>Sent via Resend API</span>
                        </>
                      )}
                    </span>
                    <span className="text-xs text-slate-500">
                      ID: <strong className="text-slate-800">{selectedMail.resendId || selectedMail.id}</strong>
                    </span>
                  </div>

                  <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Delivered & Logged</span>
                  </span>
                </div>

                {/* Email Metadata Headers */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1">
                    <span className="text-slate-500 w-16 uppercase tracking-wider text-[11px] font-bold">
                      From:
                    </span>
                    <span className="text-slate-900 font-bold">
                      {selectedMail.from || selectedMail.sender || 'SafeBend Autonomous Control <alerts@safebend.gov.in>'}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1">
                    <span className="text-slate-500 w-16 uppercase tracking-wider text-[11px] font-bold">
                      To:
                    </span>
                    <span className="text-violet-700 font-bold">
                      {selectedMail.to || selectedMail.recipient || ADMIN_EMAIL}
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1">
                    <span className="text-slate-500 w-16 uppercase tracking-wider text-[11px] font-bold">
                      Date:
                    </span>
                    <span className="text-slate-700">
                      {selectedMail.timeFormatted} ({new Date(selectedMail.timestamp).toLocaleDateString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })})
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 pt-1.5 border-t border-slate-200">
                    <span className="text-slate-500 w-16 uppercase tracking-wider text-[11px] font-bold">
                      Subject:
                    </span>
                    <span className="text-slate-900 font-bold text-sm">
                      {selectedMail.subject}
                    </span>
                  </div>
                </div>
              </div>

              {/* Body of the Mail (Data) */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 font-mono">
                <div className="flex items-center gap-2 text-slate-500 text-xs font-bold uppercase tracking-wider pb-1.5 border-b border-slate-200">
                  <FileText className="w-4 h-4 text-violet-600" />
                  <span>Body of the Mail (Data):</span>
                </div>
                <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap pt-1 font-mono-num">
                  {selectedMail.body || selectedMail.bodySnippet || 'No additional data payload.'}
                </div>
              </div>

              {/* WHAT ACTION NEED TO BE TAKEN TO THAT INCIDENT */}
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5 font-mono">
                <div className="flex items-center justify-between pb-1.5 border-b border-amber-200">
                  <div className="flex items-center gap-2 text-amber-800 text-xs font-bold uppercase tracking-wider">
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                    <span>Action Needed to be Taken for this Incident:</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold uppercase border border-amber-200">
                    Operational Directive
                  </span>
                </div>

                <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap bg-white p-3 rounded-lg border border-amber-200 shadow-2xs">
                  {selectedMail.actionRequired ||
                    `1. Verify sensor fusion telemetry on Corridor Live View.\n2. Keep Entry A and Entry B signals locked to RED if collision or stalled vehicle is blocking lane.\n3. Dispatch Alagar Koil highway patrol squad.\n4. Confirm lane clearance before resetting signal plan.`}
                </div>
              </div>

              {/* Quick Action Footer */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
                <button
                  onClick={() => handleCopy(selectedMail.resendId || selectedMail.id, 'resend_id')}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copiedId === 'resend_id' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'resend_id' ? 'Copied Resend ID' : 'Copy Resend ID'}</span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate('/incidents')}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 flex items-center gap-1.5 transition font-semibold cursor-pointer"
                  >
                    <span>Open in Incidents</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => {
                      setCustomTo(selectedMail.direction === 'received' ? selectedMail.from || ADMIN_EMAIL : ADMIN_EMAIL);
                      setCustomSubject(`RE: ${selectedMail.subject}`);
                      setCustomBody(`In response to incident alert at ${selectedMail.bendId || 'Corridor'}:\n\n`);
                      setShowSendModal(true);
                    }}
                    className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Reply / Send Mail</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-28 text-center text-slate-400 font-mono text-xs space-y-2">
              <Mail className="w-10 h-10 mx-auto text-slate-300" />
              <p className="font-bold text-slate-700">Select a mail from the list</p>
              <p className="text-[11px] text-slate-500">
                Click any sent or received mail to view its envelope, telemetry body, and action directive.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. SEND CUSTOM MAIL MODAL */}
      {showSendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 p-6 space-y-4 shadow-2xl text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-violet-700">
                <Send className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-900 font-mono">
                  Send Custom Mail (Resend API)
                </h3>
              </div>
              <button
                onClick={() => setShowSendModal(false)}
                className="text-slate-400 hover:text-slate-700 transition cursor-pointer p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendCustomMail} className="space-y-3.5 text-xs font-mono">
              {/* To Address */}
              <div>
                <label className="text-slate-700 block mb-1 font-bold">
                  To (Recipient Email):
                </label>
                <input
                  type="email"
                  required
                  value={customTo}
                  onChange={(e) => setCustomTo(e.target.value)}
                  placeholder="e.g. likith824788@gmail.com"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-violet-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Admin mailbox is configured as: <strong className="text-violet-700">{ADMIN_EMAIL}</strong>
                </span>
              </div>

              {/* Subject */}
              <div>
                <label className="text-slate-700 block mb-1 font-bold">
                  Subject:
                </label>
                <input
                  type="text"
                  required
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="e.g. [SAFEBEND DIRECTIVE] Manual Signal Hold at Bend B4"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-violet-500"
                />
              </div>

              {/* Body */}
              <div>
                <label className="text-slate-700 block mb-1 font-bold">
                  Body of the Mail (Data & Incident Description):
                </label>
                <textarea
                  required
                  rows={4}
                  value={customBody}
                  onChange={(e) => setCustomBody(e.target.value)}
                  placeholder="Enter telemetry details, incident evidence, or operational status message..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-violet-500 text-xs"
                />
              </div>

              {/* What Action Need to be Taken to that Incident */}
              <div>
                <label className="text-amber-800 block mb-1 font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  <span>What Action Need to be Taken to that Incident:</span>
                </label>
                <textarea
                  rows={2}
                  value={customActionRequired}
                  onChange={(e) => setCustomActionRequired(e.target.value)}
                  placeholder="Specify immediate required actions (e.g. Initiate emergency stop, dispatch patrol tow truck, flash amber lights)..."
                  className="w-full px-3 py-2 rounded-xl bg-amber-50/50 border border-amber-200 text-slate-800 font-mono focus:outline-none focus:border-amber-500 text-xs"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSendModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold transition disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {isSending ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>{isSending ? 'Sending via Resend...' : 'Send Mail'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
