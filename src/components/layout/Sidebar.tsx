import React, { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Route,
  ShieldAlert,
  BrainCircuit,
  Sliders,
  FlaskConical,
  BarChart3,
  Mail,
  Settings,
  ChevronLeft,
  ChevronRight,
  Radio,
  X,
  Wind,
  Cpu,
} from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  mobileOpen,
  onCloseMobile,
  collapsed,
  setCollapsed,
}) => {
  const location = useLocation();
  const navContainerRef = useRef<HTMLElement | null>(null);
  const { incidents, signalEvents, signalAcks } = useSimulation();

  const unackedEventCount = signalEvents.filter(
    (e) => e.type === 'vehicle_blockage' && !signalAcks[e.id]
  ).length;
  const activeIncidentsCount =
    unackedEventCount > 0
      ? unackedEventCount
      : incidents.filter((i) => i.status !== 'Released' && i.status !== 'Cleared').length;

  // Strict page ordering as requested:
  // 1. Overview
  // 2. Corridor live view
  // 3. Incidents & Emergency
  // 4. Signal Control
  // 5. Simulation Lab
  // 6. Traffic Prediction
  // 7. Weather & surface
  // 8. Analytics & Reports
  // 9. Mails
  // 10. Settings
  const navItems = [
    { label: 'Overview', to: '/', icon: LayoutDashboard },
    { label: 'Corridor Live View', to: '/corridor-live', icon: Route },
    {
      label: 'Incidents & Emergency',
      to: '/incidents',
      icon: ShieldAlert,
      badge: activeIncidentsCount > 0 ? activeIncidentsCount : undefined,
    },
    { label: 'Signal Control', to: '/signal-control', icon: Sliders },
    { label: 'Simulation Lab', to: '/simulation-lab', icon: FlaskConical },
    { label: 'Traffic Prediction', to: '/traffic-prediction', icon: BrainCircuit },
    { label: 'Weather & Surface', to: '/weather', icon: Wind },
    { label: 'Analytics & Reports', to: '/analytics-reports', icon: BarChart3 },
    { label: 'Mails', to: '/mails', icon: Mail },
    { label: 'Device Management', to: '/devices', icon: Cpu },
    { label: 'Settings', to: '/settings', icon: Settings },
  ];

  // Auto-scroll the sidebar to keep active navigation link in focus as page changes
  useEffect(() => {
    if (navContainerRef.current) {
      const activeElement = navContainerRef.current.querySelector('a.active') as HTMLElement;
      if (activeElement) {
        activeElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }, [location.pathname]);

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Fixed Sidebar: Strictly anchored in position so it never scrolls with main content */}
      <aside
        className={`fixed top-0 left-0 z-40 flex flex-col h-screen border-r border-slate-200 bg-white transition-all duration-300 select-none shadow-sm ${
          collapsed ? 'w-18' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Header Branding */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="relative flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center shadow-md shadow-violet-500/20">
              <Radio className="w-5 h-5 text-white" />
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
            </div>

            {!collapsed && (
              <div className="flex flex-col">
                <span className="text-base font-black tracking-widest text-slate-900 font-mono-num leading-tight">
                  SAFEBEND
                </span>
                <span className="text-[10px] text-violet-600 font-bold tracking-wider uppercase">
                  Alagar Koil Corridor
                </span>
              </div>
            )}
          </div>

          <button
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            aria-label="Close Navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Items (Moves as per page with illuminated indicator pill) */}
        <nav ref={navContainerRef} className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-violet-50 border border-violet-200 text-violet-700 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                } ${collapsed ? 'justify-center px-2' : ''}`
              }
              title={collapsed ? item.label : undefined}
            >
              {({ isActive }) => (
                <>
                  {/* Glowing Active Indicator Bar that visually moves with the current page */}
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-violet-600 rounded-r shadow-[0_0_8px_rgba(124,58,237,0.5)] animate-in fade-in duration-200" />
                  )}
                  <item.icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-violet-600' : 'text-slate-400'
                    } ${collapsed ? 'w-5 h-5' : ''}`}
                  />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {!collapsed && item.badge && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-rose-500 text-white animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Collapse Toggle */}
        <div className="hidden md:flex items-center justify-end px-3 py-2 border-t border-slate-100 text-slate-400 text-xs">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-md hover:bg-slate-100 hover:text-slate-700 transition"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label="Toggle Collapse Sidebar"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </aside>
    </>
  );
};
