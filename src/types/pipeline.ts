import { SignalColor, SignalPlanType } from './signal';

export interface BendUnitReading {
  bendId: string;               // 'B1'..'B8'
  irBlockedMs: number;          // Continuous optical beam occlusion in ms
  irCountPerMin: number;        // Pulse frequency (veh/min)
  accelPeakG: number;           // MPU6050 peak instantaneous acceleration (g)
  gyroPeakDps: number;          // MPU6050 peak angular velocity (deg/s)
  vibrationRms: number;         // Geophone root-mean-square amplitude (0.0 to 1.0)
  tiltDeg: number;              // Current roadbed/mount inclination
  rssi: number;                 // Mesh/LTE signal strength (-100 to -40 dBm)
  battery: number;              // LiFePO4 battery percentage (0 to 100%)
  fwVersion: string;            // e.g. "v2.4.1-esp32"
  deviceTs: number;             // Hardware RTC timestamp (epoch ms)
  serverTs: number;             // Server reception timestamp (epoch ms)
  // Dual-Approach Warning State
  approachWarningTowardsA: boolean; // Warning light/buzzer for uphill vehicles
  approachWarningTowardsB: boolean; // Warning light/buzzer for downhill vehicles
  warningReason?: string;           // e.g. "IR occupied at B4" | "Stoppage 48s at B5"
}

export interface SignalNodeState {
  id: 'entryA' | 'entryB';
  name: string;
  state: SignalColor;
  plan: SignalPlanType | 'fallback';
  queueCount: number;
  greenTimeS: number;
  remainingSeconds: number;
  cycleSeconds: number;
  updatedAt: number;
  lastCommandId?: string;
  fallbackActive: boolean;       // Local fail-safe engaged if heartbeat lost
  heartbeatAgeMs: number;
}

export type SignalCommandType =
  | 'SET_STATE'
  | 'SET_PLAN'
  | 'EMERGENCY_HOLD'
  | 'RELEASE'
  | 'TRIGGER_SURGE_BALANCE';

export type SignalCommandStatus = 'pending' | 'acked' | 'executed' | 'failed';

export interface SignalCommand {
  id: string;
  target: 'entryA' | 'entryB' | 'both';
  command: SignalCommandType;
  params?: {
    state?: SignalColor;
    plan?: SignalPlanType;
    greenTimeA?: number;
    greenTimeB?: number;
    holdDurationSec?: number;
    reason?: string;
  };
  issuedBy: string;             // User UID or 'AI_DECISION_ENGINE'
  issuedAt: number;
  status: SignalCommandStatus;
  ackedAt?: number;
  executedAt?: number;
  latencyMs?: number;
  error?: string;
}

export interface DeviceHealth {
  deviceId: string;             // 'B1'..'B8' | 'ESP32_ENTRY_A' | 'ESP32_ENTRY_B'
  deviceName: string;
  type: 'BEND_UNIT' | 'SIGNAL_CONTROLLER';
  online: boolean;
  lastSeen: number;             // Timestamp ms
  rssi: number;                 // dBm
  battery: number;              // percentage
  solarPowerMv?: number;        // Solar voltage
  uptimeHours: number;
  errorCount: number;
  packetRatePerMin: number;
  selfCheckPassed: boolean;
  calibrated: boolean;
  calibrationOffsets: {
    accelOffset: number;
    gyroOffset: number;
    vibeNoiseFloor: number;
  };
}

export interface SurgeWindowStats {
  window10mEndA: number;        // Vehicles entered past 10 min at Entry A
  window10mEndB: number;        // Vehicles entered past 10 min at Entry B
  window20mEndA: number;        // Vehicles entered past 20 min at Entry A
  window20mEndB: number;        // Vehicles entered past 20 min at Entry B
  thresholdVeh: number;         // Threshold (default 30-40 veh)
  timeWindowMin: number;        // Default 15 min
  surgeDecisionActive: boolean;
  surgeWhy?: string;
  meteredEnd?: 'entryA' | 'entryB';
}

export interface DataQualityReport {
  validPackets: number;
  rejectedPackets: number;
  validationStatus: 'EXCELLENT' | 'DEGRADED' | 'FAULT';
  lastValidationMessage?: string;
  packetDeliveryRatioPercent?: number;
  avgLatencyMs?: number;
}

export type DataSourceProviderType = 'SIMULATOR' | 'FIRESTORE_LIVE' | 'HYBRID';
