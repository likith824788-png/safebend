import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X, Bot, Send, FileText, RefreshCw, Zap, ChevronRight,
} from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import { calculateCorridorFlowState } from '../../data/demoTraffic';
import { aiAssistantService, AICorridorInsight, ProactiveActionExecution } from '../../services/aiAssistant';
import { emailService, ADMIN_EMAIL } from '../../services/emailService';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: number;
  actionExecuted?: ProactiveActionExecution;
  suggestions?: AICorridorInsight[];
}

interface AIAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const {
    operatingMode,
    modeExplanation,
    activeScenario,
    trafficStats,
    bends,
    entryASignal,
    entryBSignal,
    activeSignalPlan,
    signalRecommendation,
    surgeStats,
    weather,
    systemHealth,
    settings,
    incidents,
    hourlyTraffic,
    applySignalPlan,
    setSignalState,
    applySignalRecommendation,
    setOperatingModeOverride,
    activateEmergencyStop,
    resumeNormalTraffic,
    confirmSafetyAndRelease,
    triggerScenario,
    manualToggleSignal,
    updateWeather,
    updateTrafficStats,
    updateSettings,
    resolveIncident,
    updateIncidentStatus,
    refreshTelemetry,
    addToast,
  } = useSimulation();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `🚦 **SafeBend Proactive AI** — Full Web Control Active
*Groq Engine (qwen/qwen3.8-27b)*

I have complete control over every scenario, signal plan, weather/traffic parameter, emails, and pages. Try commands like:

🎛️ "Change to high flow" / "Switch to congested flow"
🚦 "In high flow change to fixed plan" / "Switch to adaptive plan"
🔥 "Change to accident happened" / "Clear emergency and resume normal"
🚧 "Load vehicle stoppage detected"
📊 "What is the current traffic volume, speed and LOS?"
🧠 "Difference between fixed and adaptive signal control?"
📧 "Send alert mail to admin about high flow"
🌦️ "What's the weather and road risk?"
🔍 "What is the status of B4?"

*Ask any live corridor or general traffic engineering question!*`,
      timestamp: Date.now() - 30000,
    },
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isOpen) return null;

  const quickPrompts = [
    'Change to normal traffic flow',
    'Change to medium flow',
    'Change to high flow',
    'Change to congested flow',
    'Change to accident happened',
    'Change to vehicle stoppage detected',
    'Change signal plan to fixed plan',
    'Switch to adaptive signal plan',
    'Show traffic volume and density',
    'Difference between fixed and adaptive signal?',
  ];

  const handleSend = async (questionText: string) => {
    if (!questionText.trim()) return;
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: questionText,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const activeIncidents = incidents.filter(
        (i) => i.status !== 'Released' && i.status !== 'Cleared'
      );
      const emailLogs = emailService.getEmailLogs();

      const flowState = calculateCorridorFlowState(
        operatingMode,
        trafficStats.currentFlowRateVehHour,
        trafficStats.totalStoppedVehicles,
        trafficStats.congestionLevel
      ).label;

      const criticalBendIds = bends.filter((b) => b.status === 'critical').map((b) => b.id);
      const warningBendIds = bends.filter((b) => b.status === 'warning').map((b) => b.id);

      const bendsSummary = bends
        .map((b) => {
          const notes: string[] = [];
          if (b.status === 'critical') notes.push(`CRITICAL: ${b.eventClass || 'Incident'}`);
          if (b.status === 'warning') notes.push(`WARNING: ${b.eventClass || 'Anomaly'}`);
          if (b.stoppedVehicles > 0) notes.push(`${b.stoppedVehicles} stopped veh`);
          if (b.sensors.irBlockedDurationSec > 10) notes.push(`IR blocked ${b.sensors.irBlockedDurationSec}s`);
          if (b.sensors.accelerationPeakG > 2.0) notes.push(`Accel ${b.sensors.accelerationPeakG}g`);
          if (b.sensors.vibrationRms > 0.5) notes.push(`Vibe ${b.sensors.vibrationRms} RMS`);
          return `• Bend ${b.id} (${b.name}): Status=${b.status.toUpperCase()}, ${b.vehicleCount} veh, ${b.averageSpeedKmh} km/h, Risk=${b.riskScore}%${notes.length ? ' [' + notes.join(', ') + ']' : ' (Clear)'}`;
        })
        .join('\n');

      const dailyTotal = hourlyTraffic.reduce((acc: number, row: any) => acc + (row.vehPerHour || 0), 0);
      const peakHour = Math.max(...hourlyTraffic.map((r: any) => r.vehPerHour || 0), 0);

      const response = await aiAssistantService.askProactiveAssistant(
        questionText,
        {
          snapshot: {
            timestamp: Date.now(),
            timeFormatted: new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }) + ' IST',
            operatingMode,
            modeExplanation: modeExplanation || 'Live corridor telemetry stream',
            activeScenario: activeScenario || 'NORMAL',
            flowState,
            currentFlowRateVehHour: trafficStats.currentFlowRateVehHour,
            currentFlowRatePcuHour: trafficStats.currentFlowRatePcuHour,
            speedKmh: trafficStats.averageCorridorSpeedKmh ?? 24.1,
            vcRatio: trafficStats.vcRatio,
            los: trafficStats.currentLos,
            congestionLevel: trafficStats.congestionLevel || (flowState === 'Congested' ? 'Severe' : 'Low'),
            totalStoppedVehicles: trafficStats.totalStoppedVehicles || 0,
            directionalImbalance: trafficStats.directionalImbalance || false,
            uphillPercentage: trafficStats.uphillPercentage || 50,
            downhillPercentage: trafficStats.downhillPercentage || 50,
            queueLengthMeters: trafficStats.queueLengthMeters || 0,
            entryAQueueVehicles: entryASignal.currentQueueVehicles || 0,
            entryBQueueVehicles: entryBSignal.currentQueueVehicles || 0,
            activeAlerts: activeIncidents.map((inc) => ({
              id: inc.id,
              type: inc.classType,
              bendId: inc.bendId,
              severity: inc.severity,
              title: `${inc.classType} at ${inc.bendName}`,
            })),
            criticalBendIds,
            warningBendIds,
            bendsSummary,
            signalStates: {
              entryA: entryASignal.state,
              entryB: entryBSignal.state,
              plan: activeSignalPlan,
            },
            signalTimings: {
              entryAGreenS: entryASignal.currentGreenSeconds,
              entryARemainingS: entryASignal.remainingSeconds,
              entryAMode: entryASignal.mode,
              entryBGreenS: entryBSignal.currentGreenSeconds,
              entryBRemainingS: entryBSignal.remainingSeconds,
              entryBMode: entryBSignal.mode,
              recommendationActive: signalRecommendation.active,
              recommendedGreenA: signalRecommendation.recommendedGreenA,
              recommendedGreenB: signalRecommendation.recommendedGreenB,
            },
            surgeStatus: {
              endA_20m: surgeStats.window20mEndA,
              endB_20m: surgeStats.window20mEndB,
              isSurge: surgeStats.surgeDecisionActive,
              why: surgeStats.surgeWhy || 'Normal corridor inflow',
            },
            weather: {
              tempC: weather.temperatureC,
              rainMm: weather.rainfallMm,
              fog: weather.fogLevel,
              roadSurface: weather.roadSurfaceCondition,
              risk: weather.rainfallMm > 15 ? 'High' : weather.rainfallMm > 5 ? 'Moderate' : 'Low',
            },
            sensorHealth: {
              onlineCount: bends.length,
              totalCount: bends.length,
              packetHealthPct: systemHealth.sensorNetworkPercent,
            },
            settings,
            dailyTotalVeh: dailyTotal,
            peakHourVeh: peakHour,
            incidentsToday: incidents.length,
          },
          recentEmailsCount: emailLogs.length,
          activeIncidentsCount: activeIncidents.length,
          history: messages.slice(-6).map((m) => ({
            role: m.sender === 'user' ? 'user' : 'assistant',
            content: m.text,
          })),
        },
        {
          sendMail: async (options) => {
            return await emailService.sendCustomEmail({
              to: options.to || ADMIN_EMAIL,
              subject: options.subject,
              body: options.body,
              actionRequired: 'Proactive AI autonomous dispatch.',
            });
          },
          checkMails: async (filter) => {
            const logs = emailService.getEmailLogs();
            if (filter === 'received') return logs.filter((m: any) => m.direction === 'received');
            if (filter === 'sent') return logs.filter((m: any) => m.direction !== 'received');
            return logs;
          },
          activateEmergency: (reason, targetBendId) => {
            activateEmergencyStop(reason || 'AI autonomous emergency intervention', targetBendId || 'B4');
          },
          resumeNormal: (opts) => {
            confirmSafetyAndRelease();
            resumeNormalTraffic();
            if (opts?.keepSignalPlan && opts.keepSignalPlan !== 'adaptive') {
              void applySignalPlan(opts.keepSignalPlan, { logCommand: true });
            }
          },
          setSignalPlan: async (plan, options) => {
            await applySignalPlan(plan, { ...options, logCommand: true });
          },
          setSignalState: async (target, state, durationSec) => {
            await setSignalState(target, state, durationSec);
          },
          applySignalRecommendation: () => {
            applySignalRecommendation();
          },
          setOperatingMode: (mode, reason) => {
            setOperatingModeOverride(mode, reason);
          },
          navigate: (path) => {
            navigate(path);
          },
          triggerScenario: (sc) => {
            triggerScenario(sc);
          },
          toggleSignal: (sid) => {
            manualToggleSignal(sid);
          },
          resolveIncident: (incidentId, nextStatus) => {
            if (incidentId && nextStatus) {
              updateIncidentStatus(incidentId, nextStatus);
            } else {
              resolveIncident(incidentId);
            }
          },
          updateWeather: (partial) => {
            updateWeather(partial);
          },
          updateTraffic: (partial) => {
            updateTrafficStats(partial);
          },
          updateSettings: (partial) => {
            updateSettings(partial);
          },
          refreshTelemetry: () => {
            refreshTelemetry();
          },
          addToast: (title, message, type) => {
            addToast(title, message, type);
          },
        }
      );

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'assistant',
        text: response.answer,
        timestamp: Date.now(),
        actionExecuted: response.actionExecuted,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: `SafeBend AI error: ${err?.message || 'Groq connection timeout'}. Check network and API key.`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateShiftSummary = async () => {
    setLoading(true);
    try {
      const summary = await aiAssistantService.generateShiftSummary({
        mode: operatingMode,
        peakFlowVehHour: trafficStats.currentFlowRateVehHour,
        incidentsCount: incidents.length,
        weatherCondition: weather.roadSurfaceCondition,
        systemHealthPercent: systemHealth.sensorNetworkPercent,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `user-${Date.now()}`,
          sender: 'user',
          text: 'Generate operator shift summary',
          timestamp: Date.now(),
        },
        {
          id: `summary-${Date.now()}`,
          sender: 'assistant',
          text: summary,
          timestamp: Date.now() + 400,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Flow state color for the banner
  const flowState = calculateCorridorFlowState(
    operatingMode,
    trafficStats.currentFlowRateVehHour,
    trafficStats.totalStoppedVehicles,
    trafficStats.congestionLevel
  );
  const flowColor =
    flowState.label === 'Congested' ? 'text-red-400' :
    flowState.label === 'High' ? 'text-amber-400' :
    flowState.label === 'Medium' ? 'text-blue-400' :
    'text-emerald-400';

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[520px] bg-white border-l border-slate-200 shadow-2xl flex flex-col font-sans">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-violet-600 to-blue-600 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-white/20 rounded-xl text-white">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-bold text-white text-sm">SafeBend Proactive AI</h3>
              <span className="text-[10px] bg-white/20 text-white border border-white/30 px-2 py-0.5 rounded-full font-bold">
                Groq • Full Control
              </span>
            </div>
            <p className="text-[11px] text-violet-100 flex items-center gap-1">
              <Zap className="w-3 h-3" /> Signals · Email · Emergency · Weather · Traffic
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-white/70 hover:text-white hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
          title="Close Assistant"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Live Corridor Snapshot Banner */}
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs text-slate-600 gap-2 flex-wrap">
        <span className="flex items-center gap-1">
          Mode: <strong className="text-violet-700">{operatingMode}</strong>
        </span>
        <span className="flex items-center gap-1">
          Plan: <strong className="text-indigo-700 uppercase">{activeSignalPlan}</strong>
        </span>
        <span>
          Flow: <strong className="text-slate-800">{trafficStats.currentFlowRateVehHour} vph</strong>
        </span>
        <span className={`font-bold ${flowColor}`}>
          {flowState.label.toUpperCase()}
        </span>
        <span>
          LOS: <strong className="text-blue-700">{trafficStats.currentLos}</strong>
        </span>
        <button
          onClick={handleGenerateShiftSummary}
          className="text-xs text-violet-600 hover:text-violet-800 flex items-center gap-1 font-bold cursor-pointer"
          title="Generate Shift Report"
        >
          <FileText className="w-3 h-3" /> Report
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                msg.sender === 'user'
                  ? 'bg-gradient-to-br from-violet-600 to-blue-600 text-white rounded-tr-sm shadow-md'
                  : 'bg-white text-slate-800 border border-slate-200 rounded-tl-sm shadow-sm'
              }`}
            >
              {msg.text}

              {/* Proactive Action Executed Banner */}
              {msg.actionExecuted && (
                <div
                  className={`mt-3 p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
                    msg.actionExecuted.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  <Zap className={`w-4 h-4 flex-shrink-0 mt-0.5 ${msg.actionExecuted.success ? 'text-emerald-500' : 'text-red-500'}`} />
                  <div className="space-y-0.5">
                    <span className="font-extrabold uppercase text-[10px] block tracking-wider">
                      ⚡ Action Executed:
                    </span>
                    <p className="text-[11px]">{msg.actionExecuted.description}</p>
                  </div>
                </div>
              )}
            </div>
            <span className="text-[10px] text-slate-400 mt-1 px-1">
              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-2 text-violet-600 text-xs p-3.5 bg-violet-50 rounded-xl border border-violet-200">
            <RefreshCw className="w-4 h-4 animate-spin text-violet-500" />
            <span>Groq AI processing & executing corridor directives...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Action Prompts */}
      <div className="px-3 py-2 border-t border-slate-100 bg-white overflow-x-auto">
        <p className="text-[9px] text-slate-400 uppercase tracking-wider mb-1.5 font-semibold">Quick Commands</p>
        <div className="flex gap-1.5 pb-1 flex-wrap">
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(q)}
              className="text-[10px] whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-100 hover:bg-violet-100 hover:text-violet-700 hover:border-violet-300 text-slate-600 border border-slate-200 transition-colors cursor-pointer flex items-center gap-1"
            >
              <ChevronRight className="w-2.5 h-2.5" />
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <div className="p-3.5 border-t border-slate-100 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything: weather, traffic, signals, emergency, mails..."
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2.5 bg-gradient-to-br from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 disabled:opacity-50 text-white rounded-xl transition-all cursor-pointer shadow-md"
            title="Send command"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
        <p className="text-[9px] text-slate-400 mt-1.5 text-center">
          Full traffic management control · Groq AI Engine · SafeBend
        </p>
      </div>
    </div>
  );
};
