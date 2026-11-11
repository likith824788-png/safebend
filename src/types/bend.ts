export type BendStatus = 'normal' | 'caution' | 'warning' | 'critical' | 'congestion';

export interface BendSensorState {
  irDetected: boolean;
  irBlockedDurationSec: number;
  accelerationPeakG: number; // in g (MPU6050)
  gyroPeakDegSec: number;    // in deg/s (MPU6050)
  vibrationRms: number;      // RMS vibration index (0-1.0)
  vibrationStatus: 'normal' | 'medium' | 'high';
  stoppageDetected: boolean;
  stoppageDurationSec: number;
  lastReadingTimestamp: number;

  // Compatibility aliases
  acceleration: number;
  gyroTilt: number;
  vibration: number;
}

export interface Bend {
  id: string;               // e.g. "B1", "B2", ... "B8"
  name: string;             // e.g. "Bend 1 - Foothill Apex"
  bendNumber: number;       // 1 to 8
  chainageMeters: number;   // B1=340m, B2=680m, ... B8=2720m along 3.0km corridor
  latitude: number;
  longitude: number;
  elevationMeters: number;
  curvatureRadiusM: number;
  sightLimitedZoneM: number;// ±40m around apex (total 80m window)
  status: BendStatus;
  statusLabel: string;      // "Safe" | "Warning" | "Critical"
  vehicleCount: number;
  stoppedVehicles: number;
  averageSpeedKmh: number;  // 25 km/h around bends, 30 km/h free flow
  riskScore: number;        // 0 to 100
  eventClass: 'Normal' | 'Stoppage' | 'Impact' | 'Ground vibration';
  localDensityVehKm: number;
  localDensityPcuKm: number;
  sensors: BendSensorState;
  lastUpdated: string;
  sparklineHistory: number[]; // last 30 readings
  approachWarningTowardsA?: boolean; // Warning light/buzzer for uphill vehicles
  approachWarningTowardsB?: boolean; // Warning light/buzzer for downhill vehicles
  warningReason?: string;           // e.g. "IR occupied at B4" | "Stoppage 48s at B5"
  roadSection?: 'lower_pass' | 'mid_ascent' | 'high_ridge' | 'summit';
}

export interface CorridorModelInfo {
  name: string;
  location: string;
  totalLengthMeters: number; // 3000 m (3.0 km)
  numberOfBends: number;     // 8
  spacingMeters: number;     // ~340 m
  roadType: string;          // "Two-lane undivided road, no median"
  capacityPcuHour: number;   // 1000 PCU/h
  freeSpeedKmh: number;      // 30 km/h
  bendDesignSpeedKmh: number;// 25 km/h
  sightLimitedRadiusM: number; // ±40 m around apex
  existingSafetyAids: string;// "Convex mirrors and warning boards, no automated signals"
  hardwarePerBend: string;   // "IR sensor (stoppage), MPU6050 (impact/tilt), Vibration sensor"
  signalNodes: string;       // "Entry A (Foothills) & Entry B (Summit) ESP32 nodes"
}
