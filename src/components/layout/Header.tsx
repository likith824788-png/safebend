import React, { useState, useEffect } from 'react';
import {
  Menu,
  Sparkles,
  ChevronDown,
  Bell,
  Radio,
  Cpu,
} from 'lucide-react';
import { useSimulation, DemoScenario } from '../../context/SimulationContext';
import { rtdb } from '../../services/firebase';
import { deriveModeFromStatus } from '../../services/signalControl';

interface HeaderProps {
  onToggleSidebarMobile: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebarMobile }) => {
  const {
    activeScenario,
    triggerScenario,
    alerts,
    toggleNotificationCenter,
    dataMode,
    setDataMode,
    signalStatus,
    esp32Online,
    sensorMap,
  } = useSimulation();

  const [currentDateTime, setCurrentDateTime] = useState<string>('');
  const [scenarioMenuOpen, setScenarioMenuOpen] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const day = String(now.getDate()).padStart(2, '0');
      const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      const month = months[now.getMonth()];
      const year = now.getFullYear();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      setCurrentDateTime(`${day} ${month} ${year} • ${hours}:${minutes}:${seconds} IST`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const scenarios: { id: DemoScenario; label: string; modeTarget: string }[] = [
    { id: 'NORMAL', label: '1. Normal Traffic Flow', modeTarget: 'FIXED PLAN' },
    { id: 'MEDIUM_FLOW', label: '2. Medium Flow', modeTarget: 'ADAPTIVE PLAN' },
    { id: 'HIGH_FLOW', label: '3. High Flow', modeTarget: 'ADAPTIVE PLAN' },
    { id: 'CONGESTED_FLOW', label: '4. Congested Flow', modeTarget: 'ADAPTIVE PLAN' },
    { id: 'ACCIDENT', label: '5. Accidents Happened', modeTarget: 'EMERGENCY' },
    { id: 'VEHICLE_STOPPAGE', label: '6. Vehicle Stoppage Detected', modeTarget: 'ADAPTIVE PLAN' },
  ];

  const activeScenarioLabel =
    scenarios.find((s) => s.id === activeScenario)?.label.replace(/^\d+\.\s*/, '') || activeScenario;

  const derivedMode =
    dataMode === 'live' && !esp32Online
      ? null
      : deriveModeFromStatus(signalStatus, sensorMap);

  const modeBadgeClass =
    derivedMode?.mode === 'EMERGENCY'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : derivedMode?.mode === 'WARNING'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : derivedMode?.mode === 'ADAPTIVE'
      ? 'bg-blue-50 text-blue-700 border-blue-200'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200';

  return (
    <header className="sticky top-0 z-30 flex flex-col border-b border-slate-200 bg-white/95 backdrop-blur-md px-3 sm:px-5 py-2.5 transition-colors shadow-xs">
      <div className="flex items-center justify-between gap-2 sm:gap-3 flex-wrap">
        {/* Left: Mobile hamburger & corridor title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebarMobile}
            className="md:hidden p-2 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 cursor-pointer"
            aria-label="Toggle Navigation Drawer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <span className="font-extrabold text-sm sm:text-base tracking-wider text-slate-900 font-mono-num">
              SAFEBEND
            </span>
            <span className="hidden sm:inline-flex text-[11px] px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-violet-700 font-semibold">
              Alagar Koil Hill Road, Madurai
            </span>

            {derivedMode ? (
              <span
                className={`inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] px-2 py-0.5 rounded-full border font-mono font-bold uppercase ${modeBadgeClass}`}
                title={derivedMode.reason}
              >
                <span>Mode: {derivedMode.mode}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] px-2 py-0.5 rounded-full border border-slate-200 bg-slate-100 text-slate-600 font-mono font-bold uppercase">
                ESP32 Offline
              </span>
            )}
          </div>
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 text-xs flex-wrap">
          {/* Live RTDB vs Demo Mode Switcher */}
          <div
            className="inline-flex items-center rounded-lg bg-slate-100 border border-slate-200 p-0.5"
            role="group"
            aria-label="Telemetry source mode"
          >
            <button
              type="button"
              disabled={!rtdb}
              onClick={() => setDataMode('live')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer disabled:opacity-40 ${
                dataMode === 'live'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title={rtdb ? 'Use live Firebase Realtime Database from ESP32' : 'Realtime Database not configured'}
            >
              <Radio
                className={`w-3 h-3 ${
                  dataMode === 'live'
                    ? esp32Online
                      ? 'text-emerald-600'
                      : 'text-rose-500'
                    : 'text-slate-400'
                }`}
              />
              <span>Live</span>
            </button>
            <button
              type="button"
              onClick={() => setDataMode('demo')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                dataMode === 'demo'
                  ? 'bg-white text-amber-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Use in-memory simulated ESP32 controller"
            >
              <Cpu className={`w-3 h-3 ${dataMode === 'demo' ? 'text-amber-600' : 'text-slate-400'}`} />
              <span>Demo</span>
            </button>
          </div>

          {/* Live Clock */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 font-mono-num text-slate-700 text-[11px] font-medium">
            <span>{currentDateTime}</span>
          </div>

          {/* Notification Center Bell */}
          <button
            type="button"
            onClick={toggleNotificationCenter}
            className="relative p-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition cursor-pointer"
            title="Alerts & Resend Email Log"
            aria-label="Toggle Notification Center"
          >
            <Bell className="w-4 h-4 text-amber-500" />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white font-mono animate-pulse motion-reduce:animate-none">
                {alerts.length}
              </span>
            )}
          </button>

          {/* Scenario Trigger Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setScenarioMenuOpen(!scenarioMenuOpen)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 text-white font-semibold text-xs shadow-sm transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Scenario:</span>
              <span className="max-w-[110px] sm:max-w-none truncate">{activeScenarioLabel}</span>
              <ChevronDown className="w-3 h-3 text-white/80" />
            </button>

            {scenarioMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setScenarioMenuOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-72 rounded-xl bg-white border border-slate-200 shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95 motion-reduce:animate-none">
                  <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400 font-mono font-semibold">
                    Inject Study Scenario {dataMode === 'live' ? '(Switches to Demo)' : ''}
                  </div>
                  {scenarios.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        if (dataMode === 'live') setDataMode('demo');
                        triggerScenario(s.id);
                        setScenarioMenuOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-violet-50 transition cursor-pointer ${
                        activeScenario === s.id
                          ? 'text-violet-700 font-bold bg-violet-50/80 border-l-2 border-violet-600'
                          : 'text-slate-700'
                      }`}
                    >
                      <span className="truncate pr-2">{s.label}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 flex-shrink-0">
                        {s.modeTarget}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
