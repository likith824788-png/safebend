import React, { useState, useEffect } from 'react';
import {
  Menu,
  Sparkles,
  ChevronDown,
  ShieldAlert,
  Info,
  Bell,
} from 'lucide-react';
import { useSimulation, DemoScenario } from '../../context/SimulationContext';

interface HeaderProps {
  onToggleSidebarMobile: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebarMobile }) => {
  const {
    activeScenario,
    triggerScenario,
    alerts,
    toggleNotificationCenter,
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

  return (
    <header className="sticky top-0 z-30 flex flex-col border-b border-slate-200 bg-white/95 backdrop-blur-md px-3 sm:px-5 py-2.5 transition-colors shadow-xs">
      <div className="flex items-center justify-between gap-3">
        {/* Left: Mobile hamburger & corridor title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebarMobile}
            className="md:hidden p-2 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200"
            aria-label="Toggle Navigation Drawer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-sm sm:text-base tracking-wider text-slate-900 font-mono-num">
                SAFEBEND
              </span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-violet-50 border border-violet-200 text-violet-700 font-semibold">
                Alagar Koil Hill Road, Madurai
              </span>
            </div>
          </div>
        </div>

        {/* Right Action Tools */}
        <div className="flex items-center gap-2 sm:gap-3 text-xs">
          {/* Live Clock */}
          <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 font-mono-num text-slate-700 text-[11px] font-medium">
            <span>{currentDateTime}</span>
          </div>

          {/* Notification Center Bell */}
          <button
            onClick={toggleNotificationCenter}
            className="relative p-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition cursor-pointer"
            title="Alerts & Resend Email Log"
            aria-label="Toggle Notification Center"
          >
            <Bell className="w-4 h-4 text-amber-500" />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white font-mono animate-pulse">
                {alerts.length}
              </span>
            )}
          </button>

          {/* Scenario Trigger Dropdown */}
          <div className="relative">
            <button
              onClick={() => setScenarioMenuOpen(!scenarioMenuOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-700 hover:to-blue-700 text-white font-semibold text-xs shadow-sm transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Scenario:</span>
              <span>{activeScenarioLabel}</span>
              <ChevronDown className="w-3 h-3 text-white/80" />
            </button>

            {scenarioMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setScenarioMenuOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-72 rounded-xl bg-white border border-slate-200 shadow-2xl py-1.5 z-50 animate-in fade-in zoom-in-95">
                  <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400 font-mono font-semibold">
                    Inject Study Scenario
                  </div>
                  {scenarios.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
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
