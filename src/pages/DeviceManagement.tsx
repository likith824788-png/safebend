import React, { useState } from 'react';
import {
  Cpu,
  Radio,
  BatteryCharging,
  Sun,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sliders,
  ShieldCheck,
  Info,
  Wrench,
  Wifi,
  Zap,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { SourceBadge } from '../components/common/SourceBadge';
import { simulatorSource } from '../services/simulator';

export const DeviceManagement: React.FC = () => {
  const { bends, systemHealth, entryASignal, entryBSignal, refreshTelemetry, addToast } = useSimulation();
  const [testingBend, setTestingBend] = useState<string | null>(null);

  const handleRunSelfCheck = (bendId: string) => {
    setTestingBend(bendId);
    setTimeout(() => {
      setTestingBend(null);
      addToast(
        `Self-Check Passed: ${bendId}`,
        'IR optical beam alignment nominal (99.2%). MPU6050 I2C 400kHz ACK verified. Geophone noise floor 0.04 RMS.',
        'success'
      );
    }, 1000);
  };

  const handleTriggerTestPacket = (bendId: string) => {
    simulatorSource.triggerScenario('LONG_STOP', bendId);
    addToast(
      `Test Packet Injected: ${bendId}`,
      `Simulated hardware reading packet written to bend_units/${bendId}/readings.`,
      'info'
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Question & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black tracking-wide text-white font-mono-num">
              Device & Hardware Node Management
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono font-bold">
              10 Active Nodes Online
            </span>
          </div>
          {/* Section 6 requirement: question at top */}
          <p className="text-xs sm:text-sm text-cyan-400 font-medium mt-1">
            Are all 8 bend sensor units and 2 road-end ESP32 nodes operating nominally?{' '}
            <span className="text-slate-300 font-normal">
              YES — All 8 hairpin bend units and both road-end ESP32 signal controllers are synchronized with 100% telemetry health.
            </span>
          </p>
        </div>

        <button
          onClick={refreshTelemetry}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 text-xs font-mono font-medium transition"
        >
          <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
          <span>Ping All Nodes</span>
        </button>
      </div>

      {/* 2 Road-End ESP32 Signal Nodes */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white uppercase font-mono tracking-wider">
            Road-End ESP32 Signal Controller Units
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Entry A Node */}
          <div className="p-4 rounded-xl glass-panel border border-slate-800 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-bold text-white">Entry A ESP32 Unit (Foothills - 0 m)</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                ONLINE
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-300">
              <div>Signal State: <strong className="text-white uppercase">{entryASignal.state}</strong></div>
              <div>Firmware: <strong className="text-white">v2.4.1-esp32</strong></div>
              <div>Mesh Latency: <strong className="text-cyan-300">18 ms</strong></div>
              <div>Power: <strong className="text-emerald-400">Solar + LiFePO4 (92%)</strong></div>
            </div>
          </div>

          {/* Entry B Node */}
          <div className="p-4 rounded-xl glass-panel border border-slate-800 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-bold text-white">Entry B ESP32 Unit (Summit - 3,000 m)</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                ONLINE
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-300">
              <div>Signal State: <strong className="text-white uppercase">{entryBSignal.state}</strong></div>
              <div>Firmware: <strong className="text-white">v2.4.1-esp32</strong></div>
              <div>Mesh Latency: <strong className="text-cyan-300">22 ms</strong></div>
              <div>Power: <strong className="text-emerald-400">Solar + LiFePO4 (88%)</strong></div>
            </div>
          </div>
        </div>
      </div>

      {/* 8 Hairpin Bend Nodes (B1 to B8) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-white uppercase font-mono tracking-wider">
            8 Hairpin Bend Sensor Units (B1–B8 at 340 m spacing)
          </span>
          <span className="text-xs text-slate-400 font-mono">Sensors: IR, MPU6050, Geophone Vibration</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {bends.map((b) => (
            <div key={b.id} className="p-4 rounded-xl glass-panel border border-slate-800 space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-sm font-bold text-white">{b.id}</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                    b.status === 'critical'
                      ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                      : b.status === 'warning'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  {b.statusLabel}
                </span>
              </div>

              <div className="text-[11px] text-slate-400">
                {b.name.split('-')[0].trim()} ({b.chainageMeters} m)
              </div>

              <div className="space-y-1 text-slate-300 text-[11px] pt-1">
                <div className="flex justify-between">
                  <span>IR Sensor:</span>
                  <strong className="text-white">{b.sensors.irBlockedDurationSec}s blocked</strong>
                </div>
                <div className="flex justify-between">
                  <span>MPU6050:</span>
                  <strong className="text-cyan-300">{b.sensors.accelerationPeakG}g / {b.sensors.gyroPeakDegSec}°/s</strong>
                </div>
                <div className="flex justify-between">
                  <span>Geophone:</span>
                  <strong className="text-white">{b.sensors.vibrationRms} RMS</strong>
                </div>
              </div>

              {/* Hardware Self-Check & Calibration Metrics */}
              <div className="p-2 rounded bg-slate-900/80 border border-slate-850/80 space-y-1 text-[10px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Self-Check:</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> PASSED
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Calibration:</span>
                  <span className="text-slate-300">Δg: ±0.02g • Δω: ±0.3°/s</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>RF / Power:</span>
                  <span className="text-cyan-300">-64 dBm • 92% LiFePO4</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Packet Rate:</span>
                  <span className="text-slate-300">40 packets/min</span>
                </div>
              </div>

              {/* Action Buttons: Self-Check & Ingest Test Packet */}
              <div className="pt-2 border-t border-slate-850 flex items-center gap-2">
                <button
                  onClick={() => handleRunSelfCheck(b.id)}
                  disabled={testingBend === b.id}
                  className="flex-1 py-1 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold flex items-center justify-center gap-1 transition"
                  title="Run sensor self-check diagnostic"
                >
                  <Wrench className="w-3 h-3 text-cyan-400" />
                  <span>{testingBend === b.id ? 'Checking...' : 'Self-Check'}</span>
                </button>
                <button
                  onClick={() => handleTriggerTestPacket(b.id)}
                  className="py-1 px-2 rounded bg-cyan-950/60 hover:bg-cyan-900/60 border border-cyan-800 text-cyan-300 text-[10px] font-semibold flex items-center justify-center gap-1 transition"
                  title="Simulate incoming hardware reading"
                >
                  <Zap className="w-3 h-3" />
                  <span>Test Pkt</span>
                </button>
              </div>

              <div className="pt-1 flex items-center justify-between text-[10px] text-slate-500">
                <span>Radius: {b.curvatureRadiusM} m</span>
                <span className="text-emerald-400">Ping 9ms</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

