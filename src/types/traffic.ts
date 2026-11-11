export type LOSClass = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface VehicleMixShare {
  type: string;
  sharePercent: number;
  pcuFactor: number;
}

export interface HourlyTrafficRow {
  hourLabel: string; // e.g. "06:00 - 07:00"
  vehPerHour: number;
  pcuPerHour: number;
  speedKmh: number;
  densityVehKm: number;
  densityPcuKm: number;
  vcRatio: number;
  los: LOSClass;
}

export interface BendTrafficFlow {
  point: string; // 'ENTRY_A' | 'B1' ... 'B8' | 'ENTRY_B'
  chainageM: number;
  vehiclesPerHour: number;
  avgSpeedKmh: number;
  stoppedVehicles: number;
  queueLengthM: number;
  tailHiddenInSightZone: boolean;
  status: 'normal' | 'caution' | 'warning' | 'critical';
}

export interface TrafficStats {
  totalVehiclesPassedToday: number;
  currentFlowRateVehHour: number; // veh/h
  currentFlowRatePcuHour: number; // PCU/h
  flowRateTrendPercent: number;
  averageCorridorSpeedKmh: number;
  vcRatio: number;
  currentLos: LOSClass;
  densityVehKm: number;
  densityPcuKm: number;
  totalStoppedVehicles: number;
  queueLengthMeters: number;
  uphillPercentage: number;
  downhillPercentage: number;
  directionalImbalance: boolean;
  imbalanceMessage?: string;
  flowBreakdown: BendTrafficFlow[];

  // Compatibility fields
  currentFlowRate?: number;
  congestionLevel?: 'Low' | 'Moderate' | 'Heavy' | 'Severe';
  imbalanceDetected?: boolean;
  overallRiskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface TrafficHistoryPoint {
  time: string;
  entryFlow?: number;
  exitFlow?: number;
  internalCorridorCount?: number;
  uphillFlow?: number;
  downhillFlow?: number;
  entryAFlow?: number;
  entryBFlow?: number;
  corridorCount?: number;
  speedKmh?: number;
}
