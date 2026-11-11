import React from 'react';
import {
  ActivitySquare,
  BrainCircuit,
  Cpu,
  BarChart2,
  AlertTriangle,
  Info,
  CheckCircle2,
  Sparkles,
  Layers,
} from 'lucide-react';
import { SourceBadge } from '../components/common/SourceBadge';
import { InfoTooltip } from '../components/common/InfoTooltip';
import {
  RF_MODEL_METRICS,
  PER_CLASS_METRICS,
  CONFUSION_MATRIX,
  FEATURE_IMPORTANCES,
  ISOLATION_FOREST_METRICS,
  FLOW_FORECAST_METRICS,
} from '../data/demoModelPerformance';

export const ModelPerformance: React.FC = () => {
  const classes = ['Normal', 'Stoppage', 'Impact', 'Ground vibration'];

  // Helper to find count in confusion matrix
  const getCellData = (actual: string, predicted: string) => {
    return CONFUSION_MATRIX.find((c) => c.actual === actual && c.predicted === predicted) || { count: 0, percentage: 0 };
  };

  // Color intensity for confusion matrix heatmap
  const getCellBg = (actual: string, predicted: string, count: number) => {
    if (actual === predicted) {
      return 'bg-blue-600/80 text-white font-bold border-blue-400';
    }
    if (count > 50) return 'bg-amber-500/20 text-amber-200 border-amber-500/30';
    if (count > 0) return 'bg-slate-800 text-slate-300 border-slate-700';
    return 'bg-slate-900/60 text-slate-500 border-slate-850';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Question & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black tracking-wide text-white font-mono-num">
              Model Performance & ML Evaluation
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono font-bold">
              Random Forest (200 Trees)
            </span>
          </div>
          {/* Section 6 requirement: question at top */}
          <p className="text-xs sm:text-sm text-cyan-400 font-medium mt-1">
            How accurately do the embedded AI classifiers detect corridor hazards?{' '}
            <span className="text-slate-300 font-normal">
              Overall accuracy is 96.1% (macro F1 0.96) on 4 classes: Normal, Stoppage, Impact, and Ground vibration.
            </span>
          </p>
        </div>

        <div className="text-xs text-slate-400 font-mono flex items-center gap-2">
          <span>Overall Accuracy: <strong className="text-white font-mono-num">96.1%</strong></span>
          <span>•</span>
          <span>Macro F1: <strong className="text-cyan-300 font-mono-num">0.960</strong></span>
        </div>
      </div>

      {/* Synthetic Dataset Evaluation Disclaimer Banner (Requirement 2.6) */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-cyan-950/70 via-slate-900 to-slate-900 border border-cyan-700/50 flex items-start sm:items-center gap-3">
        <Info className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5 sm:mt-0" />
        <div className="space-y-0.5 text-xs">
          <p className="text-cyan-200 font-semibold">
            Evaluation Benchmark Dataset:
          </p>
          <p className="text-slate-300">
            Evaluated on a synthetic, augmented dataset (6,000 one-minute windows, 3% label noise). Real-world performance needs prototype sensor data.
          </p>
        </div>
      </div>

      {/* 4 Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="p-4 rounded-xl glass-panel border border-slate-800">
          <span className="text-xs text-slate-400 block">Classifier Accuracy</span>
          <div className="text-3xl font-black font-mono-num text-white mt-1">
            96.1%
          </div>
          <div className="text-xs text-cyan-300 mt-1">Random Forest (200 Trees)</div>
          <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-850 mt-2">
            6,000 test windows
          </div>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-slate-800">
          <span className="text-xs text-slate-400 block">Macro F1 Score</span>
          <div className="text-3xl font-black font-mono-num text-white mt-1">
            0.960
          </div>
          <div className="text-xs text-emerald-400 mt-1">Balanced across 4 classes</div>
          <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-850 mt-2">
            Weighted F1: 0.961
          </div>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-slate-800">
          <span className="text-xs text-slate-400 block">Isolation Forest Anomaly</span>
          <div className="text-3xl font-black font-mono-num text-white mt-1">
            97%
          </div>
          <div className="text-xs text-slate-300 mt-1">Abnormal windows flagged</div>
          <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-850 mt-2">
            False alarm rate: 2.0%
          </div>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-slate-800">
          <span className="text-xs text-slate-400 block">Flow MAE (10-min)</span>
          <div className="text-3xl font-black font-mono-num text-white mt-1">
            7.7 veh
          </div>
          <div className="text-xs text-cyan-300 mt-1">vs 10.1 veh persistence (-24%)</div>
          <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-850 mt-2">
            Gradient Boosted Decision Trees
          </div>
        </div>
      </div>

      {/* Two-Column Layout: Confusion Matrix Heatmap & Per-Class Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Confusion Matrix Heatmap */}
        <div className="rounded-xl glass-panel border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white font-mono-num">
                Confusion Matrix Heatmap (6,000 Windows)
              </h3>
              <p className="text-xs text-slate-400">
                Predicted vs Actual classifications across synthetic test windows
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs font-mono">
              <thead>
                <tr>
                  <th className="p-2 text-left text-slate-500 text-[10px] uppercase">
                    Actual \ Predicted
                  </th>
                  {classes.map((cls) => (
                    <th key={cls} className="p-2 text-slate-300 font-bold text-[11px] truncate max-w-[80px]">
                      {cls}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {classes.map((actualCls) => (
                  <tr key={actualCls}>
                    <td className="p-2 text-left font-bold text-slate-300 text-[11px]">
                      {actualCls}
                    </td>
                    {classes.map((predCls) => {
                      const data = getCellData(actualCls, predCls);
                      const bgClass = getCellBg(actualCls, predCls, data.count);
                      return (
                        <td key={predCls} className="p-1.5">
                          <div className={`p-2 rounded-lg border text-xs font-mono-num ${bgClass}`}>
                            <span className="block text-sm">{data.count}</span>
                            <span className="block text-[9px] opacity-75">{data.percentage}%</span>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Per-Class Precision, Recall, F1 */}
        <div className="rounded-xl glass-panel border border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white font-mono-num">
                Per-Class Performance Metrics
              </h3>
              <p className="text-xs text-slate-400">
                Precision, Recall, and F1 score breakdown
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px] uppercase">
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-3 text-right">Precision</th>
                  <th className="py-2.5 px-3 text-right">Recall</th>
                  <th className="py-2.5 px-3 text-right text-cyan-300">F1 Score</th>
                  <th className="py-2.5 px-3 text-right text-slate-500">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {PER_CLASS_METRICS.map((row) => (
                  <tr key={row.className} className="hover:bg-slate-900/60">
                    <td className="py-2.5 px-3 font-bold text-white">{row.className}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{row.precision.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{row.recall.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-bold text-cyan-300">
                      {row.f1Score.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-slate-500">
                      {row.support}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-850 text-xs text-slate-300 font-mono">
            <strong>Key Finding:</strong> Stoppage detection achieves the highest precision (<strong>0.98</strong>) due to IR beam continuous occlusion signature, minimizing false alarms during normal free flow.
          </div>
        </div>
      </div>

      {/* Feature Importance Bar Chart (Requirement 2.6) */}
      <div className="rounded-xl glass-panel border border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white font-mono-num">
              Feature Importance Ranking (Gini Impurity Decrease)
            </h3>
            <p className="text-xs text-slate-400">
              Vibration RMS (0.27) and IR blocked time (0.25) provide the highest discriminating signal
            </p>
          </div>
        </div>

        <div className="space-y-3 font-mono">
          {FEATURE_IMPORTANCES.map((item) => (
            <div key={item.feature} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-200 font-bold">{item.feature}</span>
                <span className="text-cyan-300 font-mono-num font-bold">
                  {(item.importance * 100).toFixed(0)}% ({item.importance.toFixed(2)})
                </span>
              </div>
              <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-cyan-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${item.importance * 100 * 3.5}%` }} // scaled for visual prominence
                />
              </div>
              <p className="text-[10px] text-slate-500">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Planned Future Models Grid (LSTM & 1D-CNN) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl glass-panel border border-slate-800/80 space-y-2 opacity-80">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-300 font-mono">LSTM Recurrent Predictor</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700">
              PLANNED
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            2-layer LSTM designed for continuous vehicle trajectory progression and micro-temporal arrival intervals. Awaiting physical field deployment.
          </p>
        </div>

        <div className="p-4 rounded-xl glass-panel border border-slate-800/80 space-y-2 opacity-80">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-300 font-mono">1D-CNN Spectral Vibration Net</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-400 border border-slate-700">
              PLANNED
            </span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Temporal convolutional neural network to classify high-frequency rockfall/landslide acoustic signatures vs routine vehicular rumble.
          </p>
        </div>
      </div>
    </div>
  );
};

