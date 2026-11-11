import React from 'react';
import {
  Car,
  Activity,
  AlertOctagon,
  ShieldAlert,
  CloudFog,
  TrendingUp,
  TrendingDown,
  Gauge,
  OctagonAlert,
} from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import { formatNumber } from '../../utils/formatters';

export const KPICards: React.FC = () => {
  const { trafficStats, weather, alerts } = useSimulation();
  const activeIncidents = alerts.filter((a) => a.status === 'active').length;

  const cards = [
    {
      title: 'TOTAL VEHICLES',
      value: formatNumber(trafficStats.totalVehiclesPassedToday),
      subtext: 'Cumulative 24h pass volume',
      trend: '+8.4%',
      trendUp: true,
      icon: Car,
      color: 'border-cyan-500/30 text-cyan-400',
      badgeColor: 'bg-cyan-950/60 text-cyan-300 border-cyan-800',
    },
    {
      title: 'CURRENT FLOW',
      value: `${trafficStats.currentFlowRate} veh/min`,
      subtext: 'Entry rate pacing',
      trend: '+4.2%',
      trendUp: true,
      icon: Gauge,
      color: 'border-blue-500/30 text-blue-400',
      badgeColor: 'bg-blue-950/60 text-blue-300 border-blue-800',
    },
    {
      title: 'STOPPED VEHICLES',
      value: `${trafficStats.totalStoppedVehicles}`,
      subtext: 'Stationary on bends',
      trend: trafficStats.totalStoppedVehicles > 5 ? 'Elevated' : 'Normal',
      trendUp: trafficStats.totalStoppedVehicles > 5,
      icon: OctagonAlert,
      color:
        trafficStats.totalStoppedVehicles > 5
          ? 'border-amber-500/50 text-amber-400'
          : 'border-slate-700 text-slate-300',
      badgeColor:
        trafficStats.totalStoppedVehicles > 5
          ? 'bg-amber-950/80 text-amber-300 border-amber-700'
          : 'bg-slate-800 text-slate-400 border-slate-700',
    },
    {
      title: 'ACTIVE INCIDENTS',
      value: `${activeIncidents}`,
      subtext: 'Anomalies & stoppages',
      trend: activeIncidents > 0 ? 'Requires Action' : 'Clear',
      trendUp: activeIncidents > 0,
      icon: AlertOctagon,
      color:
        activeIncidents > 0
          ? 'border-red-500/50 text-red-400'
          : 'border-emerald-500/30 text-emerald-400',
      badgeColor:
        activeIncidents > 0
          ? 'bg-red-950/80 text-red-300 border-red-700'
          : 'bg-emerald-950/60 text-emerald-300 border-emerald-800',
    },
    {
      title: 'RISK LEVEL',
      value: trafficStats.overallRiskLevel,
      subtext: 'Corridor hazard composite',
      trend: 'AI Evaluated',
      trendUp: false,
      icon: ShieldAlert,
      color:
        trafficStats.overallRiskLevel === 'CRITICAL'
          ? 'border-red-500/60 text-red-400'
          : trafficStats.overallRiskLevel === 'HIGH'
          ? 'border-orange-500/50 text-orange-400'
          : trafficStats.overallRiskLevel === 'MEDIUM'
          ? 'border-amber-500/40 text-amber-400'
          : 'border-emerald-500/40 text-emerald-400',
      badgeColor:
        trafficStats.overallRiskLevel === 'CRITICAL'
          ? 'bg-red-950 text-red-300 border-red-800'
          : trafficStats.overallRiskLevel === 'HIGH'
          ? 'bg-orange-950 text-orange-300 border-orange-800'
          : 'bg-slate-800 text-slate-300 border-slate-700',
    },
    {
      title: 'WEATHER & ROAD',
      value: `${weather.temperatureC}°C`,
      subtext: `Fog: ${weather.fogLevel} • ${weather.roadSurfaceCondition}`,
      trend: weather.condition,
      trendUp: false,
      icon: CloudFog,
      color: 'border-indigo-500/30 text-indigo-400',
      badgeColor: 'bg-indigo-950/60 text-indigo-300 border-indigo-800',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className={`p-3.5 rounded-xl glass-panel border ${card.color} flex flex-col justify-between hover:border-cyan-400/40 transition duration-200 group`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {card.title}
              </span>
              <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-800 group-hover:scale-110 transition">
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="my-2">
              <h3 className="text-xl sm:text-2xl font-black font-mono-num text-white tracking-tight">
                {card.value}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">{card.subtext}</p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full border font-mono font-medium ${card.badgeColor}`}
              >
                {card.trend}
              </span>
              {card.trendUp ? (
                <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Activity className="w-3.5 h-3.5 text-slate-500" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
