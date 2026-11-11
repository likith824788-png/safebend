import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  BellRing,
  Truck,
  Clock,
  Radio,
  Eye,
  Activity,
  ArrowRight,
  Filter,
  X,
  Volume2,
  RefreshCw,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { SourceBadge } from '../components/common/SourceBadge';

// Comprehensive alert item definition
interface UnifiedAlertItem {
  id: string;
  title: string;
  category: 'ACCIDENT' | 'WARNING' | 'CRITICAL';
  bendId: string;
  bendName: string;
  chainageM: number;
  severity: 'Critical' | 'Warning' | 'Caution';
  status: 'Active' | 'Warning' | 'Confirmed' | 'Cleared';
  detectedAt: string;
  timestamp: string;
  reasonHeadline: string;
  evidenceNarrative: string;
  parameters: {
    irBlockedTimeSec: number;
    irThresholdSec: number;
    accelPeakG: number;
    accelThresholdG: number;
    gyroPeakDegSec: number;
    gyroThresholdDegSec: number;
    queueMeters: number;
    queueVehicles: number;
    tailHiddenInSightZone: boolean;
    systemLatencySec: number;
    weatherCondition: string;
    roadFrictionMu: number;
  };
}

export const IncidentsEmergency: React.FC = () => {
  const {
    emergencyModeActive,
    activateEmergencyStop,
    confirmSafetyAndRelease,
    entryASignal,
    entryBSignal,
  } = useSimulation();

  // Unified list of all corridor alerts (Warnings, Accidents, Critical Conditions)
  const [alertsList] = useState<UnifiedAlertItem[]>([
    {
      id: 'INC-2026-081',
      title: 'Vehicle Collision & Guardrail Impact at Blind Curve',
      category: 'ACCIDENT',
      bendId: 'B4',
      bendName: 'Bend 4 - Blind Hairpin 1',
      chainageM: 1360,
      severity: 'Critical',
      status: 'Confirmed',
      detectedAt: '2 min ago',
      timestamp: '14:32:10 IST',
      reasonHeadline:
        'Severe vehicle impact detected followed by persistent IR beam stoppage exceeding 52 seconds.',
      evidenceNarrative:
        'At 14:32:10 IST, MPU6050 accelerometer at Bend B4 registered an instantaneous shock spike of 2.85 g (exceeding 1.80 g crash threshold) accompanied by 88.4 °/s sudden angular yaw tilt. Simultaneously, the optical IR presence sensor registered continuous beam interruption for 52 consecutive seconds without vehicle exit. The stoppage is positioned directly inside the ±40 m sight-limited apex where incoming downhill traffic (approaching at 25 km/h) cannot visually detect the hazard. The queue has extended 38.5 m behind the bend, creating an imminent multi-vehicle pileup risk.',
      parameters: {
        irBlockedTimeSec: 52,
        irThresholdSec: 30,
        accelPeakG: 2.85,
        accelThresholdG: 1.80,
        gyroPeakDegSec: 88.4,
        gyroThresholdDegSec: 45.0,
        queueMeters: 38.5,
        queueVehicles: 7,
        tailHiddenInSightZone: true,
        systemLatencySec: 24.8,
        weatherCondition: 'Dry • Visibility 800 m',
        roadFrictionMu: 0.65,
      },
    },
    {
      id: 'WRN-2026-079',
      title: 'Vehicle Stoppage Exceeded 38s: Possible Mechanical Breakdown',
      category: 'WARNING',
      bendId: 'B6',
      bendName: 'Bend 6 - Steep Switchback',
      chainageM: 2040,
      severity: 'Warning',
      status: 'Warning',
      detectedAt: '8 min ago',
      timestamp: '14:26:05 IST',
      reasonHeadline:
        'Optical IR sensor blocked for 38 seconds exceeding the 30s threshold. Possible vehicle stall on ascending gradient.',
      evidenceNarrative:
        'Vehicle stop detected at Bend B6 (2,040 m chainage) for 38 consecutive seconds. The IR optical sensor continuous beam has been occluded past the 30-second stoppage threshold. Accelerometer values remain normal (1.02 g baseline), confirming zero collision impact. Local uphill vehicles are queuing at 5.5 m per vehicle. Warning beacons must be activated upstream to alert ascending drivers before queue reaches the blind approach curve.',
      parameters: {
        irBlockedTimeSec: 38,
        irThresholdSec: 30,
        accelPeakG: 1.02,
        accelThresholdG: 1.80,
        gyroPeakDegSec: 1.8,
        gyroThresholdDegSec: 45.0,
        queueMeters: 22.0,
        queueVehicles: 4,
        tailHiddenInSightZone: false,
        systemLatencySec: 26.1,
        weatherCondition: 'Dry • 28°C',
        roadFrictionMu: 0.68,
      },
    },
    {
      id: 'CRT-2026-074',
      title: 'Queue Tail Hidden in Sight-Limited Zone (Blind Curve Hazard)',
      category: 'CRITICAL',
      bendId: 'B5',
      bendName: 'Bend 5 - Mid-Hill Curve',
      chainageM: 1700,
      severity: 'Critical',
      status: 'Active',
      detectedAt: '14 min ago',
      timestamp: '14:20:48 IST',
      reasonHeadline:
        'Traffic queue tail has backed up 44 meters, extending directly into the ±40 m sight-limited curve zone.',
      evidenceNarrative:
        'Heavy directional surge has caused vehicles to stack behind Bend B5. IR count sensor registered a sudden inflow of 14 vehicles in 3 minutes while outflow rate dropped to 3 veh/min. As a result, the queue tail has extended 44 m behind the apex, which falls inside the ±40 m blind zone where stopping sight distance (SSD = 30 m at 25 km/h) is compromised for oncoming drivers.',
      parameters: {
        irBlockedTimeSec: 28,
        irThresholdSec: 30,
        accelPeakG: 0.98,
        accelThresholdG: 1.80,
        gyroPeakDegSec: 2.1,
        gyroThresholdDegSec: 45.0,
        queueMeters: 44.0,
        queueVehicles: 8,
        tailHiddenInSightZone: true,
        systemLatencySec: 18.4,
        weatherCondition: 'Clear',
        roadFrictionMu: 0.70,
      },
    },
    {
      id: 'WRN-2026-068',
      title: 'IR Beam Occlusion > 34s: Stationary Vehicle at Valley Apex',
      category: 'WARNING',
      bendId: 'B3',
      bendName: 'Bend 3 - Dense Forest Curve',
      chainageM: 1020,
      severity: 'Warning',
      status: 'Warning',
      detectedAt: '25 min ago',
      timestamp: '14:09:12 IST',
      reasonHeadline:
        'Continuous IR beam interruption for 34s detected at Bend B3 apex.',
      evidenceNarrative:
        'Vehicle stoppage logged at Bend B3 apex for 34 seconds. Infrared beam remained broken continuously without clear state. Zero impact registered on MPU6050 (0.95 g). Possible bus passenger boarding or temporary tourist vehicle pause along narrow shoulder.',
      parameters: {
        irBlockedTimeSec: 34,
        irThresholdSec: 30,
        accelPeakG: 0.95,
        accelThresholdG: 1.80,
        gyroPeakDegSec: 1.2,
        gyroThresholdDegSec: 45.0,
        queueMeters: 16.5,
        queueVehicles: 3,
        tailHiddenInSightZone: false,
        systemLatencySec: 22.0,
        weatherCondition: 'Dry • 27°C',
        roadFrictionMu: 0.68,
      },
    },
  ]);

  // Selected Alert state (defaults to first item)
  const [selectedAlert, setSelectedAlert] = useState<UnifiedAlertItem>(alertsList[0]);

  // Filter state for alerts list
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACCIDENTS' | 'WARNINGS' | 'CRITICAL'>('ALL');

  // Quick Action notification banner
  const [actionNotice, setActionNotice] = useState<{
    type: 'emergency' | 'warning' | 'patrol' | 'release';
    message: string;
  } | null>(null);

  // Filtered alerts
  const filteredAlerts = alertsList.filter((item) => {
    if (activeFilter === 'ACCIDENTS') return item.category === 'ACCIDENT';
    if (activeFilter === 'WARNINGS') return item.category === 'WARNING';
    if (activeFilter === 'CRITICAL') return item.category === 'CRITICAL';
    return true;
  });

  // 1. Quick Action: Initiate Emergency Stop
  const handleInitiateEmergencyStop = () => {
    activateEmergencyStop(`Emergency stop triggered for ${selectedAlert.bendId}`, selectedAlert.bendId);
    setActionNotice({
      type: 'emergency',
      message: `EMERGENCY STOP TRIGGERED: Entry A (0 m) and Entry B (3,000 m) signals locked to RED. Rescue hold countdown started.`,
    });
  };

  // 2. Quick Action: Give Warning Signal
  const handleGiveWarningSignal = () => {
    setActionNotice({
      type: 'warning',
      message: `WARNING SIGNAL BROADCAST: Flashing amber beacons & audible siren activated at ${selectedAlert.bendId} (${selectedAlert.chainageM} m) to warn approaching traffic.`,
    });
  };

  // 3. Quick Action: Dispatch Highway Patrol Unit
  const handleDispatchPatrol = () => {
    setActionNotice({
      type: 'patrol',
      message: `PATROL UNIT DISPATCHED: Alagar Koil Hill Highway Rescue Patrol team routed to ${selectedAlert.bendId} (${selectedAlert.chainageM} m). Estimated arrival: 3-5 mins.`,
    });
  };

  // 4. Quick Action: Clear Incident & Release Traffic
  const handleClearAndRelease = () => {
    confirmSafetyAndRelease();
    setActionNotice({
      type: 'release',
      message: `CORRIDOR CLEARED: Clearance verified. Entry A and Entry B signal heads released back to normal adaptive traffic flow.`,
    });
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      {/* 1. TOP HEADER & STATUS BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-200 gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-2 bg-rose-100 text-rose-600 rounded-xl">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-wide text-slate-900 font-mono-num">
              Incidents & Emergency Alerts
            </h1>
            {emergencyModeActive ? (
              <span className="text-xs px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-mono font-bold animate-pulse flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                EMERGENCY STOP ACTIVE (BOTH ENDS RED)
              </span>
            ) : (
              <span className="text-xs px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold">
                ACTIVE MONITORING STANDBY
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            3.0 km Alagar Koil hill road • Real-time telemetry alerts, accident evidence & emergency dispatch
          </p>
        </div>

        {/* Current Signal State Indicators */}
        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center gap-2">
            <span className="text-slate-500">Entry A:</span>
            <span
              className={`font-bold uppercase ${
                entryASignal.state === 'green'
                  ? 'text-emerald-600'
                  : entryASignal.state === 'amber'
                  ? 'text-amber-600'
                  : 'text-rose-600'
              }`}
            >
              {entryASignal.state}
            </span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs flex items-center gap-2">
            <span className="text-slate-500">Entry B:</span>
            <span
              className={`font-bold uppercase ${
                entryBSignal.state === 'green'
                  ? 'text-emerald-600'
                  : entryBSignal.state === 'amber'
                  ? 'text-amber-600'
                  : 'text-rose-600'
              }`}
            >
              {entryBSignal.state}
            </span>
          </div>
        </div>
      </div>

      {/* 2. QUICK ACTION SETUP BUTTONS (4 OPTIONS) */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
        <div className="text-[11px] font-bold text-slate-500 uppercase font-mono tracking-wider mb-3 flex items-center justify-between">
          <span>Quick Setup & Response Controls:</span>
          <span className="text-slate-700 font-semibold">Target: {selectedAlert.bendId} ({selectedAlert.bendName})</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Option 1: Initiate Emergency Stop */}
          <button
            onClick={handleInitiateEmergencyStop}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white text-xs font-bold font-mono transition shadow-sm cursor-pointer"
          >
            <AlertOctagon className="w-4 h-4 flex-shrink-0" />
            <span>1. Initiate Emergency Stop</span>
          </button>

          {/* Option 2: Give Warning Signal */}
          <button
            onClick={handleGiveWarningSignal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-98 text-white text-xs font-bold font-mono transition shadow-sm cursor-pointer"
          >
            <BellRing className="w-4 h-4 flex-shrink-0" />
            <span>2. Give Warning Signal</span>
          </button>

          {/* Option 3: Dispatch Patrol / Rescue Unit */}
          <button
            onClick={handleDispatchPatrol}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white text-xs font-bold font-mono transition shadow-sm cursor-pointer"
          >
            <Truck className="w-4 h-4 flex-shrink-0" />
            <span>3. Dispatch Patrol Unit</span>
          </button>

          {/* Option 4: Clear Road & Release Signals */}
          <button
            onClick={handleClearAndRelease}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white text-xs font-bold font-mono transition shadow-sm cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>4. Clear & Release Traffic</span>
          </button>
        </div>
      </div>

      {/* Dynamic Action Notification Toast / Banner */}
      {actionNotice && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-mono animate-in fade-in ${
            actionNotice.type === 'emergency'
              ? 'bg-red-50 border-red-200 text-red-900'
              : actionNotice.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : actionNotice.type === 'patrol'
              ? 'bg-cyan-50 border-cyan-200 text-cyan-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {actionNotice.type === 'emergency' && <AlertOctagon className="w-4 h-4 text-red-600" />}
            {actionNotice.type === 'warning' && <BellRing className="w-4 h-4 text-amber-600" />}
            {actionNotice.type === 'patrol' && <Truck className="w-4 h-4 text-cyan-600" />}
            {actionNotice.type === 'release' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            <span className="font-semibold">{actionNotice.message}</span>
          </div>
          <button
            onClick={() => setActionNotice(null)}
            className="p-1 rounded hover:bg-slate-200/60 text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. MAIN CONTENT: 2-COLUMN LAYOUT (ALERTS LIST ON LEFT, FULL EVIDENCE ON RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: LIST OF ALL ALERTS (WARNINGS, ACCIDENTS, CRITICAL CONDITIONS) */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
          {/* Header & Filter Chips */}
          <div className="space-y-3 pb-3 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-bold text-slate-900 uppercase font-mono tracking-wider">
                  Corridor Alert Log
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500 font-semibold">
                {filteredAlerts.length} Active / Recent
              </span>
            </div>

            {/* Filter Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-[11px] font-mono">
              <button
                onClick={() => setActiveFilter('ALL')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                  activeFilter === 'ALL'
                    ? 'bg-violet-600 text-white font-bold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                All ({alertsList.length})
              </button>
              <button
                onClick={() => setActiveFilter('ACCIDENTS')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                  activeFilter === 'ACCIDENTS'
                    ? 'bg-rose-600 text-white font-bold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Accidents
              </button>
              <button
                onClick={() => setActiveFilter('WARNINGS')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                  activeFilter === 'WARNINGS'
                    ? 'bg-amber-500 text-white font-bold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Warnings
              </button>
              <button
                onClick={() => setActiveFilter('CRITICAL')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                  activeFilter === 'CRITICAL'
                    ? 'bg-purple-600 text-white font-bold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                Critical
              </button>
            </div>
          </div>

          {/* List of Alerts */}
          <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
            {filteredAlerts.map((item) => {
              const isSelected = selectedAlert.id === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedAlert(item)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer font-mono ${
                    isSelected
                      ? 'bg-violet-50/70 border-violet-500 shadow-sm ring-1 ring-violet-400'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{item.id}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                        item.category === 'ACCIDENT'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : item.category === 'CRITICAL'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {item.category}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-800 mt-1.5 leading-snug">
                    {item.title}
                  </div>

                  <div className="text-[11px] text-violet-700 font-semibold mt-1">
                    {item.bendName} ({item.chainageM} m)
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2 pt-2 border-t border-slate-200">
                    <span>IR Blocked: {item.parameters.irBlockedTimeSec}s</span>
                    <span>{item.detectedAt}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: FULL EVIDENCE, REASON & PARAMETERS FOR CLICKED INCIDENT */}
        <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
          {/* Incident Detail Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-violet-700">
                  {selectedAlert.id}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold uppercase border ${
                    selectedAlert.category === 'ACCIDENT'
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : selectedAlert.category === 'CRITICAL'
                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {selectedAlert.category}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 font-mono mt-1">
                {selectedAlert.title}
              </h2>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Location: {selectedAlert.bendName} • Chainage: {selectedAlert.chainageM} m • Logged at: {selectedAlert.timestamp}
              </p>
            </div>

            <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-1 font-mono text-xs">
              <span className="text-slate-500 text-[10px]">Current Status:</span>
              <span className="px-3 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 font-bold">
                {selectedAlert.status}
              </span>
            </div>
          </div>

          {/* 1. WHAT'S THE REASON (CLEAR HEADLINE & NARRATIVE) */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
            <div className="flex items-center gap-2 text-amber-800 font-mono text-xs font-bold uppercase tracking-wider">
              <Activity className="w-4 h-4 text-amber-600" />
              <span>Reason for Alert:</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 font-mono leading-snug">
              {selectedAlert.reasonHeadline}
            </p>

            <div className="pt-2 border-t border-amber-200 text-xs text-slate-700 leading-relaxed font-sans space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase font-mono block">
                Full Evidence Telemetry Summary:
              </span>
              <p>{selectedAlert.evidenceNarrative}</p>
            </div>
          </div>

          {/* 2. PARAMETERS BREAKDOWN (SENSOR & GEOMETRY READINGS) */}
          <div className="space-y-2 pt-1">
            <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-violet-600" />
              <span>Exact Telemetry Parameters & Sensor Evidence:</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              {/* Parameter 1: IR Sensor Blocked Time */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">1. IR Optical Presence</span>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                      selectedAlert.parameters.irBlockedTimeSec > selectedAlert.parameters.irThresholdSec
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {selectedAlert.parameters.irBlockedTimeSec > selectedAlert.parameters.irThresholdSec ? 'OCCLUDED' : 'CLEAR'}
                  </span>
                </div>
                <div className="my-1.5">
                  <span className="text-2xl font-black text-slate-900 font-mono-num">
                    {selectedAlert.parameters.irBlockedTimeSec} s
                  </span>
                  <span className="text-xs text-slate-500 ml-1.5">blocked</span>
                </div>
                <div className="text-[10px] text-slate-500 pt-1.5 border-t border-slate-200 flex justify-between">
                  <span>Threshold Limit:</span>
                  <strong className="text-slate-900 font-bold">{selectedAlert.parameters.irThresholdSec} s</strong>
                </div>
              </div>

              {/* Parameter 2: MPU6050 Peak Acceleration */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">2. MPU6050 Peak Accel</span>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                      selectedAlert.parameters.accelPeakG > selectedAlert.parameters.accelThresholdG
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {selectedAlert.parameters.accelPeakG > selectedAlert.parameters.accelThresholdG ? 'IMPACT DETECTED' : 'NOMINAL'}
                  </span>
                </div>
                <div className="my-1.5">
                  <span className="text-2xl font-black text-rose-600 font-mono-num">
                    {selectedAlert.parameters.accelPeakG} g
                  </span>
                  <span className="text-xs text-slate-500 ml-1.5">impact shock</span>
                </div>
                <div className="text-[10px] text-slate-500 pt-1.5 border-t border-slate-200 flex justify-between">
                  <span>Crash Threshold:</span>
                  <strong className="text-slate-900 font-bold">{selectedAlert.parameters.accelThresholdG} g</strong>
                </div>
              </div>

              {/* Parameter 3: MPU6050 Angular Gyro Tilt */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">3. MPU6050 Gyro Tilt</span>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                      selectedAlert.parameters.gyroPeakDegSec > selectedAlert.parameters.gyroThresholdDegSec
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {selectedAlert.parameters.gyroPeakDegSec > selectedAlert.parameters.gyroThresholdDegSec ? 'ABNORMAL TILT' : 'STABLE'}
                  </span>
                </div>
                <div className="my-1.5">
                  <span className="text-2xl font-black text-slate-900 font-mono-num">
                    {selectedAlert.parameters.gyroPeakDegSec} °/s
                  </span>
                  <span className="text-xs text-slate-500 ml-1.5">angular rate</span>
                </div>
                <div className="text-[10px] text-slate-500 pt-1.5 border-t border-slate-200 flex justify-between">
                  <span>Tilt Threshold:</span>
                  <strong className="text-slate-900 font-bold">{selectedAlert.parameters.gyroThresholdDegSec} °/s</strong>
                </div>
              </div>

              {/* Parameter 4: Queue Length & Sight Zone Occlusion */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 uppercase font-semibold">4. Queue & Blind Zone</span>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                      selectedAlert.parameters.tailHiddenInSightZone
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200'
                    }`}
                  >
                    {selectedAlert.parameters.tailHiddenInSightZone ? 'HIDDEN TAIL' : 'VISIBLE'}
                  </span>
                </div>
                <div className="my-1.5">
                  <span className="text-2xl font-black text-slate-900 font-mono-num">
                    {selectedAlert.parameters.queueMeters} m
                  </span>
                  <span className="text-xs text-slate-500 ml-1.5 font-normal">
                    ({selectedAlert.parameters.queueVehicles} vehicles)
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 pt-1.5 border-t border-slate-200 flex justify-between">
                  <span>Curve Sight-Line:</span>
                  <strong className="text-slate-900 font-bold">±40 m curve apex</strong>
                </div>
              </div>
            </div>
          </div>

          {/* 3. LATENCY & SYSTEM TIMING METRICS */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono space-y-2">
            <span className="text-[10px] text-slate-500 uppercase font-bold block">
              Response Latency Chain & Environmental Context:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700">
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">Total Latency:</span>
                <strong className="text-violet-700 font-bold">{selectedAlert.parameters.systemLatencySec} s to Red</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">RF Mesh Status:</span>
                <strong className="text-emerald-700 font-bold">18 ms latency</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">Weather:</span>
                <strong className="text-slate-900 font-bold">{selectedAlert.parameters.weatherCondition}</strong>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">Pavement Friction:</span>
                <strong className="text-blue-700 font-bold">μ = {selectedAlert.parameters.roadFrictionMu}</strong>
              </div>
            </div>
          </div>

          {/* Direct Incident Actions */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs text-slate-500 font-mono">
              Action applied directly to <strong className="text-slate-900">{selectedAlert.bendId}</strong>
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={handleGiveWarningSignal}
                className="px-3.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-mono font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Warn Approaching Traffic</span>
              </button>
              <button
                onClick={handleInitiateEmergencyStop}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-mono font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>Stop Both Entries</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
