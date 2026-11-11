export interface PerClassMetric {
  className: string;
  precision: number;
  recall: number;
  f1Score: number;
  support: number;
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number; // 0.0 to 1.0
  description: string;
}

export interface ConfusionMatrixCell {
  actual: string;
  predicted: string;
  count: number;
  percentage: number;
}

export const RF_MODEL_METRICS = {
  modelName: 'Random Forest Classifier (200 Trees)',
  datasetScope: 'Synthetic, augmented dataset (6,000 one-minute windows, 3% label noise)',
  overallAccuracy: 0.961,
  macroF1: 0.960,
  weightedF1: 0.961,
  totalWindows: 6000,
};

export const PER_CLASS_METRICS: PerClassMetric[] = [
  { className: 'Normal', precision: 0.95, recall: 0.96, f1Score: 0.96, support: 4000 },
  { className: 'Stoppage', precision: 0.98, recall: 0.96, f1Score: 0.97, support: 800 },
  { className: 'Impact', precision: 0.96, recall: 0.96, f1Score: 0.96, support: 600 },
  { className: 'Ground vibration', precision: 0.95, recall: 0.96, f1Score: 0.96, support: 600 },
];

export const CONFUSION_MATRIX: ConfusionMatrixCell[] = [
  // Actual: Normal
  { actual: 'Normal', predicted: 'Normal', count: 3840, percentage: 96.0 },
  { actual: 'Normal', predicted: 'Stoppage', count: 80, percentage: 2.0 },
  { actual: 'Normal', predicted: 'Impact', count: 40, percentage: 1.0 },
  { actual: 'Normal', predicted: 'Ground vibration', count: 40, percentage: 1.0 },

  // Actual: Stoppage
  { actual: 'Stoppage', predicted: 'Normal', count: 15, percentage: 1.9 },
  { actual: 'Stoppage', predicted: 'Stoppage', count: 768, percentage: 96.0 },
  { actual: 'Stoppage', predicted: 'Impact', count: 10, percentage: 1.25 },
  { actual: 'Stoppage', predicted: 'Ground vibration', count: 7, percentage: 0.85 },

  // Actual: Impact
  { actual: 'Impact', predicted: 'Normal', count: 12, percentage: 2.0 },
  { actual: 'Impact', predicted: 'Stoppage', count: 8, percentage: 1.33 },
  { actual: 'Impact', predicted: 'Impact', count: 576, percentage: 96.0 },
  { actual: 'Impact', predicted: 'Ground vibration', count: 4, percentage: 0.67 },

  // Actual: Ground vibration
  { actual: 'Ground vibration', predicted: 'Normal', count: 18, percentage: 3.0 },
  { actual: 'Ground vibration', predicted: 'Stoppage', count: 6, percentage: 1.0 },
  { actual: 'Ground vibration', predicted: 'Impact', count: 6, percentage: 1.0 },
  { actual: 'Ground vibration', predicted: 'Ground vibration', count: 570, percentage: 95.0 },
];

export const FEATURE_IMPORTANCES: FeatureImportanceItem[] = [
  { feature: 'Vibration RMS', importance: 0.27, description: 'Geophone root-mean-square amplitude' },
  { feature: 'IR blocked time', importance: 0.25, description: 'Continuous optical beam interruption duration' },
  { feature: 'Gyro peak', importance: 0.20, description: 'MPU6050 maximum angular velocity (deg/s)' },
  { feature: 'Accel peak', importance: 0.19, description: 'MPU6050 peak instantaneous acceleration (g)' },
  { feature: 'IR count/min', importance: 0.10, description: 'Frequency of vehicle pulses per minute' },
];

export const ISOLATION_FOREST_METRICS = {
  abnormalWindowsFlaggedPct: 97,
  falseAlarmRatePct: 2,
  description: 'Unsupervised anomaly detector for sensor drift, physical tampering, or unclassified road disturbances.',
};

export const FLOW_FORECAST_METRICS = {
  gradientBoostingMae: 7.7,
  persistenceBaselineMae: 10.1,
  maeImprovementPercent: -23.8,
  forecastHorizonMin: 10,
};

// 24 sample 10-minute intervals comparing Actual vs GBDT vs Baseline
export const FLOW_PREDICTION_COMPARISON = [
  { time: '06:00', actual: 20, predictedGbdt: 21, baselinePersistence: 18 },
  { time: '07:00', actual: 35, predictedGbdt: 34, baselinePersistence: 30 },
  { time: '08:00', actual: 56, predictedGbdt: 53, baselinePersistence: 48 },
  { time: '09:00', actual: 70, predictedGbdt: 68, baselinePersistence: 62 },
  { time: '10:00', actual: 63, predictedGbdt: 64, baselinePersistence: 70 },
  { time: '11:00', actual: 55, predictedGbdt: 56, baselinePersistence: 63 },
  { time: '12:00', actual: 50, predictedGbdt: 51, baselinePersistence: 55 },
  { time: '13:00', actual: 52, predictedGbdt: 50, baselinePersistence: 50 },
  { time: '14:00', actual: 58, predictedGbdt: 59, baselinePersistence: 52 },
  { time: '15:00', actual: 70, predictedGbdt: 67, baselinePersistence: 58 },
  { time: '16:00', actual: 80, predictedGbdt: 78, baselinePersistence: 70 },
  { time: '17:00', actual: 72, predictedGbdt: 73, baselinePersistence: 80 },
  { time: '18:00', actual: 50, predictedGbdt: 52, baselinePersistence: 72 },
  { time: '19:00', actual: 30, predictedGbdt: 32, baselinePersistence: 50 },
];

