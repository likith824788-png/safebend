export interface AIModelCard {
  id: string;
  name: string; // 'XGBoost', 'LSTM', etc.
  task: string; // 'Traffic Congestion Prediction'
  architecture: string; // 'Gradient Boosted Decision Trees'
  accuracy: string; // '94.2%'
  inferenceLatencyMs: number;
  currentPrediction: string; // 'High congestion in 18 min'
  status: 'optimal' | 'warning' | 'alert';
  metricLabel: string;
  metricValue: string;
  details: string;
}

export interface PredictionPoint {
  time: string; // e.g. "00:10"
  actual: number | null; // actual veh/min (null for future)
  predicted: number; // predicted veh/min
  lowerConfidence: number;
  upperConfidence: number;
}

export interface BendRiskAssessment {
  bendId: string;
  bendName: string;
  riskCategory: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskScore: number;
  primaryRiskFactor: string;
  anomalyDetected: boolean;
}
