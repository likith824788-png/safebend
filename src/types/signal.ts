export type SignalColor = 'green' | 'amber' | 'red';
export type SignalPlanType = 'fixed' | 'adaptive' | 'emergency' | 'custom';
export type SignalMode = 'adaptive' | 'manual' | 'emergency';

export interface TrafficSignalNode {
  id: 'entryA' | 'entryB' | 'entry' | 'exit';
  name: string;           // 'Entry A - Foothills (0 m)' | 'Entry B - Summit (3,000 m)'
  nodeLabel: string;      // 'ESP32 Control Unit A' | 'ESP32 Control Unit B'
  state: SignalColor;
  currentGreenSeconds: number;
  remainingSeconds: number;
  totalCycleSeconds?: number;
  cycleSeconds: number;
  currentQueueVehicles: number;
  queueMeters: number;    // queue * 5.5 m
  flowRateVehMin: number;
  mode: SignalMode;
  direction?: 'UPHILL' | 'DOWNHILL';
}

// Alias for backward compatibility
export type TrafficSignal = TrafficSignalNode;

export interface DemandSweepPoint {
  demandVehMin: number; // 1 to 7
  fixedDelaySec: number;
  adaptiveDelaySec: number;
  improvementPercent: number;
}

export interface SignalRecommendation {
  active: boolean;
  targetPlan: SignalPlanType;
  recommendation: string; // Plain-language
  reason: string;         // Plain-language reason
  currentGreenA: number;
  recommendedGreenA: number;
  currentGreenB: number;
  recommendedGreenB: number;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  suggestedHoldSeconds?: number;
}
