export type OperatingMode = 'NORMAL' | 'ADAPTIVE' | 'WARNING' | 'EMERGENCY';

export interface ModeTimelineEvent {
  id: string;
  timestamp: number;
  timeFormatted: string;
  mode: OperatingMode;
  reason: string;
  activeBendId?: string;
}

export interface WeatherData {
  temperatureC: number;
  condition: string;
  fogLevel: 'None' | 'Light' | 'Moderate' | 'Heavy';
  humidityPercent: number;
  windSpeedKmh: number;
  visibilityKm: number;
  rainfallMm: number;
  roadSurfaceCondition: 'Dry' | 'Damp' | 'Wet' | 'Slippery';
}

export interface SystemHealth {
  sensorNetworkPercent: number;
  communicationStatus: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  firebaseStatus: 'CONNECTED' | 'DEMO MODE' | 'OFFLINE';
  mlServiceStatus: 'ONLINE' | 'STANDBY' | 'DEGRADED';
  entryEsp32Status: 'ONLINE' | 'STANDBY' | 'OFFLINE';
  exitEsp32Status: 'ONLINE' | 'STANDBY' | 'OFFLINE';
  solarPowerPercent: number;
  batteryPowerPercent: number;
  totalTelemetryPacketsToday: number;
  uptimeHours: number;
}

export interface SystemSettings {
  vehicleStoppageThresholdSec: number;  // Default 30s
  rescueHoldConfirmationSec: number;    // Default 60s
  detectionLatencySec: number;          // Default 25s (±5s)
  highTrafficThresholdVehMin: number;   // e.g. 5.0 veh/min
  criticalRiskThresholdPercent: number; // e.g. 80%
  soundAlertsEnabled: boolean;
  autoSignalRecommendation: boolean;
  simulationTickIntervalMs: number;
  themeMode: 'dark' | 'light';
  animationPaused: boolean;
  mapSatelliteStyle?: boolean;
}
