import React from 'react';
import {
  X,
  Activity,
  Zap,
  Compass,
  Radio,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useSimulation } from '../../context/SimulationContext';

export const SensorDetailModal: React.FC = () => {
  const { selectedBend, setSelectedBend } = useSimulation();

  // Synthetic sample waveforms for oscilloscope display
  const waveforms = [
    { time: '0s', accel: 0.12, gyro: 0.8, vibe: 0.05 },
    { time: '1s', accel: 0.14, gyro: 1.1, vibe: 0.06 },
    { time: '2s', accel: selectedBend?.status === 'critical' ? 2.4 : 0.18, gyro: selectedBend?.status === 'critical' ? 42 : 1.4, vibe: selectedBend?.status === 'critical' ? 0.85 : 0.07 },
    { time: '3s', accel: selectedBend?.status === 'critical' ? 1.8 : 0.15, gyro: selectedBend?.status === 'critical' ? 28 : 0.9, vibe: selectedBend?.status === 'critical' ? 0.72 : 0.05 },
    { time: '4s', accel: 0.11, gyro: 0.7, vibe: 0.04 },
    { time: '5s', accel: 0.13, gyro: 0.6, vibe: 0.05 },
  ];

  if (!selectedBend) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl text-slate-800 flex flex-col font-mono">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-white/95 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-violet-50 border border-violet-200 text-violet-700 font-bold text-sm shadow-xs">
              {selectedBend.id}
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base md:text-lg font-bold text-slate-900 tracking-wide">
                  {selectedBend.name}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    selectedBend.status === 'critical'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : selectedBend.status === 'warning'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {selectedBend.statusLabel}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Chainage: {selectedBend.chainageMeters} m • Radius: {selectedBend.curvatureRadiusM} m • Elevation: {selectedBend.elevationMeters} m
              </p>
            </div>
          </div>

          <button
            onClick={() => setSelectedBend(null)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 space-y-6">
          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* IR Sensor */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>IR Blocked Time</span>
                <Activity className="w-3.5 h-3.5 text-cyan-600" />
              </div>
              <div className="mt-2">
                <span className="text-base font-bold text-slate-900">
                  {selectedBend.sensors.irBlockedDurationSec} s
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5">Threshold: 30 s</p>
              </div>
            </div>

            {/* MPU6050 Accelerometer */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>MPU6050 Accel</span>
                <Zap className="w-3.5 h-3.5 text-amber-600" />
              </div>
              <div className="mt-2">
                <span className="text-base font-bold text-slate-900">
                  {selectedBend.sensors.accelerationPeakG} g
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {selectedBend.sensors.accelerationPeakG > 1.8 ? 'Crash Impact' : 'Normal G-Force'}
                </p>
              </div>
            </div>

            {/* MPU6050 Gyroscope */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>MPU6050 Gyro</span>
                <Compass className="w-3.5 h-3.5 text-blue-600" />
              </div>
              <div className="mt-2">
                <span className="text-base font-bold text-slate-900">
                  {selectedBend.sensors.gyroPeakDegSec} °/s
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5">Tilt / Roll Rate</p>
              </div>
            </div>

            {/* Geophone Vibration Sensor */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                <span>Geophone Vibration</span>
                <Radio className="w-3.5 h-3.5 text-purple-600" />
              </div>
              <div className="mt-2">
                <span className="text-base font-bold text-slate-900">
                  {selectedBend.sensors.vibrationRms} RMS
                </span>
                <p className="text-[10px] text-slate-500 mt-0.5 capitalize">
                  {selectedBend.sensors.vibrationStatus}
                </p>
              </div>
            </div>
          </div>

          {/* Real-time Telemetry Oscilloscope */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">Live Multi-Sensor Waveform Buffer</span>
              <span className="text-violet-700 font-bold text-[10px]">Sampling 1.2s intervals</span>
            </div>

            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={waveforms} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <XAxis dataKey="time" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      fontSize: '10px',
                      color: '#0f172a',
                    }}
                  />
                  <Line type="monotone" dataKey="accel" stroke="#d97706" dot={false} strokeWidth={2} name="Accel (g)" />
                  <Line type="monotone" dataKey="gyro" stroke="#0284c7" dot={false} strokeWidth={2} name="Gyro (°/s)" />
                  <Line type="monotone" dataKey="vibe" stroke="#9333ea" dot={false} strokeWidth={2} name="Vibration RMS" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Local Corridor Density & Sight-Limited Context */}
          <div className="p-4 rounded-xl bg-violet-50/50 border border-violet-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Local Density:</span>
              <span className="text-slate-900 font-bold">
                {selectedBend.localDensityVehKm} veh/km ({selectedBend.localDensityPcuKm} PCU/km)
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Sight-Limited Apex Zone:</span>
              <span className="text-violet-700 font-bold">±40 m around apex</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px] uppercase font-semibold">Event Classification:</span>
              <span className="text-slate-900 font-bold">{selectedBend.eventClass}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
