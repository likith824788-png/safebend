import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Bend } from '../types/bend';
import { TrafficStats, HourlyTrafficRow } from '../types/traffic';
import { Alert, Incident, IncidentStatus } from '../types/alert';
import { TrafficSignalNode, SignalPlanType, SignalRecommendation, SignalColor } from '../types/signal';
import {
  OperatingMode,
  ModeTimelineEvent,
  SystemHealth,
  SystemSettings,
  WeatherData,
} from '../types/system';
import { INITIAL_BENDS } from '../data/demoBends';
import {
  INITIAL_TRAFFIC_STATS,
  HOURLY_TRAFFIC_DATA,
  calculateSpeedFromPcuFlow,
  calculateLos,
  AVERAGE_PCU_FACTOR,
  buildFlowBreakdown,
} from '../data/demoTraffic';
import { INITIAL_ALERTS } from '../data/demoAlerts';
import { INITIAL_INCIDENTS } from '../data/demoIncidents';
import { isFirebaseConfigured, rtdb } from '../services/firebase';
import {
  SurgeWindowStats,
  DataQualityReport,
  SignalCommandType,
} from '../types/pipeline';
import { simulatorSource } from '../services/simulator';
import { signalCommandService } from '../services/signalCommands';
import { emailDispatchService } from '../services/emailService';
import { useAuth } from './AuthContext';
import {
  SignalStatus,
  SignalEvent,
  EventAck,
  ControlState,
  SensorLocationMap,
  DEFAULT_SENSOR_MAP,
  SignalPlan,
  ApplyPlanOptions,
  applyPlan as rtdbApplyPlan,
  setAutoEmergency as rtdbSetAutoEmergency,
  acknowledgeEvent as rtdbAcknowledgeEvent,
  subscribeEvents,
  subscribeAcks,
  subscribeControl,
  subscribeSensorMap,
  saveSensorMap,
  useSignalStatus,
  setSignalServiceDemoMode,
  demoEsp32Simulator,
  getSensorLocation,
} from '../services/signalControl';

export type DemoScenario =
  | 'NORMAL'
  | 'MEDIUM_FLOW'
  | 'HIGH_FLOW'
  | 'CONGESTED_FLOW'
  | 'ACCIDENT'
  | 'VEHICLE_STOPPAGE';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: number;
}

interface SimulationContextType {
  // Corridor & Telemetry
  bends: Bend[];
  trafficStats: TrafficStats;
  hourlyTraffic: HourlyTrafficRow[];
  alerts: Alert[];
  incidents: Incident[];
  activeIncident: Incident | null;

  // Operating Mode State Machine
  operatingMode: OperatingMode;
  modeExplanation: string;
  modeTimeline: ModeTimelineEvent[];

  // Road-End Signals (Entry A & Entry B)
  entryASignal: TrafficSignalNode;
  entryBSignal: TrafficSignalNode;
  entrySignal: TrafficSignalNode; // compatibility alias
  exitSignal: TrafficSignalNode;  // compatibility alias
  activeSignalPlan: SignalPlanType;
  signalRecommendation: SignalRecommendation;

  // Emergency & Rescue Hold
  emergencyModeActive: boolean;
  rescueHoldRemainingSec: number;
  confirmationPending: boolean;
  rescueHoldSafetyConfirmed: boolean;
  emergencyDetails?: { bendId: string; bendName: string; confidence: number };

  // Settings & System
  systemHealth: SystemHealth;
  weather: WeatherData;
  settings: SystemSettings;
  activeScenario: DemoScenario;
  selectedBend: Bend | null;
  toasts: ToastItem[];
  presentationMode: boolean;

  // Pipeline, Surge & Quality
  surgeStats: SurgeWindowStats;
  dataQuality: DataQualityReport;

  // UI Drawers & Overlays
  isAiDrawerOpen: boolean;
  setIsAiDrawerOpen: (open: boolean) => void;
  toggleAiDrawer: () => void;
  isNotificationOpen: boolean;
  setIsNotificationOpen: (open: boolean) => void;
  toggleNotificationCenter: () => void;

  // Data source mode (Live RTDB vs Demo simulator) & Hardware Telemetry
  dataMode: 'live' | 'demo';
  isLiveMode: boolean;
  setDataMode: (mode: 'live' | 'demo') => void;
  signalStatus: SignalStatus | null;
  esp32Online: boolean;
  serverOffsetMs: number;
  rtdbLoading: boolean;
  rtdbError: string | null;
  retryRtdb: () => void;
  signalEvents: SignalEvent[];
  signalAcks: Record<string, EventAck>;
  controlState: ControlState | null;
  sensorMap: SensorLocationMap;
  updateSensorMap: (nextMap: SensorLocationMap) => Promise<void>;
  toggleAutoEmergency: (enabled: boolean) => Promise<void>;
  acknowledgeSignalEvent: (eventId: string) => Promise<void>;
  applyHardwarePlan: (plan: SignalPlan, options?: ApplyPlanOptions) => Promise<number>;

  // Actions
  triggerScenario: (scenario: DemoScenario) => void;
  executeSignalCommand: (
    target: 'entryA' | 'entryB' | 'both',
    command: SignalCommandType,
    params?: any
  ) => Promise<boolean>;
  resetSimulation: () => void;
  setSelectedBend: (bend: Bend | null) => void;
  setPresentationMode: (active: boolean) => void;
  setActiveSignalPlan: (plan: SignalPlanType) => void;
  applySignalPlan: (
    plan: SignalPlanType,
    options?: {
      target?: 'entryA' | 'entryB' | 'both';
      greenTimeS?: number;
      amberTimeS?: number;
      redTimeS?: number;
      reason?: string;
      logCommand?: boolean;
    }
  ) => Promise<void>;
  setSignalState: (
    target: 'entryA' | 'entryB' | 'both',
    state: SignalColor,
    durationSec?: number
  ) => Promise<void>;
  setOperatingModeOverride: (mode: OperatingMode, reason?: string) => void;
  applySignalRecommendation: () => void;
  activateEmergencyStop: (reason?: string, targetBendId?: string) => void;
  startRescueHoldConfirmation: () => void;
  confirmSafetyAndRelease: () => void;
  resumeNormalTraffic: () => void;
  resolveIncident: (incidentId?: string) => void;
  updateIncidentStatus: (incidentId: string, nextStatus: IncidentStatus) => void;
  manualToggleSignal: (signalId: 'entryA' | 'entryB' | 'entry' | 'exit') => void;
  updateWeather: (partial: Partial<WeatherData>) => void;
  updateTrafficStats: (partial: Partial<TrafficStats>) => void;
  updateSettings: (newSettings: Partial<SystemSettings>) => void;
  toggleTheme: () => void;
  toggleAnimationPause: () => void;
  dismissToast: (id: string) => void;
  addToast: (title: string, message?: string, type?: ToastItem['type']) => void;
  refreshTelemetry: () => void;
}

const buildScenarioBends = (
  vehicleCounts: number[],
  speeds: number[],
  riskScores: number[]
): Bend[] =>
  INITIAL_BENDS.map((b, i) => ({
    ...b,
    vehicleCount: vehicleCounts[i] ?? b.vehicleCount,
    averageSpeedKmh: speeds[i] ?? b.averageSpeedKmh,
    localDensityVehKm: Number(((vehicleCounts[i] ?? b.vehicleCount) / 0.34).toFixed(1)),
    localDensityPcuKm: Number((((vehicleCounts[i] ?? b.vehicleCount) * AVERAGE_PCU_FACTOR) / 0.34).toFixed(1)),
    riskScore: riskScores[i] ?? b.riskScore,
    stoppedVehicles: 0,
    status: 'normal',
    statusLabel: 'Safe',
    eventClass: 'Normal',
    approachWarningTowardsA: false,
    approachWarningTowardsB: false,
    warningReason: undefined,
    lastUpdated: 'Just now',
    sensors: {
      ...b.sensors,
      irBlockedDurationSec: 2,
      accelerationPeakG: 1.0,
      gyroPeakDegSec: 1.4,
      vibrationRms: 0.14,
      acceleration: 1.0,
      gyroTilt: 1.4,
      vibration: 14,
      vibrationStatus: 'normal',
      stoppageDetected: false,
      stoppageDurationSec: 0,
      lastReadingTimestamp: Date.now(),
    },
  }));

const INITIAL_NORMAL_BENDS: Bend[] = buildScenarioBends(
  [9, 8, 9, 10, 8, 9, 8, 7],
  [27.4, 26.9, 26.6, 25.4, 26.2, 25.8, 26.8, 27.6],
  [14, 15, 16, 18, 15, 17, 14, 12]
);

const SimulationContext = createContext<SimulationContextType | null>(null);

const DATA_MODE_STORAGE_KEY = 'safebend_data_mode_v1';

const syncDemoEsp32Scenario = (scenario: DemoScenario) => {
  switch (scenario) {
    case 'NORMAL':
      demoEsp32Simulator.setScenarioState({
        queueA: 2,
        queueB: 1,
        plan: 'fixed',
        hold: false,
        blocked: false,
        sensors: '0000',
      });
      break;
    case 'MEDIUM_FLOW':
      demoEsp32Simulator.setScenarioState({
        queueA: 6,
        queueB: 5,
        plan: 'adaptive',
        hold: false,
        blocked: false,
        sensors: '0000',
      });
      break;
    case 'HIGH_FLOW':
      demoEsp32Simulator.setScenarioState({
        queueA: 12,
        queueB: 6,
        plan: 'adaptive',
        hold: false,
        blocked: false,
        sensors: '0000',
      });
      break;
    case 'CONGESTED_FLOW':
      demoEsp32Simulator.setScenarioState({
        queueA: 18,
        queueB: 15,
        plan: 'adaptive',
        hold: false,
        blocked: false,
        sensors: '0000',
      });
      break;
    case 'ACCIDENT':
      demoEsp32Simulator.setScenarioState({
        queueA: 14,
        queueB: 12,
        plan: 'emergency',
        hold: true,
        blocked: true,
        blockSensor: 2,
        sensors: '0100',
        emitBlockageEvent: true,
        detail: 'Simulated accident / blockage detected on Bend (first)',
      });
      break;
    case 'VEHICLE_STOPPAGE':
      demoEsp32Simulator.setScenarioState({
        queueA: 8,
        queueB: 7,
        plan: 'adaptive',
        hold: false,
        blocked: true,
        blockSensor: 3,
        sensors: '0010',
        emitBlockageEvent: true,
        detail: 'Simulated sensor detecting blockage for >= 5 s on Bend (second)',
      });
      break;
  }
};

export const SimulationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [dataMode, setDataModeState] = useState<'live' | 'demo'>(() => {
    try {
      const saved = localStorage.getItem(DATA_MODE_STORAGE_KEY);
      if (saved === 'demo' || saved === 'live') {
        return saved === 'live' && !rtdb ? 'demo' : saved;
      }
    } catch {
      // ignore storage errors
    }
    return isFirebaseConfigured && rtdb ? 'live' : 'demo';
  });

  const setDataMode = useCallback((mode: 'live' | 'demo') => {
    const resolved: 'live' | 'demo' = mode === 'live' && !rtdb ? 'demo' : mode;
    setDataModeState(resolved);
    setSignalServiceDemoMode(resolved === 'demo');
    try {
      localStorage.setItem(DATA_MODE_STORAGE_KEY, resolved);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    setSignalServiceDemoMode(dataMode === 'demo');
  }, [dataMode]);

  const {
    status: signalStatus,
    online: esp32Online,
    offsetMs: serverOffsetMs,
    loading: rtdbLoading,
    error: rtdbError,
    retry: retryRtdb,
  } = useSignalStatus({ demo: dataMode === 'demo' });

  const [signalEvents, setSignalEvents] = useState<SignalEvent[]>([]);
  const [signalAcks, setSignalAcks] = useState<Record<string, EventAck>>({});
  const [controlState, setControlState] = useState<ControlState | null>(null);
  const [sensorMap, setSensorMap] = useState<SensorLocationMap>({ ...DEFAULT_SENSOR_MAP });

  const [bends, setBends] = useState<Bend[]>(INITIAL_NORMAL_BENDS);
  const [trafficStats, setTrafficStats] = useState<TrafficStats>(INITIAL_TRAFFIC_STATS);
  const [hourlyTraffic] = useState<HourlyTrafficRow[]>(HOURLY_TRAFFIC_DATA);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([INITIAL_INCIDENTS[2]]);
  const [selectedBend, setSelectedBend] = useState<Bend | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeScenario, setActiveScenario] = useState<DemoScenario>('NORMAL');
  const [presentationMode, setPresentationMode] = useState<boolean>(false);

  // Operating Mode State Machine
  const [operatingMode, setOperatingMode] = useState<OperatingMode>('NORMAL');
  const [modeExplanation, setModeExplanation] = useState<string>(
    'All corridor sections nominal. Traffic flow 210 veh/h operating under Fixed-Time plan (45s/5s/50s).'
  );
  const [modeTimeline, setModeTimeline] = useState<ModeTimelineEvent[]>([
    {
      id: 'EV-1',
      timestamp: Date.now() - 600000,
      timeFormatted: '10 min ago',
      mode: 'NORMAL',
      reason: 'Corridor initialized in Normal Traffic Flow (Fixed-Time plan, 45s/5s/50s).',
    },
  ]);

  // System Settings with editable thresholds
  const [settings, setSettings] = useState<SystemSettings>({
    vehicleStoppageThresholdSec: 30, // Report design value: 30s
    rescueHoldConfirmationSec: 60,   // Report design value: 60s
    detectionLatencySec: 25,         // Report design value: ~25s ± 5s
    highTrafficThresholdVehMin: 5.0,
    criticalRiskThresholdPercent: 80,
    soundAlertsEnabled: true,
    autoSignalRecommendation: true,
    simulationTickIntervalMs: 2000,
    themeMode: 'light',
    animationPaused: false,
    mapSatelliteStyle: false,
  });

  // Signal Nodes: Entry A (Foothills) & Entry B (Summit)
  const [activeSignalPlan, setActiveSignalPlan] = useState<SignalPlanType>('fixed');

  const [entryASignal, setEntryASignal] = useState<TrafficSignalNode>({
    id: 'entryA',
    name: 'Entry A (Foothills - Chithirai)',
    nodeLabel: 'ESP32 Control Unit A (Chainage 0 m)',
    state: 'green',
    currentGreenSeconds: 45,
    remainingSeconds: 32,
    cycleSeconds: 100,
    totalCycleSeconds: 100,
    currentQueueVehicles: 2,
    queueMeters: 11.0,
    flowRateVehMin: 1.9,
    mode: 'manual',
    direction: 'UPHILL',
  });

  const [entryBSignal, setEntryBSignal] = useState<TrafficSignalNode>({
    id: 'entryB',
    name: 'Entry B (Summit - Alagar Koil)',
    nodeLabel: 'ESP32 Control Unit B (Chainage 3,000 m)',
    state: 'red',
    currentGreenSeconds: 45,
    remainingSeconds: 32,
    cycleSeconds: 100,
    totalCycleSeconds: 100,
    currentQueueVehicles: 1,
    queueMeters: 5.5,
    flowRateVehMin: 1.6,
    mode: 'manual',
    direction: 'DOWNHILL',
  });

  const [signalRecommendation, setSignalRecommendation] = useState<SignalRecommendation>({
    active: false,
    targetPlan: 'fixed',
    recommendation: 'Maintain Fixed-Time 45s/5s/50s Split',
    reason: 'Traffic flow (210 veh/h) and queues (2 vs 1 veh) are evenly balanced.',
    currentGreenA: 45,
    recommendedGreenA: 45,
    currentGreenB: 45,
    recommendedGreenB: 45,
    urgency: 'low',
  });

  // Emergency & Rescue Hold State
  const [emergencyModeActive, setEmergencyModeActive] = useState<boolean>(false);
  const [rescueHoldRemainingSec, setRescueHoldRemainingSec] = useState<number>(0);
  const [confirmationPending, setConfirmationPending] = useState<boolean>(false);
  const [rescueHoldSafetyConfirmed, setRescueHoldSafetyConfirmed] = useState<boolean>(false);

  // System Health & Weather
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    sensorNetworkPercent: 100,
    communicationStatus: 'ONLINE',
    firebaseStatus: isFirebaseConfigured ? 'CONNECTED' : 'DEMO MODE',
    mlServiceStatus: 'ONLINE',
    entryEsp32Status: 'ONLINE',
    exitEsp32Status: 'ONLINE',
    solarPowerPercent: 88,
    batteryPowerPercent: 82,
    totalTelemetryPacketsToday: 14820,
    uptimeHours: 342,
  });

  const [weather, setWeather] = useState<WeatherData>({
    temperatureC: 28.5,
    condition: 'Partly Cloudy',
    fogLevel: 'None',
    humidityPercent: 64,
    windSpeedKmh: 12.0,
    visibilityKm: 8.5,
    rainfallMm: 0.0,
    roadSurfaceCondition: 'Dry',
  });

  // Pipeline, Surge & Quality states
  const [surgeStats, setSurgeStats] = useState<SurgeWindowStats>({
    window10mEndA: 6,
    window10mEndB: 5,
    window20mEndA: 12,
    window20mEndB: 10,
    thresholdVeh: 30,
    timeWindowMin: 20,
    surgeDecisionActive: false,
    surgeWhy: 'Entry inflows balanced below 30 veh/20m surge threshold.',
  });
  const [dataQuality] = useState<DataQualityReport>(simulatorSource.getDataQualityReport());

  // Automated incident email dispatch to admin (likith824788@gmail.com) via Resend API
  useEffect(() => {
    incidents.forEach((inc) => {
      if (!inc.emailSent && inc.status !== 'Released') {
        emailDispatchService.sendIncidentEmail(inc);
        inc.emailSent = true;
      }
    });
  }, [incidents]);

  // UI Drawers
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState<boolean>(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState<boolean>(false);

  const toggleAiDrawer = useCallback(() => {
    setIsAiDrawerOpen((prev) => !prev);
  }, []);

  const toggleNotificationCenter = useCallback(() => {
    setIsNotificationOpen((prev) => !prev);
  }, []);

  const executeSignalCommand = useCallback(
    async (
      target: 'entryA' | 'entryB' | 'both',
      command: SignalCommandType,
      params?: any
    ): Promise<boolean> => {
      const cmd = await signalCommandService.issueCommand(
        target,
        command,
        params,
        'operator_console'
      );
      if (cmd.status === 'failed') {
        addToast(
          'Signal Command Rejected',
          cmd.error || 'Signal node did not acknowledge within timeout.',
          'error'
        );
        return false;
      }
      addToast(
        'Signal Command Issued',
        `${command} to ${target.toUpperCase()} (Latency: ${cmd.latencyMs || 850} ms)`,
        'success'
      );
      return true;
    },
    []
  );

  const addToast = useCallback(
    (title: string, message?: string, type: ToastItem['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      setToasts((prev) => [...prev, { id, title, message, type, timestamp: Date.now() }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const recordModeTransition = useCallback((mode: OperatingMode, reason: string, bendId?: string) => {
    setOperatingMode(mode);
    setModeExplanation(reason);
    setModeTimeline((prev) => [
      {
        id: `EV-${Date.now()}`,
        timestamp: Date.now(),
        timeFormatted: 'Just now',
        mode,
        reason,
        activeBendId: bendId,
      },
      ...prev.slice(0, 19),
    ]);
  }, []);

  const triggerScenario = useCallback(
    (scenario: DemoScenario) => {
      setActiveScenario(scenario);
      syncDemoEsp32Scenario(scenario);

      if (scenario === 'NORMAL') {
        simulatorSource.triggerScenario('NORMAL_FLOW');
        setEmergencyModeActive(false);
        setConfirmationPending(false);
        setRescueHoldRemainingSec(0);
        setRescueHoldSafetyConfirmed(false);
        setActiveSignalPlan('fixed');

        setBends(buildScenarioBends([9, 8, 9, 10, 8, 9, 8, 7], [27.4, 26.9, 26.6, 25.4, 26.2, 25.8, 26.8, 27.6], [14, 15, 16, 18, 15, 17, 14, 12]));
        setTrafficStats({
          totalVehiclesPassedToday: 3180,
          currentFlowRateVehHour: 210,
          currentFlowRatePcuHour: Math.round(210 * AVERAGE_PCU_FACTOR),
          flowRateTrendPercent: 1.8,
          averageCorridorSpeedKmh: 26.8,
          vcRatio: 0.22,
          currentLos: 'B',
          densityVehKm: Number((210 / 26.8).toFixed(1)),
          densityPcuKm: Number(((210 * AVERAGE_PCU_FACTOR) / 26.8).toFixed(1)),
          totalStoppedVehicles: 0,
          queueLengthMeters: 0,
          uphillPercentage: 54,
          downhillPercentage: 46,
          directionalImbalance: false,
          currentFlowRate: 210,
          congestionLevel: 'Low',
          imbalanceDetected: false,
          overallRiskLevel: 'LOW',
          flowBreakdown: buildFlowBreakdown(210, 26.8),
        });
        setEntryASignal((prev) => ({
          ...prev,
          state: 'green',
          currentGreenSeconds: 45,
          remainingSeconds: 32,
          cycleSeconds: 100,
          totalCycleSeconds: 100,
          currentQueueVehicles: 2,
          queueMeters: 11.0,
          flowRateVehMin: 1.9,
          mode: 'manual',
        }));
        setEntryBSignal((prev) => ({
          ...prev,
          state: 'red',
          currentGreenSeconds: 45,
          remainingSeconds: 32,
          cycleSeconds: 100,
          totalCycleSeconds: 100,
          currentQueueVehicles: 1,
          queueMeters: 5.5,
          flowRateVehMin: 1.6,
          mode: 'manual',
        }));
        setSignalRecommendation({
          active: false,
          targetPlan: 'fixed',
          recommendation: 'Maintain Fixed-Time 45s/5s/50s Split',
          reason: 'Normal flow (210 veh/h) and minimal queues (2 vs 1 veh) are handled efficiently by Fixed-Time cycles.',
          currentGreenA: 45,
          recommendedGreenA: 45,
          currentGreenB: 45,
          recommendedGreenB: 45,
          urgency: 'low',
        });
        setSurgeStats({
          window10mEndA: 6,
          window10mEndB: 5,
          window20mEndA: 12,
          window20mEndB: 10,
          thresholdVeh: 30,
          timeWindowMin: 20,
          surgeDecisionActive: false,
          surgeWhy: 'Entry inflows nominal (12 / 10 veh per 20 min).',
        });
        setAlerts([]);
        setIncidents([INITIAL_INCIDENTS[2]]);
        setSystemHealth((prev) => ({ ...prev, sensorNetworkPercent: 100, solarPowerPercent: 88, batteryPowerPercent: 82 }));
        setWeather({
          temperatureC: 28.5,
          condition: 'Partly Cloudy',
          fogLevel: 'None',
          humidityPercent: 64,
          windSpeedKmh: 12.0,
          visibilityKm: 8.5,
          rainfallMm: 0.0,
          roadSurfaceCondition: 'Dry',
        });
        recordModeTransition('NORMAL', 'Normal traffic flow (210 veh/h, 66 vehicles in corridor). Default Fixed-Time signal plan (45s/5s/50s) active.');
        addToast('Scenario: Normal Traffic Flow', '210 veh/h • Fixed-Time Plan active (45s Green / 5s Amber / 50s Red).', 'success');
      } else if (scenario === 'MEDIUM_FLOW') {
        simulatorSource.triggerScenario('NORMAL_FLOW');
        setEmergencyModeActive(false);
        setConfirmationPending(false);
        setRescueHoldRemainingSec(0);
        setRescueHoldSafetyConfirmed(false);
        setActiveSignalPlan('adaptive');

        setBends(buildScenarioBends([18, 17, 16, 19, 17, 18, 15, 14], [23.6, 23.1, 22.8, 21.4, 22.5, 21.8, 23.0, 23.8], [28, 30, 31, 36, 32, 35, 29, 26]));
        setTrafficStats({
          totalVehiclesPassedToday: 4480,
          currentFlowRateVehHour: 360,
          currentFlowRatePcuHour: Math.round(360 * AVERAGE_PCU_FACTOR),
          flowRateTrendPercent: 6.2,
          averageCorridorSpeedKmh: 22.9,
          vcRatio: 0.38,
          currentLos: 'C',
          densityVehKm: Number((360 / 22.9).toFixed(1)),
          densityPcuKm: Number(((360 * AVERAGE_PCU_FACTOR) / 22.9).toFixed(1)),
          totalStoppedVehicles: 0,
          queueLengthMeters: 44.0,
          uphillPercentage: 58,
          downhillPercentage: 42,
          directionalImbalance: false,
          currentFlowRate: 360,
          congestionLevel: 'Low',
          imbalanceDetected: false,
          overallRiskLevel: 'LOW',
          flowBreakdown: buildFlowBreakdown(360, 22.9),
        });
        setEntryASignal((prev) => ({
          ...prev,
          state: 'green',
          currentGreenSeconds: 28,
          remainingSeconds: 18,
          cycleSeconds: 62,
          totalCycleSeconds: 62,
          currentQueueVehicles: 5,
          queueMeters: 27.5,
          flowRateVehMin: 3.5,
          mode: 'adaptive',
        }));
        setEntryBSignal((prev) => ({
          ...prev,
          state: 'red',
          currentGreenSeconds: 24,
          remainingSeconds: 18,
          cycleSeconds: 62,
          totalCycleSeconds: 62,
          currentQueueVehicles: 3,
          queueMeters: 16.5,
          flowRateVehMin: 2.5,
          mode: 'adaptive',
        }));
        setSignalRecommendation({
          active: false,
          targetPlan: 'adaptive',
          recommendation: 'Adaptive Split Active (28s End A / 24s End B)',
          reason: 'Medium corridor demand (360 veh/h, 134 bend vehicles) balanced smoothly via dynamic cycle adjustment.',
          currentGreenA: 28,
          recommendedGreenA: 28,
          currentGreenB: 24,
          recommendedGreenB: 24,
          urgency: 'low',
        });
        setSurgeStats({
          window10mEndA: 11,
          window10mEndB: 8,
          window20mEndA: 21,
          window20mEndB: 16,
          thresholdVeh: 30,
          timeWindowMin: 20,
          surgeDecisionActive: false,
          surgeWhy: 'Medium steady demand: 21 uphill / 16 downhill veh per 20 min.',
        });
        setAlerts([]);
        setIncidents([INITIAL_INCIDENTS[2]]);
        setSystemHealth((prev) => ({ ...prev, sensorNetworkPercent: 100 }));
        setWeather({
          temperatureC: 29.0,
          condition: 'Partly Cloudy',
          fogLevel: 'None',
          humidityPercent: 61,
          windSpeedKmh: 11.0,
          visibilityKm: 8.0,
          rainfallMm: 0.0,
          roadSurfaceCondition: 'Dry',
        });
        recordModeTransition('ADAPTIVE', 'Medium traffic flow (360 veh/h, LOS C). Default Adaptive Signal Plan engaged (28s End A / 24s End B).');
        addToast('Scenario: Medium Flow', '360 veh/h • Adaptive Plan active (28s/24s split).', 'info');
      } else if (scenario === 'HIGH_FLOW') {
        simulatorSource.triggerScenario('SURGE_A');
        setEmergencyModeActive(false);
        setConfirmationPending(false);
        setRescueHoldRemainingSec(0);
        setRescueHoldSafetyConfirmed(false);
        setActiveSignalPlan('adaptive');

        setBends(
          buildScenarioBends([27, 25, 28, 31, 26, 29, 24, 22], [19.8, 19.1, 18.4, 16.4, 18.0, 16.9, 18.8, 19.6], [46, 48, 52, 62, 50, 58, 46, 44]).map(
            (b) =>
              b.id === 'B4' || b.id === 'B6'
                ? { ...b, status: 'caution', statusLabel: 'Caution', warningReason: `High uphill density (${b.vehicleCount} veh)` }
                : b
          )
        );
        setTrafficStats({
          totalVehiclesPassedToday: 5640,
          currentFlowRateVehHour: 475,
          currentFlowRatePcuHour: Math.round(475 * AVERAGE_PCU_FACTOR),
          flowRateTrendPercent: 14.5,
          averageCorridorSpeedKmh: 18.6,
          vcRatio: 0.50,
          currentLos: 'D',
          densityVehKm: Number((475 / 18.6).toFixed(1)),
          densityPcuKm: Number(((475 * AVERAGE_PCU_FACTOR) / 18.6).toFixed(1)),
          totalStoppedVehicles: 0,
          queueLengthMeters: 66.0,
          uphillPercentage: 70,
          downhillPercentage: 30,
          directionalImbalance: true,
          imbalanceMessage: 'Strong uphill bias (70:30) from foothills arrivals requiring priority green extension.',
          currentFlowRate: 475,
          congestionLevel: 'Moderate',
          imbalanceDetected: true,
          overallRiskLevel: 'MEDIUM',
          flowBreakdown: buildFlowBreakdown(475, 18.6, { id: 'B4', stopped: 0, queueM: 44, status: 'caution' }),
        });
        setEntryASignal((prev) => ({
          ...prev,
          state: 'green',
          currentGreenSeconds: 40,
          remainingSeconds: 26,
          cycleSeconds: 74,
          totalCycleSeconds: 74,
          currentQueueVehicles: 8,
          queueMeters: 44.0,
          flowRateVehMin: 5.5,
          mode: 'adaptive',
        }));
        setEntryBSignal((prev) => ({
          ...prev,
          state: 'red',
          currentGreenSeconds: 24,
          remainingSeconds: 26,
          cycleSeconds: 74,
          totalCycleSeconds: 74,
          currentQueueVehicles: 4,
          queueMeters: 22.0,
          flowRateVehMin: 2.4,
          mode: 'adaptive',
        }));
        setSignalRecommendation({
          active: true,
          targetPlan: 'adaptive',
          recommendation: 'Adaptive Uphill Priority: Entry A 40s / Entry B 24s',
          reason: 'Entry A queue reached 8 veh (44.0 m) under 70% uphill split.',
          currentGreenA: 40,
          recommendedGreenA: 40,
          currentGreenB: 24,
          recommendedGreenB: 24,
          urgency: 'medium',
        });
        setSurgeStats({
          window10mEndA: 19,
          window10mEndB: 9,
          window20mEndA: 34,
          window20mEndB: 18,
          thresholdVeh: 30,
          timeWindowMin: 20,
          surgeDecisionActive: true,
          surgeWhy: 'High uphill surge at Entry A: 34 veh/20 min (> 30 threshold).',
          meteredEnd: 'entryA',
        });
        setAlerts([
          {
            id: 'ALT-HIGH-301',
            bendId: 'B4',
            bendName: 'Bend 4 - Blind Hairpin 1',
            type: 'surge_imbalance',
            title: 'High Uphill Flow Surge (475 veh/h, 70% Uphill)',
            severity: 'Warning',
            confidence: 0.91,
            detectedAt: 'Just now',
            timestamp: Date.now(),
            status: 'active',
            sensorFusion: ['IR Entry Array', 'Corridor Speed Estimator'],
            metrics: { surgeCount: '34 veh / 20 min at Entry A' },
            recommendedAction: 'Adaptive signal plan active to clear uphill queue without saturating B4.',
          },
        ]);
        setIncidents([INITIAL_INCIDENTS[2]]);
        setSystemHealth((prev) => ({ ...prev, sensorNetworkPercent: 100 }));
        recordModeTransition('ADAPTIVE', 'High flow detected (475 veh/h, 70% uphill bias, 212 vehicles in corridor). Default Adaptive Plan active (40s/24s).');
        addToast('Scenario: High Flow', '475 veh/h • Adaptive Plan active (Entry A 40s / Entry B 24s).', 'warning');
      } else if (scenario === 'CONGESTED_FLOW') {
        simulatorSource.triggerScenario('SURGE_A');
        setEmergencyModeActive(false);
        setConfirmationPending(false);
        setRescueHoldRemainingSec(0);
        setRescueHoldSafetyConfirmed(false);
        setActiveSignalPlan('adaptive');

        setBends(
          buildScenarioBends([38, 37, 41, 45, 42, 43, 35, 33], [14.2, 13.8, 12.1, 11.5, 11.8, 12.4, 13.9, 14.8], [62, 64, 74, 84, 78, 80, 66, 60]).map(
            (b) =>
              b.id === 'B3' || b.id === 'B4' || b.id === 'B5' || b.id === 'B6'
                ? { ...b, status: 'warning', statusLabel: 'Congested', warningReason: `Heavy queue density (${b.vehicleCount} veh/segment)` }
                : b
          )
        );
        setTrafficStats({
          totalVehiclesPassedToday: 6890,
          currentFlowRateVehHour: 585,
          currentFlowRatePcuHour: Math.round(585 * AVERAGE_PCU_FACTOR),
          flowRateTrendPercent: 24.0,
          averageCorridorSpeedKmh: 13.4,
          vcRatio: 0.78,
          currentLos: 'E',
          densityVehKm: Number((585 / 13.4).toFixed(1)),
          densityPcuKm: Number(((585 * AVERAGE_PCU_FACTOR) / 13.4).toFixed(1)),
          totalStoppedVehicles: 0,
          queueLengthMeters: 121.0,
          uphillPercentage: 74,
          downhillPercentage: 26,
          directionalImbalance: true,
          imbalanceMessage: 'Heavy corridor saturation (585 veh/h, LOS E). Metering Entry B to drain uphill queue.',
          currentFlowRate: 585,
          congestionLevel: 'Heavy',
          imbalanceDetected: true,
          overallRiskLevel: 'HIGH',
          flowBreakdown: buildFlowBreakdown(585, 13.4, { id: 'B4', stopped: 0, queueM: 104, status: 'warning' }),
        });
        setEntryASignal((prev) => ({
          ...prev,
          state: 'green',
          currentGreenSeconds: 52,
          remainingSeconds: 34,
          cycleSeconds: 88,
          totalCycleSeconds: 88,
          currentQueueVehicles: 14,
          queueMeters: 77.0,
          flowRateVehMin: 7.2,
          mode: 'adaptive',
        }));
        setEntryBSignal((prev) => ({
          ...prev,
          state: 'red',
          currentGreenSeconds: 26,
          remainingSeconds: 34,
          cycleSeconds: 88,
          totalCycleSeconds: 88,
          currentQueueVehicles: 8,
          queueMeters: 44.0,
          flowRateVehMin: 2.6,
          mode: 'adaptive',
        }));
        setSignalRecommendation({
          active: true,
          targetPlan: 'adaptive',
          recommendation: 'Heavy Adaptive Metering: Entry A 52s / Entry B 26s',
          reason: 'Corridor saturated at 585 veh/h (LOS E, 121 m total queue). Extended uphill flush required.',
          currentGreenA: 52,
          recommendedGreenA: 52,
          currentGreenB: 26,
          recommendedGreenB: 26,
          urgency: 'high',
        });
        setSurgeStats({
          window10mEndA: 24,
          window10mEndB: 14,
          window20mEndA: 44,
          window20mEndB: 26,
          thresholdVeh: 30,
          timeWindowMin: 20,
          surgeDecisionActive: true,
          surgeWhy: 'Severe corridor inflow saturation: 44 veh/20 min at Entry A.',
          meteredEnd: 'entryB',
        });
        setAlerts([
          {
            id: 'ALT-CONG-201',
            bendId: 'B4',
            bendName: 'Bend 4 - Blind Hairpin 1',
            type: 'traffic_congestion',
            title: 'Heavy Corridor Congestion (585 veh/h • LOS E)',
            severity: 'high',
            confidence: 0.94,
            detectedAt: 'Just now',
            timestamp: Date.now(),
            status: 'active',
            sensorFusion: ['IR Entry Array', 'Corridor Queue Estimator'],
            metrics: { surgeCount: '44 veh / 20 min', stoppedDuration: 'Rolling queue 121m' },
            recommendedAction: 'Keep Adaptive metering active to prevent hairpin lockup at B4-B6.',
          },
        ]);
        setIncidents([INITIAL_INCIDENTS[2]]);
        setSystemHealth((prev) => ({ ...prev, sensorNetworkPercent: 100 }));
        recordModeTransition('ADAPTIVE', 'Congested flow (585 veh/h, 13.4 km/h, 314 vehicles across B1-B8). Default Adaptive metering active (52s/26s).');
        addToast('Scenario: Congested Flow', '585 veh/h (LOS E) • Heavy Adaptive Plan engaged.', 'warning');
      } else if (scenario === 'ACCIDENT') {
        const targetBend = 'B4';
        simulatorSource.triggerScenario('IMPACT', targetBend);
        setEmergencyModeActive(true);
        setRescueHoldRemainingSec(settings.rescueHoldConfirmationSec);
        setConfirmationPending(true);
        setRescueHoldSafetyConfirmed(false);
        setActiveSignalPlan('emergency');

        setBends(
          buildScenarioBends([30, 32, 35, 38, 24, 21, 18, 16], [11.2, 9.4, 5.2, 0, 14.5, 16.0, 18.2, 19.5], [48, 56, 72, 96, 44, 38, 30, 26]).map(
            (b) => {
              if (b.id === targetBend) {
                return {
                  ...b,
                  status: 'critical',
                  statusLabel: 'Critical',
                  eventClass: 'Impact',
                  stoppedVehicles: 2,
                  riskScore: 96,
                  approachWarningTowardsA: true,
                  approachWarningTowardsB: true,
                  warningReason: 'Impact detected at B4 (2.85g / 88.4°/s)',
                  sensors: {
                    ...b.sensors,
                    irBlockedDurationSec: 65,
                    accelerationPeakG: 2.85,
                    gyroPeakDegSec: 88.4,
                    vibrationRms: 0.78,
                    acceleration: 2.85,
                    gyroTilt: 88.4,
                    vibration: 78,
                    vibrationStatus: 'high',
                    stoppageDetected: true,
                    stoppageDurationSec: 65,
                  },
                };
              }
              if (b.id === 'B3') {
                return {
                  ...b,
                  status: 'warning',
                  statusLabel: 'Spillback',
                  warningReason: 'Queue tail backing up from Bend 4 incident',
                };
              }
              return b;
            }
          )
        );

        setEntryASignal((prev) => ({
          ...prev,
          state: 'red',
          currentGreenSeconds: 0,
          remainingSeconds: 0,
          currentQueueVehicles: 16,
          queueMeters: 88.0,
          flowRateVehMin: 0,
          mode: 'emergency',
        }));
        setEntryBSignal((prev) => ({
          ...prev,
          state: 'red',
          currentGreenSeconds: 0,
          remainingSeconds: 0,
          currentQueueVehicles: 14,
          queueMeters: 77.0,
          flowRateVehMin: 0,
          mode: 'emergency',
        }));
        setSignalRecommendation({
          active: true,
          targetPlan: 'emergency',
          recommendation: 'Emergency ALL-RED Rescue Hold Enforced',
          reason: 'Confirmed MPU6050 impact (2.85g) + geophone spike at Bend 4.',
          currentGreenA: 0,
          recommendedGreenA: 0,
          currentGreenB: 0,
          recommendedGreenB: 0,
          urgency: 'critical',
          suggestedHoldSeconds: settings.rescueHoldConfirmationSec,
        });
        setTrafficStats({
          totalVehiclesPassedToday: 5980,
          currentFlowRateVehHour: 540,
          currentFlowRatePcuHour: Math.round(540 * AVERAGE_PCU_FACTOR),
          flowRateTrendPercent: -42.0,
          averageCorridorSpeedKmh: 0,
          vcRatio: 0.92,
          currentLos: 'F',
          densityVehKm: 56.0,
          densityPcuKm: 58.8,
          totalStoppedVehicles: 2,
          queueLengthMeters: 165.0,
          uphillPercentage: 64,
          downhillPercentage: 36,
          directionalImbalance: true,
          imbalanceMessage: 'Corridor halted: Collision impact at Bend 4 blocking both lanes.',
          currentFlowRate: 540,
          congestionLevel: 'Severe',
          imbalanceDetected: true,
          overallRiskLevel: 'CRITICAL',
          flowBreakdown: buildFlowBreakdown(540, 8.5, { id: 'B4', stopped: 2, queueM: 143, status: 'critical' }),
        });
        setSurgeStats({
          window10mEndA: 14,
          window10mEndB: 12,
          window20mEndA: 29,
          window20mEndB: 25,
          thresholdVeh: 30,
          timeWindowMin: 20,
          surgeDecisionActive: false,
          surgeWhy: 'Entry portals locked RED during emergency rescue hold.',
        });
        setAlerts([INITIAL_ALERTS[0]]);
        setIncidents([INITIAL_INCIDENTS[0], INITIAL_INCIDENTS[2]]);
        recordModeTransition(
          'EMERGENCY',
          'Impact detected at Bend 4 (MPU6050 2.85g + 88.4°/s, Vibration RMS 0.78). Default Emergency ALL-RED Hold active.',
          targetBend
        );
        emailDispatchService.dispatchImpactAlert(targetBend, 2.85, 88.4, 0.78);
        addToast(
          'Scenario: Accidents Happened',
          'Impact at Bend 4. Emergency Mode active (Entry A & B locked RED).',
          'error'
        );
      } else if (scenario === 'VEHICLE_STOPPAGE') {
        const targetBend = 'B5';
        simulatorSource.triggerScenario('LONG_STOP', targetBend);
        setEmergencyModeActive(false);
        setConfirmationPending(false);
        setRescueHoldRemainingSec(0);
        setRescueHoldSafetyConfirmed(false);
        setActiveSignalPlan('adaptive');

        setBends(
          buildScenarioBends([23, 24, 25, 27, 29, 22, 20, 19], [18.5, 17.8, 16.5, 14.8, 4.2, 16.2, 17.6, 18.8], [38, 40, 44, 52, 68, 42, 36, 34]).map(
            (b) => {
              if (b.id === targetBend) {
                return {
                  ...b,
                  status: 'warning',
                  statusLabel: 'Warning',
                  eventClass: 'Stoppage',
                  stoppedVehicles: 1,
                  riskScore: 68,
                  approachWarningTowardsA: true,
                  approachWarningTowardsB: true,
                  warningReason: 'Vehicle stoppage detected (IR occluded 48s at B5)',
                  sensors: {
                    ...b.sensors,
                    irBlockedDurationSec: 48,
                    accelerationPeakG: 1.04,
                    gyroPeakDegSec: 1.9,
                    vibrationRms: 0.21,
                    acceleration: 1.04,
                    gyroTilt: 1.9,
                    vibration: 21,
                    vibrationStatus: 'normal',
                    stoppageDetected: true,
                    stoppageDurationSec: 48,
                  },
                };
              }
              return b;
            }
          )
        );
        setTrafficStats({
          totalVehiclesPassedToday: 5120,
          currentFlowRateVehHour: 430,
          currentFlowRatePcuHour: Math.round(430 * AVERAGE_PCU_FACTOR),
          flowRateTrendPercent: 8.5,
          averageCorridorSpeedKmh: 15.2,
          vcRatio: 0.62,
          currentLos: 'D',
          densityVehKm: Number((430 / 15.2).toFixed(1)),
          densityPcuKm: Number(((430 * AVERAGE_PCU_FACTOR) / 15.2).toFixed(1)),
          totalStoppedVehicles: 1,
          queueLengthMeters: 60.5,
          uphillPercentage: 62,
          downhillPercentage: 38,
          directionalImbalance: true,
          imbalanceMessage: 'Single-lane blockage at Bend 5 reducing corridor discharge.',
          currentFlowRate: 430,
          congestionLevel: 'Heavy',
          imbalanceDetected: true,
          overallRiskLevel: 'HIGH',
          flowBreakdown: buildFlowBreakdown(430, 15.2, { id: 'B5', stopped: 1, queueM: 49.5, status: 'warning' }),
        });
        setEntryASignal((prev) => ({
          ...prev,
          state: 'green',
          currentGreenSeconds: 34,
          remainingSeconds: 20,
          cycleSeconds: 68,
          totalCycleSeconds: 68,
          currentQueueVehicles: 7,
          queueMeters: 38.5,
          flowRateVehMin: 4.5,
          mode: 'adaptive',
        }));
        setEntryBSignal((prev) => ({
          ...prev,
          state: 'red',
          currentGreenSeconds: 24,
          remainingSeconds: 20,
          cycleSeconds: 68,
          totalCycleSeconds: 68,
          currentQueueVehicles: 4,
          queueMeters: 22.0,
          flowRateVehMin: 2.7,
          mode: 'adaptive',
        }));
        setSignalRecommendation({
          active: true,
          targetPlan: 'adaptive',
          recommendation: 'Adaptive Queue Flush: Entry A 34s / Entry B 24s',
          reason: `IR beam stalled 48s (> ${settings.vehicleStoppageThresholdSec}s threshold) at Bend 5. Metering incoming platoons.`,
          currentGreenA: 34,
          recommendedGreenA: 34,
          currentGreenB: 24,
          recommendedGreenB: 24,
          urgency: 'high',
        });
        setSurgeStats({
          window10mEndA: 15,
          window10mEndB: 10,
          window20mEndA: 27,
          window20mEndB: 20,
          thresholdVeh: 30,
          timeWindowMin: 20,
          surgeDecisionActive: false,
          surgeWhy: 'Adaptive metering moderating arrivals behind Bend 5 stoppage.',
        });
        setAlerts([
          {
            ...INITIAL_ALERTS[1],
            id: 'ALT-STOP-501',
            bendId: 'B5',
            bendName: 'Bend 5 - Midpoint',
            title: 'Vehicle Stoppage Detected: IR Blocked 48s at Bend 5',
            severity: 'high',
            status: 'active',
            detectedAt: 'Just now',
            timestamp: Date.now(),
            metrics: { ...INITIAL_ALERTS[1].metrics, stoppedDuration: '48s' },
          },
        ]);
        setIncidents([
          {
            ...INITIAL_INCIDENTS[1],
            id: 'INC-2026-083',
            bendId: 'B5',
            bendName: 'Bend 5 - Midpoint',
            chainageM: 1700,
            status: 'Warning',
            detectedAtFormatted: 'Just now',
            evidence: { ...INITIAL_INCIDENTS[1].evidence, irBlockedTimeSec: 48 },
            queueBehindIncidentMeters: 49.5,
          },
          INITIAL_INCIDENTS[2],
        ]);
        recordModeTransition(
          'WARNING',
          `Vehicle stoppage detected at Bend 5 (IR blocked 48s > ${settings.vehicleStoppageThresholdSec}s). Default Adaptive Plan regulating inflow.`,
          targetBend
        );
        emailDispatchService.dispatchPossibleBlockageAlert(targetBend, 48000, settings.vehicleStoppageThresholdSec * 1000);
        addToast(
          'Scenario: Vehicle Stoppage Detected',
          'Bend 5 IR stalled 48s • Warning Mode + Adaptive Signal Plan active.',
          'warning'
        );
      }
    },
    [settings, recordModeTransition, addToast]
  );

  const activateEmergencyStop = useCallback(
    (reason = 'Manual emergency stop triggered by operator', targetBendId = 'B4') => {
      setEmergencyModeActive(true);
      setRescueHoldRemainingSec(settings.rescueHoldConfirmationSec);
      setConfirmationPending(true);
      setRescueHoldSafetyConfirmed(false);
      setActiveSignalPlan('emergency');
      setEntryASignal((prev) => ({ ...prev, state: 'red', remainingSeconds: 0, mode: 'emergency' }));
      setEntryBSignal((prev) => ({ ...prev, state: 'red', remainingSeconds: 0, mode: 'emergency' }));
      setTrafficStats((prev) => ({
        ...prev,
        currentFlowRateVehHour: 535,
        currentFlowRatePcuHour: Math.round(535 * AVERAGE_PCU_FACTOR),
        averageCorridorSpeedKmh: 0,
        vcRatio: 0.88,
        currentLos: 'F',
        totalStoppedVehicles: 2,
        queueLengthMeters: 145,
        congestionLevel: 'Severe',
        overallRiskLevel: 'CRITICAL',
      }));
      recordModeTransition('EMERGENCY', reason, targetBendId);
      addToast('Emergency Stop Active', 'Both road-end signals locked to RED.', 'error');
    },
    [settings.rescueHoldConfirmationSec, recordModeTransition, addToast]
  );

  const startRescueHoldConfirmation = useCallback(() => {
    setConfirmationPending(true);
  }, []);

  const confirmSafetyAndRelease = useCallback(() => {
    setRescueHoldSafetyConfirmed(true);
    setConfirmationPending(false);
    setEmergencyModeActive(false);
    triggerScenario('NORMAL');
  }, [triggerScenario]);

  const resumeNormalTraffic = useCallback(() => {
    confirmSafetyAndRelease();
  }, [confirmSafetyAndRelease]);

  const resolveIncident = useCallback(
    (_incidentId?: string) => {
      confirmSafetyAndRelease();
    },
    [confirmSafetyAndRelease]
  );

  const updateIncidentStatus = useCallback(
    (incidentId: string, nextStatus: IncidentStatus) => {
      setIncidents((prev) =>
        prev.map((inc) => (inc.id === incidentId ? { ...inc, status: nextStatus } : inc))
      );
      addToast(`Incident ${incidentId}`, `Status advanced to: ${nextStatus}`, 'info');
    },
    [addToast]
  );

  const applySignalRecommendation = useCallback(() => {
    if (!signalRecommendation.active) return;
    setEntryASignal((prev) => ({
      ...prev,
      currentGreenSeconds: signalRecommendation.recommendedGreenA,
    }));
    setEntryBSignal((prev) => ({
      ...prev,
      currentGreenSeconds: signalRecommendation.recommendedGreenB,
    }));
    setSignalRecommendation((prev) => ({ ...prev, active: false }));
    addToast('Signal Recommendation Applied', signalRecommendation.recommendation, 'success');
  }, [signalRecommendation, addToast]);

  const manualToggleSignal = useCallback((signalId: 'entryA' | 'entryB' | 'entry' | 'exit') => {
    setEmergencyModeActive(false);
    const isEntryA = signalId === 'entryA' || signalId === 'entry';
    const currentState = isEntryA ? entryASignal.state : entryBSignal.state;
    const nextState: SignalColor = currentState === 'green' ? 'red' : 'green';

    if (isEntryA) {
      setEntryASignal((prev) => ({
        ...prev,
        state: nextState,
        remainingSeconds: 30,
        mode: 'manual',
      }));
    } else {
      setEntryBSignal((prev) => ({
        ...prev,
        state: nextState,
        remainingSeconds: 30,
        mode: 'manual',
      }));
    }

    if (dataMode === 'live') {
      rtdbApplyPlan('custom', {
        custom: {
          green: nextState === 'green' ? 35 : 10,
          amber: 5,
          red: nextState === 'red' ? 35 : 10,
          target: isEntryA ? 'A' : 'B',
        },
        issuedBy: user?.email || user?.displayName || 'operator',
      }).catch((err) => console.warn('Sync manualToggleSignal to RTDB:', err));
    }
  }, [entryASignal.state, entryBSignal.state, dataMode, user]);

  const applySignalPlan = useCallback(
    async (
      plan: SignalPlanType,
      options?: {
        target?: 'entryA' | 'entryB' | 'both';
        greenTimeS?: number;
        amberTimeS?: number;
        redTimeS?: number;
        reason?: string;
        logCommand?: boolean;
      }
    ) => {
      const target = options?.target || 'both';
      setActiveSignalPlan(plan);

      if (plan === 'emergency') {
        setEmergencyModeActive(true);
        if (target === 'entryA' || target === 'both') {
          setEntryASignal((prev) => ({
            ...prev,
            state: 'red',
            currentGreenSeconds: 0,
            remainingSeconds: 0,
            mode: 'emergency',
          }));
        }
        if (target === 'entryB' || target === 'both') {
          setEntryBSignal((prev) => ({
            ...prev,
            state: 'red',
            currentGreenSeconds: 0,
            remainingSeconds: 0,
            mode: 'emergency',
          }));
        }
        if (options?.logCommand !== false) {
          await executeSignalCommand(target, 'EMERGENCY_HOLD', {
            plan,
            reason: options?.reason || 'Emergency All-RED Hold activated',
          });
        }
        return;
      }

      setEmergencyModeActive(false);
      setConfirmationPending(false);

      if (plan === 'fixed') {
        const updateFixed = (prev: TrafficSignalNode, isA: boolean): TrafficSignalNode => ({
          ...prev,
          state: prev.state === 'red' && !isA ? 'red' : isA ? 'green' : prev.state === 'green' ? 'green' : 'red',
          currentGreenSeconds: 45,
          remainingSeconds: isA ? 45 : 45,
          cycleSeconds: 100,
          totalCycleSeconds: 100,
          mode: 'manual',
        });
        if (target === 'entryA' || target === 'both') {
          setEntryASignal((prev) => updateFixed(prev, true));
        }
        if (target === 'entryB' || target === 'both') {
          setEntryBSignal((prev) => ({
            ...updateFixed(prev, false),
            state: target === 'both' ? 'red' : prev.state,
          }));
        }
        setSignalRecommendation((prev) => ({
          ...prev,
          active: trafficStats.directionalImbalance,
          targetPlan: 'fixed',
          recommendation: 'Fixed-Time Plan Overridden (45s/5s/50s)',
          reason:
            options?.reason ||
            'Operator enforced 100s fixed cycle. Monitor Entry A queue buildup if demand exceeds 420 veh/h.',
          currentGreenA: 45,
          currentGreenB: 45,
        }));
      } else if (plan === 'adaptive') {
        const calcGreenA = Math.min(60, Math.max(18, Math.round(2.5 * entryASignal.currentQueueVehicles + 5)));
        const calcGreenB = Math.min(60, Math.max(18, Math.round(2.5 * entryBSignal.currentQueueVehicles + 5)));
        const cycle = calcGreenA + calcGreenB + 10;
        if (target === 'entryA' || target === 'both') {
          setEntryASignal((prev) => ({
            ...prev,
            state: 'green',
            currentGreenSeconds: calcGreenA,
            remainingSeconds: calcGreenA,
            cycleSeconds: cycle,
            totalCycleSeconds: cycle,
            mode: 'adaptive',
          }));
        }
        if (target === 'entryB' || target === 'both') {
          setEntryBSignal((prev) => ({
            ...prev,
            state: target === 'both' ? 'red' : prev.state,
            currentGreenSeconds: calcGreenB,
            remainingSeconds: calcGreenA,
            cycleSeconds: cycle,
            totalCycleSeconds: cycle,
            mode: 'adaptive',
          }));
        }
        setSignalRecommendation({
          active: false,
          targetPlan: 'adaptive',
          recommendation: `Adaptive Split Enforced (Entry A: ${calcGreenA}s / Entry B: ${calcGreenB}s)`,
          reason: options?.reason || 'Queue-weighted formula clamp(2.5*Q + 5, 18..60s) active.',
          currentGreenA: calcGreenA,
          recommendedGreenA: calcGreenA,
          currentGreenB: calcGreenB,
          recommendedGreenB: calcGreenB,
          urgency: 'low',
        });
      } else {
        const g = options?.greenTimeS ?? 40;
        const a = options?.amberTimeS ?? 4;
        const r = options?.redTimeS ?? 45;
        const total = g + a + r;
        if (target === 'entryA' || target === 'both') {
          setEntryASignal((prev) => ({
            ...prev,
            state: 'green',
            currentGreenSeconds: g,
            remainingSeconds: g,
            cycleSeconds: total,
            totalCycleSeconds: total,
            mode: 'manual',
          }));
        }
        if (target === 'entryB' || target === 'both') {
          setEntryBSignal((prev) => ({
            ...prev,
            state: target === 'both' ? 'red' : 'green',
            currentGreenSeconds: g,
            remainingSeconds: target === 'both' ? g : r,
            cycleSeconds: total,
            totalCycleSeconds: total,
            mode: 'manual',
          }));
        }
      }

      setModeTimeline((prev) => [
        {
          id: `EV-${Date.now()}`,
          timestamp: Date.now(),
          timeFormatted: 'Just now',
          mode: operatingMode === 'EMERGENCY' ? 'ADAPTIVE' : operatingMode,
          reason:
            options?.reason ||
            `Signal plan switched to ${plan.toUpperCase()} on ${target.toUpperCase()}`,
        },
        ...prev.slice(0, 19),
      ]);

      if (options?.logCommand !== false) {
        await executeSignalCommand(target, 'SET_PLAN', {
          plan,
          greenTimeA: options?.greenTimeS,
          greenTimeB: options?.greenTimeS,
          reason: options?.reason || `Signal plan overridden to ${plan.toUpperCase()}`,
        });
      }
    },
    [
      entryASignal.currentQueueVehicles,
      entryBSignal.currentQueueVehicles,
      trafficStats.directionalImbalance,
      operatingMode,
      executeSignalCommand,
    ]
  );

  const setSignalState = useCallback(
    async (target: 'entryA' | 'entryB' | 'both', state: SignalColor, durationSec = 35) => {
      if (state !== 'red') {
        setEmergencyModeActive(false);
        setConfirmationPending(false);
      }
      if (target === 'entryA' || target === 'both') {
        setEntryASignal((prev) => ({
          ...prev,
          state,
          remainingSeconds: state === 'red' && activeSignalPlan === 'emergency' ? 0 : durationSec,
          mode: 'manual',
        }));
      }
      if (target === 'entryB' || target === 'both') {
        setEntryBSignal((prev) => ({
          ...prev,
          state,
          remainingSeconds: state === 'red' && activeSignalPlan === 'emergency' ? 0 : durationSec,
          mode: 'manual',
        }));
      }
      await executeSignalCommand(target, 'SET_STATE', {
        state,
        holdDurationSec: durationSec,
        reason: `Signal forced to ${state.toUpperCase()} (${durationSec}s)`,
      });

      if (dataMode === 'live') {
        rtdbApplyPlan('custom', {
          custom: {
            green: state === 'green' ? durationSec : 15,
            amber: 5,
            red: state === 'red' ? durationSec : 15,
            target: target === 'both' ? 'both' : target === 'entryA' ? 'A' : 'B',
          },
          issuedBy: user?.email || user?.displayName || 'operator',
        }).catch((err) => console.warn('Sync setSignalState to RTDB warning:', err));
      }
    },
    [activeSignalPlan, executeSignalCommand, dataMode, user]
  );

  const setOperatingModeOverride = useCallback(
    (mode: OperatingMode, reason?: string) => {
      if (mode === 'EMERGENCY') {
        activateEmergencyStop(reason || 'Operating mode switched to EMERGENCY', 'B4');
        return;
      }
      setEmergencyModeActive(false);
      setConfirmationPending(false);
      recordModeTransition(mode, reason || `Corridor mode switched to ${mode}`);
      addToast(`Mode: ${mode}`, reason || `Operating mode updated to ${mode}`, 'info');
    },
    [activateEmergencyStop, recordModeTransition, addToast]
  );

  const updateWeather = useCallback(
    (partial: Partial<WeatherData>) => {
      setWeather((prev) => {
        const next = { ...prev, ...partial };
        if (partial.rainfallMm !== undefined && partial.roadSurfaceCondition === undefined) {
          next.roadSurfaceCondition =
            partial.rainfallMm > 15 ? 'Slippery' : partial.rainfallMm > 3 ? 'Wet' : partial.rainfallMm > 0 ? 'Damp' : 'Dry';
        }
        return next;
      });
      addToast('Weather Updated', 'Corridor weather & surface telemetry adjusted.', 'info');
    },
    [addToast]
  );

  const updateTrafficStats = useCallback(
    (partial: Partial<TrafficStats>) => {
      setTrafficStats((prev) => {
        const flow = partial.currentFlowRateVehHour ?? prev.currentFlowRateVehHour;
        const pcu = Math.round(flow * AVERAGE_PCU_FACTOR);
        const speed = partial.averageCorridorSpeedKmh ?? calculateSpeedFromPcuFlow(pcu);
        const vc = Number((pcu / 1000).toFixed(2));
        const los = calculateLos(vc);
        const uphill = partial.uphillPercentage ?? prev.uphillPercentage;
        const downhill = partial.downhillPercentage ?? 100 - uphill;
        const imbalance = partial.directionalImbalance ?? Math.abs(uphill - downhill) >= 30;
        const congestion =
          partial.congestionLevel ??
          (flow >= 520 ? 'Heavy' : flow >= 420 ? 'Moderate' : 'Low');
        const density = Number((flow / Math.max(4, speed)).toFixed(1));

        return {
          ...prev,
          ...partial,
          currentFlowRateVehHour: flow,
          currentFlowRate: flow,
          currentFlowRatePcuHour: pcu,
          averageCorridorSpeedKmh: speed,
          vcRatio: vc,
          currentLos: los,
          uphillPercentage: uphill,
          downhillPercentage: downhill,
          directionalImbalance: imbalance,
          imbalanceDetected: imbalance,
          congestionLevel: congestion,
          densityVehKm: density,
          densityPcuKm: Number((pcu / Math.max(4, speed)).toFixed(1)),
          flowBreakdown: buildFlowBreakdown(flow, speed),
        };
      });
      addToast('Traffic Telemetry Updated', 'Corridor flow metrics synchronized.', 'info');
    },
    [addToast]
  );

  const updateSettings = useCallback((newSettings: Partial<SystemSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({ ...prev, themeMode: 'light' }));
  }, []);

  const toggleAnimationPause = useCallback(() => {
    setSettings((prev) => ({ ...prev, animationPaused: !prev.animationPaused }));
  }, []);

  const resetSimulation = useCallback(() => {
    triggerScenario('NORMAL');
  }, [triggerScenario]);

  const refreshTelemetry = useCallback(() => {
    setBends((prev) =>
      prev.map((b) => ({
        ...b,
        lastUpdated: 'Just now',
        sensors: {
          ...b.sensors,
          lastReadingTimestamp: Date.now(),
        },
      }))
    );
    addToast('Telemetry Synchronized', 'Fresh readings sampled across all 8 bend units.', 'info');
  }, [addToast]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (emergencyModeActive && rescueHoldRemainingSec > 0) {
        setRescueHoldRemainingSec((prev) => Math.max(0, prev - 1));
      }

      if (!settings.animationPaused && activeSignalPlan !== 'emergency') {
        const amberDur = activeSignalPlan === 'fixed' ? 5 : 4;
        setEntryASignal((prev) => {
          if (prev.remainingSeconds <= 1) {
            const nextState = prev.state === 'green' ? 'amber' : prev.state === 'amber' ? 'red' : 'green';
            const redDur = activeSignalPlan === 'fixed' ? 50 : Math.max(20, prev.cycleSeconds - prev.currentGreenSeconds - amberDur);
            const nextDuration = nextState === 'amber' ? amberDur : nextState === 'green' ? prev.currentGreenSeconds : redDur;
            return { ...prev, state: nextState, remainingSeconds: nextDuration };
          }
          return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
        });

        setEntryBSignal((prev) => {
          if (prev.remainingSeconds <= 1) {
            const nextState = prev.state === 'green' ? 'amber' : prev.state === 'amber' ? 'red' : 'green';
            const redDur = activeSignalPlan === 'fixed' ? 50 : Math.max(20, prev.cycleSeconds - prev.currentGreenSeconds - amberDur);
            const nextDuration = nextState === 'amber' ? amberDur : nextState === 'green' ? prev.currentGreenSeconds : redDur;
            return { ...prev, state: nextState, remainingSeconds: nextDuration };
          }
          return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [emergencyModeActive, rescueHoldRemainingSec, activeSignalPlan, settings.animationPaused]);

  const activeIncident = incidents.find((i) => i.status !== 'Released') || null;

  // Subscribe to RTDB /events, /acks, /control and Firestore settings/sensorMap
  const seenBlockageIdsRef = useRef<Set<string> | null>(null);
  const sensorMapRef = useRef<SensorLocationMap>(sensorMap);
  sensorMapRef.current = sensorMap;

  useEffect(() => {
    const unsubMap = subscribeSensorMap((map) => {
      setSensorMap(map);
    });
    return () => unsubMap();
  }, []);

  useEffect(() => {
    seenBlockageIdsRef.current = null;
    const isDemo = dataMode === 'demo';
    const unsubEvents = subscribeEvents(
      (list) => {
        setSignalEvents(list);
        if (seenBlockageIdsRef.current === null) {
          seenBlockageIdsRef.current = new Set(list.map((e) => e.id));
          return;
        }
        list.forEach((ev) => {
          if (!seenBlockageIdsRef.current!.has(ev.id)) {
            seenBlockageIdsRef.current!.add(ev.id);
            if (ev.type === 'vehicle_blockage') {
              const loc = getSensorLocation(ev.sensor, sensorMapRef.current);
              addToast(
                'Vehicle blockage detected (possible)',
                `${loc} (sensor ${ev.sensor})${ev.detail ? ` — ${ev.detail}` : ''}`,
                'error'
              );
              setAlerts((prev) => [
                {
                  id: ev.id,
                  bendId: `S${ev.sensor}`,
                  bendName: loc,
                  type: 'possible_blockage',
                  severity: 'critical',
                  confidence: 92,
                  status: 'active',
                  title: `Vehicle blockage detected (possible): sensor ${ev.sensor} (${loc})`,
                  message: ev.detail || `IR sensor ${ev.sensor} detecting continuously for >= 5 s.`,
                  detectedAt: 'Just now',
                  timestamp: ev.ts || Date.now(),
                  sensorFusion: ['IR Beam', `Sensor ${ev.sensor}`],
                  metrics: {},
                  recommendedAction: 'Review blockage and consider Emergency plan if verified.',
                },
                ...prev.slice(0, 29),
              ]);
            }
          }
        });
      },
      undefined,
      { demo: isDemo }
    );

    const unsubAcks = subscribeAcks(
      (acks) => setSignalAcks(acks),
      undefined,
      { demo: isDemo }
    );

    const unsubControl = subscribeControl(
      (ctrl) => setControlState(ctrl),
      undefined,
      { demo: isDemo }
    );

    return () => {
      unsubEvents();
      unsubAcks();
      unsubControl();
    };
  }, [dataMode, addToast]);

  // Warn when ESP32 transitions online -> offline in Live mode
  const prevOnlineRef = useRef<boolean | null>(null);
  useEffect(() => {
    if (dataMode === 'demo') {
      prevOnlineRef.current = null;
      return;
    }
    if (rtdbLoading) return;
    if (prevOnlineRef.current === true && !esp32Online) {
      addToast(
        'ESP32 Signal Controller Offline',
        'No status heartbeat received within 15 s (server-time verified).',
        'warning'
      );
      setAlerts((prev) => [
        {
          id: `ESP32-OFFLINE-${Date.now()}`,
          bendId: 'ESP32',
          bendName: 'ESP32 signal controller',
          type: 'sensor_offline',
          severity: 'high',
          confidence: 100,
          status: 'active',
          title: 'ESP32 signal controller went offline',
          message: 'No RTDB /status update received for > 15 seconds.',
          detectedAt: 'Just now',
          timestamp: Date.now(),
          sensorFusion: ['Firebase RTDB Heartbeat'],
          metrics: {},
          recommendedAction: 'Check ESP32 Wi-Fi / Firebase credentials or switch to Demo Mode.',
        },
        ...prev.slice(0, 29),
      ]);
    }
    prevOnlineRef.current = esp32Online;
  }, [dataMode, esp32Online, rtdbLoading, addToast]);

  const updateSensorMap = useCallback(async (nextMap: SensorLocationMap) => {
    await saveSensorMap(nextMap);
    setSensorMap(nextMap);
  }, []);

  const toggleAutoEmergency = useCallback(
    async (enabled: boolean) => {
      await rtdbSetAutoEmergency(enabled, user?.email || user?.displayName || 'admin', {
        demo: dataMode === 'demo',
      });
    },
    [dataMode, user]
  );

  const acknowledgeSignalEvent = useCallback(
    async (eventId: string) => {
      await rtdbAcknowledgeEvent(
        eventId,
        user?.email || user?.displayName || 'operator',
        { demo: dataMode === 'demo' }
      );
    },
    [dataMode, user]
  );

  const applyHardwarePlan = useCallback(
    async (plan: SignalPlan, options?: ApplyPlanOptions): Promise<number> => {
      // Synchronize frontend signal states immediately
      if (plan === 'emergency') {
        await applySignalPlan('emergency', { reason: 'Emergency All-RED Corridor Lock', logCommand: false });
      } else if (plan === 'adaptive') {
        await applySignalPlan('adaptive', { reason: 'Adaptive Queue Optimization', logCommand: false });
      } else if (plan === 'fixed') {
        const g = options?.fixed?.green || 45;
        const a = options?.fixed?.amber || 5;
        const ar = options?.fixed?.allRed || 8;
        await applySignalPlan('fixed', {
          greenTimeS: g,
          amberTimeS: a,
          redTimeS: g + a + ar,
          reason: 'Fixed Plan Cycle Applied',
          logCommand: false,
        });
      } else if (plan === 'custom' && options?.custom) {
        const c = options.custom;
        if (c.target === 'A' || c.target === 'both') {
          setEntryASignal((prev) => ({
            ...prev,
            state: (c.green ?? 30) > 0 ? 'green' : 'red',
            currentGreenSeconds: c.green ?? 30,
            remainingSeconds: c.green ?? 30,
            mode: 'manual',
          }));
        }
        if (c.target === 'B' || c.target === 'both') {
          setEntryBSignal((prev) => ({
            ...prev,
            state: c.target === 'both' ? 'red' : (c.green ?? 30) > 0 ? 'green' : 'red',
            currentGreenSeconds: c.green ?? 30,
            remainingSeconds: c.green ?? 30,
            mode: 'manual',
          }));
        }
        setActiveSignalPlan('fixed');
      }

      return rtdbApplyPlan(plan, {
        ...options,
        issuedBy: options?.issuedBy || user?.email || user?.displayName || 'operator',
        demo: dataMode === 'demo',
      });
    },
    [dataMode, user, applySignalPlan]
  );

  return (
    <SimulationContext.Provider
      value={{
        dataMode,
        isLiveMode: dataMode === 'live',
        setDataMode,
        signalStatus,
        esp32Online,
        serverOffsetMs,
        rtdbLoading,
        rtdbError,
        retryRtdb,
        signalEvents,
        signalAcks,
        controlState,
        sensorMap,
        updateSensorMap,
        toggleAutoEmergency,
        acknowledgeSignalEvent,
        applyHardwarePlan,
        bends,
        trafficStats,
        hourlyTraffic,
        alerts,
        incidents,
        activeIncident,
        operatingMode,
        modeExplanation,
        modeTimeline,
        entryASignal,
        entryBSignal,
        entrySignal: entryASignal,
        exitSignal: entryBSignal,
        activeSignalPlan,
        signalRecommendation,
        emergencyModeActive,
        rescueHoldRemainingSec,
        confirmationPending,
        rescueHoldSafetyConfirmed,
        emergencyDetails: emergencyModeActive
          ? { bendId: 'B4', bendName: 'Bend 4 - Blind Hairpin 1', confidence: 96 }
          : undefined,
        systemHealth,
        weather,
        settings,
        activeScenario,
        selectedBend,
        toasts,
        presentationMode,
        setPresentationMode,
        surgeStats,
        dataQuality,
        isAiDrawerOpen,
        setIsAiDrawerOpen,
        toggleAiDrawer,
        isNotificationOpen,
        setIsNotificationOpen,
        toggleNotificationCenter,
        triggerScenario,
        executeSignalCommand,
        resetSimulation,
        setSelectedBend,
        setActiveSignalPlan,
        applySignalPlan,
        setSignalState,
        setOperatingModeOverride,
        applySignalRecommendation,
        activateEmergencyStop,
        startRescueHoldConfirmation,
        confirmSafetyAndRelease,
        resumeNormalTraffic,
        resolveIncident,
        updateIncidentStatus,
        manualToggleSignal,
        updateWeather,
        updateTrafficStats,
        updateSettings,
        toggleTheme,
        toggleAnimationPause,
        dismissToast,
        addToast,
        refreshTelemetry,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error('useSimulation must be used within a SimulationProvider');
  }
  return context;
};
