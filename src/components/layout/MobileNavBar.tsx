import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Route, ShieldAlert, FlaskConical, MoreHorizontal } from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';

interface MobileNavBarProps {
  onOpenMoreMenu: () => void;
}

export const MobileNavBar: React.FC<MobileNavBarProps> = ({ onOpenMoreMenu }) => {
  const { incidents, signalEvents, signalAcks } = useSimulation();
  const unackedEventCount = signalEvents.filter(
    (e) => e.type === 'vehicle_blockage' && !signalAcks[e.id]
  ).length;
  const activeIncidentsCount =
    unackedEventCount > 0
      ? unackedEventCount
      : incidents.filter((i) => i.status !== 'Released' && i.status !== 'Cleared').length;

  const tabs = [
    { label: 'Overview', to: '/', icon: LayoutDashboard },
    { label: 'Corridor', to: '/corridor-live', icon: Route },
    {
      label: 'Incidents',
      to: '/incidents',
      icon: ShieldAlert,
      badge: activeIncidentsCount > 0 ? activeIncidentsCount : undefined,
    },
    { label: 'Simulation', to: '/simulation-lab', icon: FlaskConical },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200 px-2 py-1.5 flex items-center justify-around select-none shadow-md">
      {tabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1 px-2.5 rounded-lg text-[10px] font-medium transition ${
              isActive
                ? 'text-violet-700 font-bold'
                : 'text-slate-500 hover:text-slate-800'
            }`
          }
        >
          <div className="relative">
            <tab.icon className="w-5 h-5" />
            {tab.badge && (
              <span className="absolute -top-1 -right-2 px-1 py-0.2 rounded-full text-[9px] font-bold bg-rose-500 text-white animate-pulse">
                {tab.badge}
              </span>
            )}
          </div>
          <span className="mt-0.5">{tab.label}</span>
        </NavLink>
      ))}

      <button
        onClick={onOpenMoreMenu}
        className="flex flex-col items-center justify-center py-1 px-2.5 rounded-lg text-[10px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
        aria-label="Open More Menu"
      >
        <MoreHorizontal className="w-5 h-5" />
        <span className="mt-0.5">More</span>
      </button>
    </nav>
  );
};

