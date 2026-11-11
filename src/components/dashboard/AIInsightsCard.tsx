import React from 'react';
import { Bot, Sparkles, ArrowRight, ShieldCheck, FileText, CheckCircle2 } from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';

interface AIInsightsCardProps {
  onOpenDrawer: () => void;
}

export const AIInsightsCard: React.FC<AIInsightsCardProps> = ({ onOpenDrawer }) => {
  const {
    operatingMode,
    trafficStats,
    signalRecommendation,
    applySignalRecommendation,
  } = useSimulation();

  return (
    <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-sky-950/40 border border-sky-500/30 rounded-xl p-4 shadow-lg relative overflow-hidden">
      <div className="absolute top-0 right-0 transform translate-x-4 -translate-y-4 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
        <div className="flex items-start space-x-3">
          <div className="p-2.5 bg-sky-500/20 border border-sky-500/40 rounded-xl text-sky-400 shrink-0">
            <Bot className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center space-x-2 flex-wrap">
              <h3 className="font-semibold text-slate-100 text-sm">SafeBend AI Advisory & Decision Support</h3>
              <span className="text-[10px] bg-sky-500/20 text-sky-300 border border-sky-500/30 px-1.5 py-0.5 rounded font-mono">
                Groq / Gemma 2 (Simulated)
              </span>
              <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Human-in-the-Loop
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              Corridor Mode: <strong className="text-sky-300">{operatingMode}</strong> | Flow:{' '}
              <strong className="text-slate-100">{trafficStats.currentFlowRateVehHour} veh/h</strong> (v/c{' '}
              {trafficStats.vcRatio}, LOS {trafficStats.currentLos})
            </p>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-sky-400 shrink-0" />
              <span>{signalRecommendation.reason}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
          {signalRecommendation.active && (
            <button
              onClick={applySignalRecommendation}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
              title="Apply AI Recommended Signal Split"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Apply Split ({signalRecommendation.recommendedGreenA}s / {signalRecommendation.recommendedGreenB}s)</span>
            </button>
          )}

          <button
            onClick={onOpenDrawer}
            className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <span>Ask Assistant</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

