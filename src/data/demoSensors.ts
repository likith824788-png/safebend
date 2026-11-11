import { SensorMetadata } from '../types/sensor';

export const BEND_SENSOR_METADATA: SensorMetadata[] = [
  {
    type: 'IR',
    title: 'IR Beam Interruption Sensor',
    purpose: 'Real-time vehicle presence detection, passage count, stopped vehicle duration, and speed estimation.',
    samplingRate: '100 Hz',
    typicalRange: 'Binary (0 / 1), Response < 10ms',
    iconName: 'Activity',
  },
  {
    type: 'ACCELEROMETER',
    title: '3-Axis MEMS Accelerometer',
    purpose: 'Detects sudden collision impacts, harsh braking, barrier strikes, and structural lateral shock.',
    samplingRate: '200 Hz',
    typicalRange: '±16g dynamic range (Nominal 1.0g)',
    iconName: 'Zap',
  },
  {
    type: 'GYROSCOPE',
    title: 'Angular Rate Gyroscope',
    purpose: 'Monitors vehicle tilt, rollover dynamics, guardrail displacement, and ground tilt angle at bends.',
    samplingRate: '100 Hz',
    typicalRange: '±250 dps (Degrees per second)',
    iconName: 'Compass',
  },
  {
    type: 'VIBRATION',
    title: 'Piezoelectric High-Bandwidth Vibration Sensor',
    purpose: 'Detects severe surface impact, vehicle skidding rumble, roadbed degradation, and rockfall micro-shocks.',
    samplingRate: '500 Hz',
    typicalRange: '0 - 100 Calibrated Seismic / Shock Index',
    iconName: 'Radio',
  },
];
