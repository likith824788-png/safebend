import {
  VehicleMixShare,
  HourlyTrafficRow,
  TrafficStats,
  TrafficHistoryPoint,
  LOSClass,
  BendTrafficFlow,
} from '../types/traffic';
import { DemandSweepPoint } from '../types/signal';

export const VEHICLE_MIX: VehicleMixShare[] = [
  { type: 'Two-wheeler', sharePercent: 46, pcuFactor: 0.5 },
  { type: 'Car / Jeep', sharePercent: 28, pcuFactor: 1.0 },
  { type: 'Auto Rickshaw', sharePercent: 8, pcuFactor: 1.0 },
  { type: 'Bus / LCV', sharePercent: 9, pcuFactor: 3.0 },
  { type: 'Heavy Truck', sharePercent: 5, pcuFactor: 3.0 },
  { type: 'Other Vehicles', sharePercent: 4, pcuFactor: 1.0 },
];

// Weighted average PCU per vehicle = 1.05
export const AVERAGE_PCU_FACTOR = 1.05;

// Speed-flow calculation helper
export function calculateSpeedFromPcuFlow(pcuPerHour: number): number {
  const rawSpeed = 30 - 0.016 * pcuPerHour;
  return Math.max(14, Math.min(30, Number(rawSpeed.toFixed(1))));
}

export function calculateLos(vcRatio: number): LOSClass {
  if (vcRatio <= 0.2) return 'A';
  if (vcRatio <= 0.4) return 'B';
  if (vcRatio <= 0.6) return 'C';
  if (vcRatio <= 0.8) return 'D';
  if (vcRatio <= 1.0) return 'E';
  return 'F';
}

export type FlowStateLabel = 'Normal' | 'Medium' | 'High' | 'Congested';

export function calculateCorridorFlowState(
  operatingMode: string,
  flowRateVehHour: number,
  totalStoppedVehicles: number = 0,
  congestionLevel?: string
): { label: FlowStateLabel; color: string; badgeBg: string } {
  if (
    operatingMode === 'EMERGENCY' ||
    flowRateVehHour >= 520 ||
    totalStoppedVehicles > 0 ||
    congestionLevel === 'Heavy' ||
    congestionLevel === 'Severe'
  ) {
    return {
      label: 'Congested',
      color: 'text-rose-600',
      badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }
  if (flowRateVehHour >= 420 || operatingMode === 'WARNING' || congestionLevel === 'Moderate') {
    return {
      label: 'High',
      color: 'text-amber-600',
      badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
    };
  }
  if (flowRateVehHour >= 320 || operatingMode === 'ADAPTIVE') {
    return {
      label: 'Medium',
      color: 'text-blue-600',
      badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    };
  }
  return {
    label: 'Normal',
    color: 'text-emerald-600',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };
}

const RAW_HOURLY_VEH = [120, 210, 340, 420, 380, 330, 300, 310, 350, 420, 480, 430, 300, 180];
const HOUR_LABELS = [
  '06:00 - 07:00',
  '07:00 - 08:00',
  '08:00 - 09:00',
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '12:00 - 13:00',
  '13:00 - 14:00',
  '14:00 - 15:00',
  '15:00 - 16:00',
  '16:00 - 17:00 (Peak)',
  '17:00 - 18:00',
  '18:00 - 19:00',
  '19:00 - 20:00',
];

export const HOURLY_TRAFFIC_DATA: HourlyTrafficRow[] = RAW_HOURLY_VEH.map((vehH, idx) => {
  const pcuH = Math.round(vehH * AVERAGE_PCU_FACTOR);
  const speed = calculateSpeedFromPcuFlow(pcuH);
  const densityVeh = Number((vehH / speed).toFixed(1));
  const densityPcu = Number((pcuH / speed).toFixed(1));
  const vc = Number((pcuH / 1000).toFixed(2));
  const los = calculateLos(vc);

  return {
    hourLabel: HOUR_LABELS[idx],
    vehPerHour: vehH,
    pcuPerHour: pcuH,
    speedKmh: speed,
    densityVehKm: densityVeh,
    densityPcuKm: densityPcu,
    vcRatio: vc,
    los,
  };
});

// Demand sweep 1 to 7 veh/min per direction
export const DEMAND_SWEEP_DATA: DemandSweepPoint[] = [
  { demandVehMin: 1, fixedDelaySec: 18.0, adaptiveDelaySec: 9.9, improvementPercent: -45.0 },
  { demandVehMin: 2, fixedDelaySec: 19.3, adaptiveDelaySec: 10.4, improvementPercent: -46.1 },
  { demandVehMin: 3, fixedDelaySec: 19.8, adaptiveDelaySec: 11.1, improvementPercent: -43.9 },
  { demandVehMin: 4, fixedDelaySec: 21.0, adaptiveDelaySec: 12.3, improvementPercent: -41.4 },
  { demandVehMin: 5, fixedDelaySec: 22.4, adaptiveDelaySec: 13.7, improvementPercent: -38.8 },
  { demandVehMin: 6, fixedDelaySec: 23.8, adaptiveDelaySec: 15.8, improvementPercent: -33.6 },
  { demandVehMin: 7, fixedDelaySec: 27.0, adaptiveDelaySec: 19.8, improvementPercent: -26.7 },
];

export const HOURLY_TRAFFIC_HISTORY: TrafficHistoryPoint[] = [
  { time: '06:00', entryFlow: 120, exitFlow: 110, internalCorridorCount: 20, uphillFlow: 70, downhillFlow: 50 },
  { time: '08:00', entryFlow: 340, exitFlow: 310, internalCorridorCount: 45, uphillFlow: 190, downhillFlow: 150 },
  { time: '10:00', entryFlow: 380, exitFlow: 360, internalCorridorCount: 52, uphillFlow: 210, downhillFlow: 170 },
  { time: '12:00', entryFlow: 300, exitFlow: 290, internalCorridorCount: 40, uphillFlow: 160, downhillFlow: 140 },
  { time: '14:00', entryFlow: 350, exitFlow: 330, internalCorridorCount: 48, uphillFlow: 190, downhillFlow: 160 },
  { time: '16:00', entryFlow: 480, exitFlow: 450, internalCorridorCount: 65, uphillFlow: 290, downhillFlow: 190 },
  { time: '18:00', entryFlow: 300, exitFlow: 290, internalCorridorCount: 42, uphillFlow: 170, downhillFlow: 130 },
  { time: '20:00', entryFlow: 180, exitFlow: 170, internalCorridorCount: 25, uphillFlow: 100, downhillFlow: 80 },
];

export function buildFlowBreakdown(
  baseFlowVehHour: number,
  baseSpeedKmh: number,
  issueBend?: { id: string; stopped: number; queueM: number; status: 'caution' | 'warning' | 'critical' }
): BendTrafficFlow[] {
  const points: { point: string; chainageM: number; flowOffset: number; speedOffset: number }[] = [
    { point: 'ENTRY_A', chainageM: 0, flowOffset: 0, speedOffset: 1.7 },
    { point: 'B1', chainageM: 340, flowOffset: -3, speedOffset: 0.6 },
    { point: 'B2', chainageM: 680, flowOffset: -5, speedOffset: 0.2 },
    { point: 'B3', chainageM: 1020, flowOffset: -8, speedOffset: -0.6 },
    { point: 'B4', chainageM: 1360, flowOffset: -10, speedOffset: -2.0 },
    { point: 'B5', chainageM: 1700, flowOffset: -12, speedOffset: -1.4 },
    { point: 'B6', chainageM: 2040, flowOffset: -14, speedOffset: -2.2 },
    { point: 'B7', chainageM: 2380, flowOffset: -15, speedOffset: -1.1 },
    { point: 'B8', chainageM: 2720, flowOffset: -16, speedOffset: 0.5 },
    { point: 'ENTRY_B', chainageM: 3000, flowOffset: -18, speedOffset: 1.5 },
  ];

  return points.map((p) => {
    const isTarget = issueBend?.id === p.point;
    const avgSpeed = isTarget
      ? issueBend.status === 'critical'
        ? 0
        : Math.max(4, +(baseSpeedKmh * 0.45).toFixed(1))
      : Math.max(4, +(baseSpeedKmh + p.speedOffset).toFixed(1));
    return {
      point: p.point,
      chainageM: p.chainageM,
      vehiclesPerHour: Math.max(40, Math.round(baseFlowVehHour + p.flowOffset)),
      avgSpeedKmh: avgSpeed,
      stoppedVehicles: isTarget ? issueBend.stopped : 0,
      queueLengthM: isTarget ? issueBend.queueM : 0,
      tailHiddenInSightZone: isTarget && issueBend.queueM > 90,
      status: isTarget ? issueBend.status : 'normal',
    };
  });
}

export const INITIAL_TRAFFIC_STATS: TrafficStats = {
  totalVehiclesPassedToday: 3180,
  currentFlowRateVehHour: 210,
  currentFlowRatePcuHour: Math.round(210 * AVERAGE_PCU_FACTOR),
  flowRateTrendPercent: 1.8,
  averageCorridorSpeedKmh: 26.8,
  vcRatio: Number(((210 * AVERAGE_PCU_FACTOR) / 1000).toFixed(2)),
  currentLos: 'B',
  densityVehKm: Number((210 / 26.8).toFixed(1)),
  densityPcuKm: Number(((210 * AVERAGE_PCU_FACTOR) / 26.8).toFixed(1)),
  totalStoppedVehicles: 0,
  queueLengthMeters: 0,
  uphillPercentage: 54,
  downhillPercentage: 46,
  directionalImbalance: false,
  // Compatibility fields
  currentFlowRate: 210,
  congestionLevel: 'Low',
  imbalanceDetected: false,
  overallRiskLevel: 'LOW',
  flowBreakdown: buildFlowBreakdown(210, 26.8),
};
