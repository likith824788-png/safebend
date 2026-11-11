export type SimulationScenarioId =
  | 'PEAK_HOUR_INCIDENT'
  | 'BALANCED_DEMAND'
  | 'IMBALANCED_DEMAND'
  | 'PEAK_DEMAND';

export interface SimulationConfig {
  scenarioId: SimulationScenarioId;
  targetBendId: string;         // 'B2'..'B7' or 'RANDOM'
  incidentDurationMin: number;  // 10 to 40 min
  detectionLatencySec: number;  // default 25s
  confirmTimeSec: number;       // default 60s
  directionalSplitUphillPct: number; // default 60%
  totalHourlyDemandVeh: number;      // default 480 veh/h
}

export interface SimulationQueuePoint {
  timeSec: number;
  timeLabel: string;
  existingQueueMeters: number;
  safeBendQueueMeters: number;
  inSightLimitedZone: boolean;
  entrySignalRed: boolean;
  blockageCleared: boolean;
}

export interface SimulationResultMetrics {
  runsCompleted: number;
  // Metric 1: Max Queue Length
  existingMaxQueueM: number;
  safeBendMaxQueueM: number;
  queueReductionPercent: number; // e.g. -85.8%

  // Metric 2: Hidden Obstacle Approach Events
  existingHiddenEvents: number;
  safeBendHiddenEvents: number;
  hiddenEventsReductionPercent: number; // e.g. -75.2%

  // Metric 3: Blocked Direction Delay
  existingBlockedDelaySec: number;
  safeBendBlockedDelaySec: number;
  blockedDelayChangePercent: number; // e.g. +25.3% (trade-off)

  // Metric 4: Opposite Direction Delay
  existingOppositeDelaySec: number;
  safeBendOppositeDelaySec: number;
  oppositeDelayAddedSec: number;     // e.g. +40 s

  // Rescue hold duration
  rescueHoldPercentOfBlockage: number; // ~31%

  // Time series for Chart
  queueOverTime: SimulationQueuePoint[];
}

