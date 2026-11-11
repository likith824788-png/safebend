import {
  BendUnitReading,
  SignalNodeState,
  SignalCommand,
  DeviceHealth,
  DataQualityReport,
  SurgeWindowStats,
} from '../types/pipeline';
import { IDataSource, DataSourceListener, validateSensorPayload } from './dataSource';
import { AVERAGE_PCU_FACTOR } from '../data/demoTraffic';

export type SimulatorScenario =
  | 'NORMAL_FLOW'
  | 'SURGE_END_A'
  | 'SURGE_END_B'
  | 'LONG_STOP_BEND'
  | 'IMPACT_BEND'
  | 'SENSOR_OFFLINE'
  | 'LOW_BATTERY'
  | 'RAIN_FOG_WEATHER';

export interface SimulatorConfig {
  activeScenario: SimulatorScenario;
  targetBendId: string; // 'B1'..'B8'
  surgeThresholdVeh: number; // default 30-40 veh
  surgeWindowMin: number; // default 15 min
  tickIntervalMs: number; // default 1500 ms
}

export class SimulatorSource implements IDataSource {
  readonly providerType = 'SIMULATOR' as const;

  private listener: DataSourceListener | null = null;
  private timerId: any = null;
  private config: SimulatorConfig = {
    activeScenario: 'NORMAL_FLOW',
    targetBendId: 'B4',
    surgeThresholdVeh: 30,
    surgeWindowMin: 15,
    tickIntervalMs: 1500,
  };

  private qualityReport: DataQualityReport = {
    validPackets: 0,
    rejectedPackets: 0,
    validationStatus: 'EXCELLENT',
    lastValidationMessage: 'Simulation packets synthesized nominally',
  };

  // State caches
  private bendReadings: Map<string, BendUnitReading> = new Map();
  private signalNodes: Map<'entryA' | 'entryB', SignalNodeState> = new Map();
  private deviceHealthMap: Map<string, DeviceHealth> = new Map();

  // Rolling arrival counters for surge detection
  private surgeCounters = {
    endA_10m: 14,
    endB_10m: 12,
    endA_20m: 28,
    endB_20m: 22,
  };

  constructor() {
    this.initDevices();
    this.initSignals();
  }

  private initSignals() {
    this.signalNodes.set('entryA', {
      id: 'entryA',
      name: 'Entry A - Foothills (0 m)',
      state: 'green',
      plan: 'adaptive',
      queueCount: 2,
      greenTimeS: 32,
      remainingSeconds: 18,
      cycleSeconds: 72,
      updatedAt: Date.now(),
      fallbackActive: false,
      heartbeatAgeMs: 120,
    });

    this.signalNodes.set('entryB', {
      id: 'entryB',
      name: 'Entry B - Summit (3,000 m)',
      state: 'red',
      plan: 'adaptive',
      queueCount: 3,
      greenTimeS: 28,
      remainingSeconds: 18,
      cycleSeconds: 72,
      updatedAt: Date.now(),
      fallbackActive: false,
      heartbeatAgeMs: 150,
    });
  }

  private initDevices() {
    for (let i = 1; i <= 8; i++) {
      const id = `B${i}`;
      this.deviceHealthMap.set(id, {
        deviceId: id,
        deviceName: `Bend ${i} IoT Station`,
        type: 'BEND_UNIT',
        online: true,
        lastSeen: Date.now(),
        rssi: -62 - (i % 3) * 5,
        battery: 88 - (i % 4) * 4,
        solarPowerMv: 4150,
        uptimeHours: 340 + i * 2,
        errorCount: 0,
        packetRatePerMin: 40,
        selfCheckPassed: true,
        calibrated: true,
        calibrationOffsets: {
          accelOffset: 0.02,
          gyroOffset: 0.05,
          vibeNoiseFloor: 0.08,
        },
      });

      this.bendReadings.set(id, {
        bendId: id,
        irBlockedMs: 0,
        irCountPerMin: Math.floor(4 + Math.random() * 3),
        accelPeakG: 1.0,
        gyroPeakDps: 1.5,
        vibrationRms: 0.12,
        tiltDeg: 1.2,
        rssi: -65,
        battery: 85,
        fwVersion: 'v2.4.1-esp32',
        deviceTs: Date.now(),
        serverTs: Date.now(),
        approachWarningTowardsA: false,
        approachWarningTowardsB: false,
      });
    }

    // Road-End ESP32 Units
    ['ESP32_ENTRY_A', 'ESP32_ENTRY_B'].forEach((id, idx) => {
      this.deviceHealthMap.set(id, {
        deviceId: id,
        deviceName: idx === 0 ? 'ESP32 Controller A (Foothills)' : 'ESP32 Controller B (Summit)',
        type: 'SIGNAL_CONTROLLER',
        online: true,
        lastSeen: Date.now(),
        rssi: -58,
        battery: 92,
        solarPowerMv: 4200,
        uptimeHours: 512,
        errorCount: 0,
        packetRatePerMin: 60,
        selfCheckPassed: true,
        calibrated: true,
        calibrationOffsets: { accelOffset: 0, gyroOffset: 0, vibeNoiseFloor: 0 },
      });
    });
  }

  async connect(listener: DataSourceListener): Promise<void> {
    this.listener = listener;
    this.startLoop();
  }

  disconnect(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.listener = null;
  }

  setScenario(scenario: SimulatorScenario, targetBend = 'B4') {
    this.config.activeScenario = scenario;
    this.config.targetBendId = targetBend;

    if (scenario === 'SURGE_END_A') {
      this.surgeCounters.endA_10m = 22;
      this.surgeCounters.endA_20m = 38;
      this.surgeCounters.endB_10m = 6;
      this.surgeCounters.endB_20m = 12;
    } else if (scenario === 'SURGE_END_B') {
      this.surgeCounters.endA_10m = 5;
      this.surgeCounters.endA_20m = 11;
      this.surgeCounters.endB_10m = 20;
      this.surgeCounters.endB_20m = 36;
    } else if (scenario === 'NORMAL_FLOW') {
      this.surgeCounters.endA_10m = 12;
      this.surgeCounters.endA_20m = 22;
      this.surgeCounters.endB_10m = 11;
      this.surgeCounters.endB_20m = 20;
    }
  }

  getConfig(): SimulatorConfig {
    return { ...this.config };
  }

  updateConfig(newConfig: Partial<SimulatorConfig>) {
    this.config = { ...this.config, ...newConfig };
    if (newConfig.tickIntervalMs) {
      this.startLoop();
    }
  }

  getSurgeCounters() {
    return {
      window10mEndA: this.surgeCounters.endA_10m,
      window10mEndB: this.surgeCounters.endB_10m,
      window20mEndA: this.surgeCounters.endA_20m,
      window20mEndB: this.surgeCounters.endB_20m,
      thresholdVeh: this.config.surgeThresholdVeh,
      timeWindowMin: this.config.surgeWindowMin,
      surgeDecisionActive: this.surgeCounters.endA_20m > this.config.surgeThresholdVeh || this.surgeCounters.endB_20m > this.config.surgeThresholdVeh,
      surgeWhy: this.surgeCounters.endA_20m > this.config.surgeThresholdVeh
        ? `End A heavy: ${this.surgeCounters.endA_20m} vehicles/20 min > ${this.config.surgeThresholdVeh} threshold. Metering End A [RED 40s].`
        : this.surgeCounters.endB_20m > this.config.surgeThresholdVeh
        ? `End B heavy: ${this.surgeCounters.endB_20m} vehicles/20 min > ${this.config.surgeThresholdVeh} threshold. Metering End B [RED 40s].`
        : 'Directional inflow balanced across both entrances.',
      meteredEnd: (this.surgeCounters.endA_20m > this.config.surgeThresholdVeh
        ? 'entryA'
        : this.surgeCounters.endB_20m > this.config.surgeThresholdVeh
        ? 'entryB'
        : undefined) as 'entryA' | 'entryB' | undefined,
    };
  }

  private startLoop() {
    if (this.timerId) clearInterval(this.timerId);

    this.timerId = setInterval(() => {
      this.tick();
    }, this.config.tickIntervalMs);
  }

  private tick() {
    if (!this.listener) return;

    const now = Date.now();
    const { activeScenario, targetBendId } = this.config;

    // Tick all 8 bend units
    for (let i = 1; i <= 8; i++) {
      const bendId = `B${i}`;
      const isTarget = bendId === targetBendId;

      let irBlockedMs = Math.random() < 0.25 ? Math.floor(1000 + Math.random() * 2000) : 0;
      let accelPeakG = +(0.98 + (Math.random() - 0.5) * 0.08).toFixed(2);
      let gyroPeakDps = +(1.2 + (Math.random() - 0.5) * 0.4).toFixed(1);
      let vibrationRms = +(0.11 + Math.random() * 0.06).toFixed(2);
      let battery = 85;
      let online = true;

      // Scenario mutations
      if (activeScenario === 'IMPACT_BEND' && isTarget) {
        accelPeakG = +(2.85 + Math.random() * 0.4).toFixed(2);
        gyroPeakDps = +(88.4 + Math.random() * 5).toFixed(1);
        vibrationRms = +(0.78 + Math.random() * 0.1).toFixed(2);
        irBlockedMs = 52000; // > 30s stoppage
      } else if (activeScenario === 'LONG_STOP_BEND' && isTarget) {
        irBlockedMs = 46000; // 46s > 30s threshold
        accelPeakG = 1.01;
        gyroPeakDps = 1.6;
        vibrationRms = 0.14;
      } else if (activeScenario === 'SENSOR_OFFLINE' && isTarget) {
        online = false;
      } else if (activeScenario === 'LOW_BATTERY' && isTarget) {
        battery = 14;
      } else if (activeScenario === 'RAIN_FOG_WEATHER') {
        vibrationRms = +(0.24 + Math.random() * 0.05).toFixed(2);
      }

      const warningActive = irBlockedMs > 2000;
      const warningReason = irBlockedMs > 30000
        ? `Stoppage ${(irBlockedMs / 1000).toFixed(0)}s at ${bendId}`
        : warningActive
        ? `Bend ${bendId} occupied by passing vehicle`
        : undefined;

      const rawReading = {
        bendId,
        irBlockedMs,
        irCountPerMin: Math.floor(3 + Math.random() * 4),
        accelPeakG,
        gyroPeakDps,
        vibrationRms,
        tiltDeg: 1.2,
        rssi: online ? -65 : -99,
        battery,
        fwVersion: 'v2.4.1-esp32',
        deviceTs: now,
        serverTs: now,
        approachWarningTowardsA: warningActive,
        approachWarningTowardsB: warningActive,
        warningReason,
      };

      const { valid, reading } = this.validateReading(rawReading);
      if (valid && reading) {
        this.bendReadings.set(bendId, reading);
        this.listener.onBendReading(reading);
      }

      // Update Device Health
      const health = this.deviceHealthMap.get(bendId);
      if (health) {
        health.online = online;
        health.lastSeen = online ? now : health.lastSeen;
        health.battery = battery;
        this.listener.onDeviceHealthUpdate({ ...health });
      }
    }

    // Tick Signals
    this.signalNodes.forEach((node) => {
      node.updatedAt = now;
      this.listener?.onSignalStateChange({ ...node });
    });
  }

  /**
   * Hardware command ingestion (emulates ESP32 command acknowledging with realistic latency)
   */
  async sendCommand(cmdInput: Omit<SignalCommand, 'id' | 'issuedAt' | 'status'>): Promise<SignalCommand> {
    const commandId = `cmd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const issuedAt = Date.now();

    const command: SignalCommand = {
      ...cmdInput,
      id: commandId,
      issuedAt,
      status: 'pending',
    };

    // Inform listener that command is queued
    this.listener?.onCommandStatusUpdate({ ...command });

    // Emulate ESP32 network transmission & execution (0.5 to 1.5s latency)
    return new Promise((resolve) => {
      const ackDelayMs = 500 + Math.floor(Math.random() * 800);
      setTimeout(() => {
        const now = Date.now();
        command.status = 'acked';
        command.ackedAt = now;
        command.latencyMs = now - issuedAt;

        // Apply command effect on simulated signal nodes
        if (command.command === 'SET_STATE' && command.params?.state) {
          const newState = command.params.state;
          if (command.target === 'entryA' || command.target === 'both') {
            const node = this.signalNodes.get('entryA');
            if (node) node.state = newState;
          }
          if (command.target === 'entryB' || command.target === 'both') {
            const node = this.signalNodes.get('entryB');
            if (node) node.state = newState;
          }
        } else if (command.command === 'EMERGENCY_HOLD') {
          const a = this.signalNodes.get('entryA');
          const b = this.signalNodes.get('entryB');
          if (a) { a.state = 'red'; a.plan = 'emergency'; }
          if (b) { b.state = 'red'; b.plan = 'emergency'; }
        } else if (command.command === 'RELEASE') {
          const a = this.signalNodes.get('entryA');
          const b = this.signalNodes.get('entryB');
          if (a) { a.state = 'green'; a.plan = 'adaptive'; }
          if (b) { b.state = 'red'; b.plan = 'adaptive'; }
        }

        command.status = 'executed';
        command.executedAt = Date.now();

        this.listener?.onCommandStatusUpdate({ ...command });
        resolve(command);
      }, ackDelayMs);
    });
  }

  validateReading(reading: unknown) {
    const res = validateSensorPayload(reading);
    if (res.valid) {
      this.qualityReport.validPackets++;
    } else {
      this.qualityReport.rejectedPackets++;
      this.qualityReport.lastValidationMessage = res.error;
      this.qualityReport.validationStatus = this.qualityReport.rejectedPackets > 5 ? 'DEGRADED' : 'EXCELLENT';
    }
    return res;
  }

  getDataQuality(): DataQualityReport {
    return { ...this.qualityReport };
  }

  getSurgeStats(): SurgeWindowStats {
    return this.getSurgeCounters();
  }

  getDataQualityReport(): DataQualityReport {
    return this.getDataQuality();
  }

  triggerScenario(scenario: string, bendId = 'B4') {
    const sc =
      scenario === 'SURGE_A'
        ? 'SURGE_END_A'
        : scenario === 'SURGE_B'
        ? 'SURGE_END_B'
        : scenario === 'LONG_STOP'
        ? 'STOPPAGE_HOLD'
        : scenario === 'IMPACT'
        ? 'IMPACT_EMERGENCY'
        : scenario === 'SENSOR_OFFLINE'
        ? 'SENSOR_FAULT'
        : scenario === 'LOW_BATTERY'
        ? 'BATTERY_CRITICAL'
        : scenario === 'RAIN_FOG'
        ? 'WEATHER_RAIN'
        : 'NORMAL_FLOW';
    this.setScenario(sc as SimulatorScenario, bendId);
  }
}

export const simulatorSource = new SimulatorSource();
