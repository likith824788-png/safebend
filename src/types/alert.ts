export type AlertType =
  | 'possible_blockage'
  | 'impact_detected'
  | 'confirmed_incident'
  | 'surge_imbalance'
  | 'sensor_offline'
  | 'low_battery'
  | 'weather_advisory'
  | 'prediction_high_risk'
  | 'signal_command_failed'
  // Legacy aliases
  | 'possible_accident'
  | 'vehicle_stoppage'
  | 'traffic_congestion'
  | 'abnormal_vibration'
  | 'potential_hazard';

export type AlertSeverity = 'Info' | 'Warning' | 'Critical' | 'low' | 'medium' | 'high' | 'critical';

export type AlertStatus = 'active' | 'acknowledged' | 'resolved';

export interface Alert {
  id: string;
  bendId: string;
  bendName: string;
  type: AlertType;
  title: string;
  message?: string;
  timeAgo?: string;
  severity: AlertSeverity;
  confidence: number;
  detectedAt: string;
  timestamp: number;
  status: AlertStatus;
  acknowledgedBy?: string;
  acknowledgedAt?: number;
  emailSent?: boolean;
  resendId?: string;
  sensorFusion: string[];
  metrics: {
    acceleration?: string;
    gyroTilt?: string;
    vibration?: string;
    stoppedDuration?: string;
    surgeCount?: string;
    weatherDetails?: string;
  };
  recommendedAction: string;
  isEmergencyActive?: boolean;
  notes?: string;
}

export type IncidentClass = 'Normal' | 'Occupied' | 'Stoppage' | 'Impact' | 'Ground vibration';

export type IncidentStatus =
  | 'Detected'
  | 'Warning'
  | 'Confirmed'
  | 'Rescue hold'
  | 'Cleared'
  | 'Released';

export type IncidentSeverity = 'Low' | 'Medium' | 'High' | 'Critical';

export interface IncidentEvidence {
  irBlockedTimeSec: number;
  accelPeakG: number;
  gyroPeakDegSec: number;
  vibrationRms: number;
  irCountPerMin: number;
}

export interface Incident {
  id: string;
  bendId: string;
  bendName: string;
  chainageM: number;
  classType: IncidentClass;
  severity: IncidentSeverity;
  status: IncidentStatus;
  detectedAtTimestamp: number;
  detectedAtFormatted: string;
  responseLatencySec: number;
  detectionPhaseMs: number;
  decisionPhaseMs: number;
  esp32TransmissionMs: number;
  evidence: IncidentEvidence;
  queueBehindIncidentMeters: number;
  tailHiddenInSightZone: boolean;
  notes: string;
  cameraSnapshotUrl?: string;
  emailSent?: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: number;
}

export interface EmailLogEntry {
  id: string;
  alertId?: string;
  recipient: string;
  to?: string;
  sender?: string;
  from?: string;
  direction?: 'sent' | 'received';
  subject: string;
  status: 'sent' | 'queued' | 'failed' | 'rate_limited' | 'delivered' | 'received';
  resendId?: string;
  timestamp: number;
  timeFormatted: string;
  error?: string;
  aiSummary?: string;
  bodySnippet?: string;
  body?: string;
  actionRequired?: string;
  retryCount?: number;
  bendId?: string;
  severity: string;
}

export interface NotificationSettings {
  adminEmails: string[];
  severityThreshold: 'Info' | 'Warning' | 'Critical';
  rateLimitMin: number; // default 5 min deduplication
  escalationUnackMin: number; // default 10 min
  quietHoursEnabled: boolean;
  quietStart: string; // "22:00"
  quietEnd: string;   // "06:00"
}
