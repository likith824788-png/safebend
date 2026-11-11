import React from 'react';
import {
  Cpu,
  Activity,
  Zap,
  Compass,
  Radio,
  ArrowRight,
  Info,
  RadioTower,
  Eye,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { BEND_SENSOR_METADATA } from '../data/demoSensors';
import { getStatusColor } from '../utils/formatters';

export const SensorData: React.FC = () => {
  const { bends, setSelectedBend, refreshTelemetry } = useSimulation();

  const getSensorIcon = (type: string) => {
    switch (type) {
      case 'IR':
        return <Activity className="w-5 h-5 text-cyan-400" />;
      case 'ACCELEROMETER':
        return <Zap className="w-5 h-5 text-amber-400" />;
      case 'GYROSCOPE':
        return <Compass className="w-5 h-5 text-blue-400" />;
      case 'VIBRATION':
      default:
        return <Radio className="w-5 h-5 text-purple-400" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono-num tracking-wide">
              Bend Sensor Telemetry Matrix
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Distributed 4-sensor arrays at every critical hairpin bend (IR + Accelerometer + Gyroscope + Vibration)
          </p>
        </div>

        <button
          onClick={refreshTelemetry}
          className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition"
        >
          Poll Sensor Nodes
        </button>
      </div>

      {/* 4 Sensor Type Metadata Documentation Cards (Section 14) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {BEND_SENSOR_METADATA.map((sensor) => (
          <div
            key={sensor.type}
            className="p-4 rounded-xl glass-panel border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 font-mono">
                  {sensor.type} SENSOR
                </span>
                <div className="p-1.5 rounded-lg bg-slate-900 border border-slate-800">
                  {getSensorIcon(sensor.type)}
                </div>
              </div>
              <h3 className="font-bold text-white text-sm">{sensor.title}</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{sensor.purpose}</p>
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-1 font-mono">
              <div className="flex justify-between">
                <span>Sampling:</span>
                <span className="text-slate-200">{sensor.samplingRate}</span>
              </div>
              <div className="flex justify-between">
                <span>Range:</span>
                <span className="text-slate-200">{sensor.typicalRange}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Critical Hardware Topology Alert */}
      <div className="p-3.5 rounded-xl bg-blue-950/40 border border-blue-900/60 flex items-start gap-3 text-xs text-blue-200">
        <RadioTower className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold text-white block">HARDWARE TOPOLOGY NOTE:</span>
          <span>
            Sensors are installed at every critical bend. ESP32 units are NOT installed at every bend. ESP32 units are located at road entrance (before B1) and road exit (after B8) for traffic monitoring, adaptive signal actuation, and communication gateway.
          </span>
        </div>
      </div>

      {/* Complete Bend Sensor Table (Section 14) */}
      <div className="rounded-xl glass-panel border border-slate-800 overflow-hidden shadow-xl">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-900/70">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase text-white tracking-wider">
              Bend Sensor Live Status Matrix (B1 - B8)
            </span>
            <span className="text-[10px] text-slate-400 font-mono">Real-time Stream</span>
          </div>
          <span className="text-xs text-slate-400">Click any row to open waveform charts</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#090f1d] text-[11px] uppercase font-bold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Bend ID</th>
                <th className="px-4 py-3">IR Sensor</th>
                <th className="px-4 py-3">Accelerometer</th>
                <th className="px-4 py-3">Gyroscope</th>
                <th className="px-4 py-3">Vibration</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Last Update</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {bends.map((bend) => {
                const statusStyle = getStatusColor(bend.status);
                const isCritical = bend.status === 'critical';

                return (
                  <tr
                    key={bend.id}
                    onClick={() => setSelectedBend(bend)}
                    className="hover:bg-slate-850/60 cursor-pointer transition"
                  >
                    {/* Bend ID & Name */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded bg-slate-800 font-mono font-bold text-xs text-cyan-300 flex items-center justify-center border border-slate-700">
                          {bend.id}
                        </span>
                        <div>
                          <span className="font-bold text-white block">{bend.name}</span>
                          <span className="text-[10px] text-slate-400">
                            {bend.elevationMeters}m elev
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* IR */}
                    <td className="px-4 py-3 font-mono">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold ${
                          bend.sensors.irDetected
                            ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            bend.sensors.irDetected ? 'bg-emerald-400' : 'bg-slate-500'
                          }`}
                        />
                        {bend.sensors.irDetected ? 'Detected' : 'Clear'}
                      </span>
                    </td>

                    {/* Accelerometer */}
                    <td className="px-4 py-3 font-mono">
                      <span
                        className={
                          bend.sensors.acceleration > 1.8
                            ? 'text-red-400 font-bold'
                            : bend.sensors.acceleration > 1.2
                            ? 'text-amber-400'
                            : 'text-slate-300'
                        }
                      >
                        {bend.sensors.acceleration} g (
                        {bend.sensors.acceleration > 1.8 ? 'Abnormal' : 'Normal'})
                      </span>
                    </td>

                    {/* Gyroscope */}
                    <td className="px-4 py-3 font-mono">
                      <span
                        className={
                          bend.sensors.gyroTilt > 10
                            ? 'text-red-400 font-bold'
                            : bend.sensors.gyroTilt > 4
                            ? 'text-amber-400'
                            : 'text-slate-300'
                        }
                      >
                        {bend.sensors.gyroTilt}° (
                        {bend.sensors.gyroTilt > 10 ? 'Tilt Detected' : 'Normal'})
                      </span>
                    </td>

                    {/* Vibration */}
                    <td className="px-4 py-3 font-mono">
                      <span
                        className={`font-bold ${
                          bend.sensors.vibration > 70
                            ? 'text-red-400'
                            : bend.sensors.vibration > 45
                            ? 'text-amber-400'
                            : 'text-slate-300'
                        }`}
                      >
                        {bend.sensors.vibration} ({bend.sensors.vibrationStatus.toUpperCase()})
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${statusStyle.bg} ${statusStyle.text} border ${statusStyle.border}`}
                      >
                        {bend.status}
                      </span>
                    </td>

                    {/* Last Update */}
                    <td className="px-4 py-3 text-slate-400 font-mono text-[11px]">
                      {bend.lastUpdated}
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBend(bend);
                        }}
                        className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-white transition inline-flex items-center gap-1 text-[11px]"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
