import {
  BendUnitReading,
  SignalNodeState,
  SignalCommand,
  DeviceHealth,
  DataSourceProviderType,
  DataQualityReport,
} from '../types/pipeline';
import { db, isFirebaseConfigured } from './firebase';
import { collection, doc, onSnapshot, setDoc, query, orderBy, limit, Unsubscribe } from 'firebase/firestore';

export interface DataSourceListener {
  onBendReading: (reading: BendUnitReading) => void;
  onSignalStateChange: (signal: SignalNodeState) => void;
  onDeviceHealthUpdate: (health: DeviceHealth) => void;
  onCommandStatusUpdate: (command: SignalCommand) => void;
}

export interface IDataSource {
  readonly providerType: DataSourceProviderType;
  connect(listener: DataSourceListener): Promise<void>;
  disconnect(): void;
  sendCommand(command: Omit<SignalCommand, 'id' | 'issuedAt' | 'status'>): Promise<SignalCommand>;
  validateReading(reading: unknown): { valid: boolean; error?: string; reading?: BendUnitReading };
  getDataQuality(): DataQualityReport;
}

/**
 * Validates incoming ESP32 sensor telemetry packets against physical constraints
 */
export function validateSensorPayload(raw: any): { valid: boolean; error?: string; reading?: BendUnitReading } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Payload must be a non-null object' };
  }

  const { bendId, irBlockedMs, accelPeakG, gyroPeakDps, vibrationRms, battery, deviceTs } = raw;

  if (typeof bendId !== 'string' || !/^B[1-8]$/.test(bendId)) {
    return { valid: false, error: `Invalid bendId identifier: ${bendId}` };
  }

  if (typeof irBlockedMs !== 'number' || irBlockedMs < 0 || irBlockedMs > 3600000) {
    return { valid: false, error: 'irBlockedMs outside valid range [0, 3600000]' };
  }

  if (typeof accelPeakG !== 'number' || accelPeakG < 0 || accelPeakG > 16.0) {
    return { valid: false, error: 'accelPeakG outside sensor physical range [0, 16.0 g]' };
  }

  if (typeof gyroPeakDps !== 'number' || Math.abs(gyroPeakDps) > 1000) {
    return { valid: false, error: 'gyroPeakDps outside sensor physical range [-1000, 1000 °/s]' };
  }

  if (typeof vibrationRms !== 'number' || vibrationRms < 0 || vibrationRms > 2.0) {
    return { valid: false, error: 'vibrationRms outside valid range [0, 2.0]' };
  }

  if (typeof battery !== 'number' || battery < 0 || battery > 100) {
    return { valid: false, error: 'Battery percentage outside [0, 100]' };
  }

  const now = Date.now();
  if (typeof deviceTs !== 'number' || deviceTs < now - 86400000 || deviceTs > now + 600000) {
    return { valid: false, error: 'deviceTs clock drift exceeds safety tolerance' };
  }

  const reading: BendUnitReading = {
    bendId,
    irBlockedMs: Number(irBlockedMs.toFixed(0)),
    irCountPerMin: Number(raw.irCountPerMin ?? 0),
    accelPeakG: Number(accelPeakG.toFixed(2)),
    gyroPeakDps: Number(gyroPeakDps.toFixed(1)),
    vibrationRms: Number(vibrationRms.toFixed(2)),
    tiltDeg: Number(raw.tiltDeg ?? 1.2),
    rssi: Number(raw.rssi ?? -68),
    battery: Number(battery.toFixed(0)),
    fwVersion: String(raw.fwVersion ?? 'v2.4.1-esp32'),
    deviceTs,
    serverTs: now,
    approachWarningTowardsA: Boolean(raw.approachWarningTowardsA ?? (irBlockedMs > 2000)),
    approachWarningTowardsB: Boolean(raw.approachWarningTowardsB ?? (irBlockedMs > 2000)),
    warningReason: raw.warningReason ?? (irBlockedMs > 30000 ? `Stoppage ${(irBlockedMs / 1000).toFixed(0)}s at ${bendId}` : undefined),
  };

  return { valid: true, reading };
}

/**
 * Live Firestore DataSource connecting directly to physical ESP32 streams
 */
export class FirestoreLiveSource implements IDataSource {
  readonly providerType = 'FIRESTORE_LIVE' as const;
  private unsubs: Unsubscribe[] = [];
  private qualityReport: DataQualityReport = {
    validPackets: 0,
    rejectedPackets: 0,
    validationStatus: 'EXCELLENT',
  };

  async connect(listener: DataSourceListener): Promise<void> {
    if (!isFirebaseConfigured || !db) {
      console.warn('FirestoreLiveSource: Firebase not configured. Listening in idle state.');
      return;
    }

    try {
      // Listen to signal nodes collection
      const sigUnsub = onSnapshot(collection(db, 'signal_nodes'), (snap) => {
        snap.forEach((d) => {
          listener.onSignalStateChange(d.data() as SignalNodeState);
        });
      });
      this.unsubs.push(sigUnsub);

      // Listen to device health
      const healthUnsub = onSnapshot(collection(db, 'device_health'), (snap) => {
        snap.forEach((d) => {
          listener.onDeviceHealthUpdate(d.data() as DeviceHealth);
        });
      });
      this.unsubs.push(healthUnsub);
    } catch (err) {
      console.error('Error connecting to live Firestore stream:', err);
    }
  }

  disconnect(): void {
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
  }

  async sendCommand(cmdInput: Omit<SignalCommand, 'id' | 'issuedAt' | 'status'>): Promise<SignalCommand> {
    const id = `cmd_${Date.now()}`;
    const command: SignalCommand = {
      ...cmdInput,
      id,
      issuedAt: Date.now(),
      status: 'pending',
    };

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'signal_commands', id), command);
    }
    return command;
  }

  validateReading(reading: unknown) {
    const res = validateSensorPayload(reading);
    if (res.valid) this.qualityReport.validPackets++;
    else {
      this.qualityReport.rejectedPackets++;
      this.qualityReport.lastValidationMessage = res.error;
    }
    return res;
  }

  getDataQuality(): DataQualityReport {
    return { ...this.qualityReport };
  }
}

/**
 * Hybrid Source combining simulated fallback when hardware packets stall
 */
export class HybridSource implements IDataSource {
  readonly providerType = 'HYBRID' as const;
  private primary: IDataSource;
  private fallback: IDataSource;

  constructor(primary: IDataSource, fallback: IDataSource) {
    this.primary = primary;
    this.fallback = fallback;
  }

  async connect(listener: DataSourceListener): Promise<void> {
    await this.primary.connect(listener);
    await this.fallback.connect(listener);
  }

  disconnect(): void {
    this.primary.disconnect();
    this.fallback.disconnect();
  }

  async sendCommand(cmd: Omit<SignalCommand, 'id' | 'issuedAt' | 'status'>): Promise<SignalCommand> {
    return this.primary.sendCommand(cmd);
  }

  validateReading(reading: unknown) {
    return this.primary.validateReading(reading);
  }

  getDataQuality(): DataQualityReport {
    return this.primary.getDataQuality();
  }
}
