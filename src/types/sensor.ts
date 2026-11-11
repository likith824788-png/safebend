export type SensorType = 'IR' | 'ACCELEROMETER' | 'GYROSCOPE' | 'VIBRATION';

export interface SensorMetadata {
  type: SensorType;
  title: string;
  purpose: string;
  samplingRate: string;
  typicalRange: string;
  iconName: string;
}

export interface SensorReadingRecord {
  readingId: string;
  bendId: string;
  bendName: string;
  timestamp: string;
  irDetected: boolean;
  acceleration: number;
  gyroTilt: number;
  vibration: number;
  stoppedDurationSec: number;
  status: 'normal' | 'caution' | 'critical';
}

export interface SensorWaveformData {
  timestamp: string;
  acceleration: number;
  gyroTilt: number;
  vibration: number;
  vehiclePresence: number; // 0 or 1 for visualization
  thresholdAccel: number;
  thresholdVibe: number;
}
