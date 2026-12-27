import { useState, useEffect, useCallback } from 'react';
import {
  ref,
  onValue,
  set,
  update,
  get,
  query,
  orderByChild,
  limitToLast,
  serverTimestamp,
} from 'firebase/database';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { rtdb, db, auth, isFirebaseConfigured } from './firebase';
import { ensureFirebaseAuth } from './auth';
import { OperatingMode } from '../types/system';

export type SignalPlan = 'fixed' | 'adaptive' | 'emergency' | 'custom';
export type SignalHeadColor = 'RED' | 'YELLOW' | 'GREEN';

export interface SignalEndStatus {
  state: SignalHeadColor;
  queue: number;
  green: number;
}

export interface SignalStatus {
  A: SignalEndStatus;
  B: SignalEndStatus;
  plan: SignalPlan;
  wantPlan: SignalPlan;
  phase: string;
  remainingS: number;
  hold: boolean;
  clearanceLeftS: number;
  fallback: boolean;
  blocked: boolean;
  blockSensor: number | null;
  sensors: string;
  ackSeq: number;
  updatedAt: number;
  unoAgeS?: number;
}

export type SignalEventType = 'vehicle_blockage' | 'blockage_cleared';

export interface SignalEvent {
  id: string;
  type: SignalEventType;
  sensor: 1 | 2 | 3 | 4;
  detail: string;
  source: string;
  ts: number;
}

export interface EventAck {
  eventId: string;
  acknowledgedBy: string;
  acknowledgedAt: number;
}

export interface FixedPlanConfig {
  green: number;
  amber: number;
  allRed: number;
}

export interface CustomPlanConfig {
  green: number;
  amber: number;
  red: number;
  target: 'A' | 'B' | 'both';
}

export interface ControlState {
  plan: SignalPlan;
  fixed: FixedPlanConfig;
  custom: CustomPlanConfig;
  autoEmergency: boolean;
  seq: number;
  issuedBy: string;
}

export interface ApplyPlanOptions {
  fixed?: Partial<FixedPlanConfig>;
  custom?: Partial<CustomPlanConfig>;
  autoEmergency?: boolean;
  issuedBy?: string;
  demo?: boolean;
}

export interface SensorLocationMap {
  1: string;
  2: string;
  3: string;
  4: string;
}

export const DEFAULT_SENSOR_MAP: SensorLocationMap = {
  1: 'Entry A queue sensor',
  2: 'Bend (first)',
  3: 'Bend (second)',
  4: 'Entry B queue sensor',
};

export const ONLINE_TIMEOUT_MS = 15000;

const SENSOR_MAP_STORAGE_KEY = 'safebend_sensor_map_v1';

const DEFAULT_FIXED_CONFIG: FixedPlanConfig = {
  green: 45,
  amber: 5,
  allRed: 8,
};

const DEFAULT_CUSTOM_CONFIG: CustomPlanConfig = {
  green: 30,
  amber: 5,
  red: 45,
  target: 'both',
};

const DEFAULT_CONTROL_STATE: ControlState = {
  plan: 'fixed',
  fixed: { ...DEFAULT_FIXED_CONFIG },
  custom: { ...DEFAULT_CUSTOM_CONFIG },
  autoEmergency: false,
  seq: 0,
  issuedBy: 'system',
};

/**
 * Adaptive green formula: clamp(2.5 * Q + 5, 10, 60)
 */
export function computeAdaptiveGreen(queue: number): number {
  const q = Number.isFinite(queue) ? Math.max(0, queue) : 0;
  return Math.min(60, Math.max(10, Math.round(2.5 * q + 5)));
}

/**
 * Convert epoch seconds or ms cleanly to epoch ms.
 */
export function normalizeEpochMs(ts: unknown): number {
  const num = Number(ts);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num < 10_000_000_000 ? Math.round(num * 1000) : Math.round(num);
}

/**
 * Format unix timestamp (ms or s) in IST (Asia/Kolkata).
 */
export function formatIstTimestamp(ts: number): string {
  const ms = normalizeEpochMs(ts);
  if (!ms) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(ms)) + ' IST';
}

/**
 * Parse 4-char sensor string such as "0100" into 4 booleans [s1, s2, s3, s4].
 */
export function parseSensorsMask(sensors?: string): [boolean, boolean, boolean, boolean] {
  const str = typeof sensors === 'string' ? sensors.padEnd(4, '0') : '0000';
  return [str[0] === '1', str[1] === '1', str[2] === '1', str[3] === '1'];
}

/**
 * Resolve sensor location name safely.
 */
export function getSensorLocation(
  sensor: number | null | undefined,
  sensorMap: SensorLocationMap = DEFAULT_SENSOR_MAP
): string {
  if (sensor === 1 || sensor === 2 || sensor === 3 || sensor === 4) {
    return sensorMap[sensor] || DEFAULT_SENSOR_MAP[sensor];
  }
  return 'Corridor sensor';
}

/**
 * Determine ESP32 online state using Firebase serverTimeOffset.
 * ESP32 is online if updatedAt is less than 15 s old relative to server time.
 */
export function isOnline(
  status: SignalStatus | null | undefined,
  serverOffsetMs = 0,
  nowMs = Date.now()
): boolean {
  if (!status || typeof status.updatedAt !== 'number' || status.updatedAt <= 0) {
    return false;
  }
  const updatedAtMs = normalizeEpochMs(status.updatedAt);
  if (!updatedAtMs) return false;
  const serverNow = nowMs + (Number.isFinite(serverOffsetMs) ? serverOffsetMs : 0);
  const ageMs = serverNow - updatedAtMs;
  return ageMs < ONLINE_TIMEOUT_MS;
}

/**
 * Derive dashboard operating mode badge + human reason from live /status payload.
 */
export function deriveModeFromStatus(
  status: SignalStatus | null | undefined,
  sensorMap: SensorLocationMap = DEFAULT_SENSOR_MAP
): { mode: OperatingMode; reason: string } {
  if (!status) {
    return { mode: 'NORMAL', reason: 'Awaiting telemetry' };
  }
  if (status.hold) {
    if (status.blocked && status.blockSensor) {
      const loc = getSensorLocation(status.blockSensor, sensorMap);
      return {
        mode: 'EMERGENCY',
        reason: `Emergency hold active • Sensor ${status.blockSensor} (${loc})`,
      };
    }
    return {
      mode: 'EMERGENCY',
      reason:
        status.clearanceLeftS > 0
          ? `Road-clear check: ${status.clearanceLeftS}s remaining, signals stay RED`
          : 'Emergency hold active — Both ends locked RED',
    };
  }
  if (status.blocked) {
    const sNum = status.blockSensor;
    const loc = getSensorLocation(sNum, sensorMap);
    return {
      mode: 'WARNING',
      reason: sNum
        ? `Sensor ${sNum} (${loc}) detecting for more than 5 s`
        : 'Vehicle blockage detected (possible)',
    };
  }
  if (status.plan === 'adaptive') {
    return {
      mode: 'ADAPTIVE',
      reason: `Plan: adaptive (A ${status.A.green}s / B ${status.B.green}s)`,
    };
  }
  return {
    mode: 'NORMAL',
    reason: `Plan: ${status.plan}`,
  };
}

// ============================================================================
// Global Demo Mode switch & In-Memory Simulated ESP32 (ZERO DB writes)
// ============================================================================

let serviceDemoMode = false;

export function setSignalServiceDemoMode(demo: boolean): void {
  serviceDemoMode = demo;
  if (!demo) {
    demoEsp32Simulator.stopTickerIfUnused();
  }
}

export function getSignalServiceDemoMode(): boolean {
  return serviceDemoMode;
}

function normalizeHeadColor(raw: unknown): SignalHeadColor {
  const val = String(raw || 'RED').toUpperCase();
  if (val === 'GREEN' || val === 'G') return 'GREEN';
  if (val === 'YELLOW' || val === 'AMBER' || val === 'Y') return 'YELLOW';
  return 'RED';
}

function normalizePlan(raw: unknown): SignalPlan {
  const val = String(raw || 'fixed').toLowerCase();
  if (val === 'adaptive' || val === 'emergency' || val === 'custom' || val === 'fixed') {
    return val;
  }
  return 'fixed';
}

function normalizeStatusPayload(raw: any): SignalStatus | null {
  if (!raw || typeof raw !== 'object') return null;
  const plan = normalizePlan(raw.plan);
  const wantPlan = normalizePlan(raw.wantPlan ?? raw.plan);
  const queueA = Number(raw.A?.queue ?? 0);
  const queueB = Number(raw.B?.queue ?? 0);
  const greenA = Number(raw.A?.green ?? 45);
  const greenB = Number(raw.B?.green ?? 45);
  const rawBlockSensor =
    raw.blockSensor === null || raw.blockSensor === undefined || raw.blockSensor === 0
      ? null
      : Number(raw.blockSensor);

  return {
    A: {
      state: normalizeHeadColor(raw.A?.state),
      queue: Number.isFinite(queueA) ? Math.max(0, queueA) : 0,
      green: Number.isFinite(greenA) ? Math.max(0, greenA) : 45,
    },
    B: {
      state: normalizeHeadColor(raw.B?.state),
      queue: Number.isFinite(queueB) ? Math.max(0, queueB) : 0,
      green: Number.isFinite(greenB) ? Math.max(0, greenB) : 45,
    },
    plan,
    wantPlan,
    phase: String(raw.phase || 'A_GREEN'),
    remainingS: Number.isFinite(Number(raw.remainingS)) ? Math.max(0, Math.round(Number(raw.remainingS))) : 0,
    hold: Boolean(raw.hold),
    clearanceLeftS: Number.isFinite(Number(raw.clearanceLeftS))
      ? Math.max(0, Math.round(Number(raw.clearanceLeftS)))
      : 0,
    fallback: Boolean(raw.fallback),
    blocked: Boolean(raw.blocked),
    blockSensor: rawBlockSensor && rawBlockSensor >= 1 && rawBlockSensor <= 4 ? rawBlockSensor : null,
    sensors: typeof raw.sensors === 'string' ? raw.sensors.slice(0, 4).padEnd(4, '0') : '0000',
    ackSeq: Number.isFinite(Number(raw.ackSeq)) ? Number(raw.ackSeq) : 0,
    updatedAt: normalizeEpochMs(raw.updatedAt),
    unoAgeS:
      raw.unoAgeS !== undefined && raw.unoAgeS !== null && Number.isFinite(Number(raw.unoAgeS))
        ? Number(raw.unoAgeS)
        : undefined,
  };
}

class DemoEsp32Simulator {
  private control: ControlState = {
    ...DEFAULT_CONTROL_STATE,
    fixed: { ...DEFAULT_FIXED_CONFIG },
    custom: { ...DEFAULT_CUSTOM_CONFIG },
  };

  private status: SignalStatus = {
    A: { state: 'GREEN', queue: 2, green: 45 },
    B: { state: 'RED', queue: 1, green: 45 },
    plan: 'fixed',
    wantPlan: 'fixed',
    phase: 'A_GREEN',
    remainingS: 32,
    hold: false,
    clearanceLeftS: 0,
    fallback: false,
    blocked: false,
    blockSensor: null,
    sensors: '0000',
    ackSeq: 0,
    updatedAt: Date.now(),
    unoAgeS: 2,
  };

  private events: SignalEvent[] = [];
  private acks: Record<string, EventAck> = {};
  private phaseStepIndex = 0; // 0: A_GREEN, 1: A_AMBER, 2: ALL_RED_A, 3: B_GREEN, 4: B_AMBER, 5: ALL_RED_B
  private ackTimer: ReturnType<typeof setTimeout> | null = null;
  private ticker: ReturnType<typeof setInterval> | null = null;

  private statusListeners = new Set<(s: SignalStatus | null) => void>();
  private eventListeners = new Set<(e: SignalEvent[]) => void>();
  private ackListeners = new Set<(a: Record<string, EventAck>) => void>();
  private controlListeners = new Set<(c: ControlState | null) => void>();

  private ensureTicker() {
    if (this.ticker) return;
    this.ticker = setInterval(() => this.tick(), 1000);
  }

  public stopTickerIfUnused() {
    if (
      this.statusListeners.size === 0 &&
      this.eventListeners.size === 0 &&
      this.ackListeners.size === 0 &&
      this.controlListeners.size === 0 &&
      this.ticker
    ) {
      clearInterval(this.ticker);
      this.ticker = null;
    }
  }

  private emitStatus() {
    const snap: SignalStatus = {
      ...this.status,
      A: { ...this.status.A },
      B: { ...this.status.B },
    };
    this.statusListeners.forEach((cb) => cb(snap));
  }

  private emitEvents() {
    const sorted = [...this.events].sort((a, b) => b.ts - a.ts);
    this.eventListeners.forEach((cb) => cb(sorted));
  }

  private emitAcks() {
    const copy = { ...this.acks };
    this.ackListeners.forEach((cb) => cb(copy));
  }

  private emitControl() {
    const copy: ControlState = {
      ...this.control,
      fixed: { ...this.control.fixed },
      custom: { ...this.control.custom },
    };
    this.controlListeners.forEach((cb) => cb(copy));
  }

  private getGreenDurations(): { greenA: number; greenB: number; amber: number; allRed: number } {
    if (this.status.plan === 'adaptive') {
      return {
        greenA: computeAdaptiveGreen(this.status.A.queue),
        greenB: computeAdaptiveGreen(this.status.B.queue),
        amber: 4,
        allRed: 6,
      };
    }
    if (this.status.plan === 'custom') {
      const c = this.control.custom;
      return {
        greenA: c.target === 'B' ? Math.max(10, Math.round(c.red - c.amber - 6)) : c.green,
        greenB: c.target === 'A' ? Math.max(10, Math.round(c.red - c.amber - 6)) : c.green,
        amber: c.amber,
        allRed: Math.max(4, Math.min(12, Math.round(c.red * 0.15))),
      };
    }
    return {
      greenA: this.control.fixed.green,
      greenB: this.control.fixed.green,
      amber: this.control.fixed.amber,
      allRed: this.control.fixed.allRed,
    };
  }

  private enterPhase(stepIdx: number) {
    this.phaseStepIndex = stepIdx % 6;
    const { greenA, greenB, amber, allRed } = this.getGreenDurations();
    this.status.A.green = greenA;
    this.status.B.green = greenB;

    if (this.status.plan === 'custom' && this.control.custom.target === 'A') {
      if (this.phaseStepIndex === 0 || this.phaseStepIndex === 3) {
        this.status.A.state = 'GREEN';
        this.status.B.state = 'RED';
        this.status.phase = 'A_GREEN_PRIORITY';
        this.status.remainingS = this.control.custom.green;
      } else if (this.phaseStepIndex === 1) {
        this.status.A.state = 'YELLOW';
        this.status.B.state = 'RED';
        this.status.phase = 'A_AMBER';
        this.status.remainingS = this.control.custom.amber;
      } else {
        this.status.A.state = 'RED';
        this.status.B.state = 'GREEN';
        this.status.phase = 'B_CLEAR_WINDOW';
        this.status.remainingS = this.control.custom.red;
      }
      return;
    }

    if (this.status.plan === 'custom' && this.control.custom.target === 'B') {
      if (this.phaseStepIndex === 0) {
        this.status.A.state = 'RED';
        this.status.B.state = 'GREEN';
        this.status.phase = 'B_GREEN_PRIORITY';
        this.status.remainingS = this.control.custom.green;
      } else if (this.phaseStepIndex === 1) {
        this.status.A.state = 'RED';
        this.status.B.state = 'YELLOW';
        this.status.phase = 'B_AMBER';
        this.status.remainingS = this.control.custom.amber;
      } else {
        this.status.A.state = 'GREEN';
        this.status.B.state = 'RED';
        this.status.phase = 'A_CLEAR_WINDOW';
        this.status.remainingS = this.control.custom.red;
      }
      return;
    }

    switch (this.phaseStepIndex) {
      case 0:
        this.status.A.state = 'GREEN';
        this.status.B.state = 'RED';
        this.status.phase = 'A_GREEN';
        this.status.remainingS = greenA;
        break;
      case 1:
        this.status.A.state = 'YELLOW';
        this.status.B.state = 'RED';
        this.status.phase = 'A_AMBER';
        this.status.remainingS = amber;
        break;
      case 2:
        this.status.A.state = 'RED';
        this.status.B.state = 'RED';
        this.status.phase = 'ALL_RED';
        this.status.remainingS = allRed;
        break;
      case 3:
        this.status.A.state = 'RED';
        this.status.B.state = 'GREEN';
        this.status.phase = 'B_GREEN';
        this.status.remainingS = greenB;
        break;
      case 4:
        this.status.A.state = 'RED';
        this.status.B.state = 'YELLOW';
        this.status.phase = 'B_AMBER';
        this.status.remainingS = amber;
        break;
      default:
        this.status.A.state = 'RED';
        this.status.B.state = 'RED';
        this.status.phase = 'ALL_RED';
        this.status.remainingS = allRed;
        break;
    }
  }

  private tick() {
    this.status.updatedAt = Date.now();
    this.status.unoAgeS = 2;

    if (this.status.clearanceLeftS > 0) {
      this.status.clearanceLeftS = Math.max(0, this.status.clearanceLeftS - 1);
      this.status.A.state = 'RED';
      this.status.B.state = 'RED';
      this.status.phase = 'ROAD_CLEAR';
      this.status.remainingS = this.status.clearanceLeftS;
      if (this.status.clearanceLeftS === 0) {
        this.status.hold = false;
        this.status.plan = this.status.wantPlan;
        this.enterPhase(0);
      }
      this.emitStatus();
      return;
    }

    if (this.status.hold || this.status.plan === 'emergency') {
      this.status.A.state = 'RED';
      this.status.B.state = 'RED';
      this.status.phase = 'EMERGENCY_HOLD';
      this.status.remainingS = 0;
      this.emitStatus();
      return;
    }

    if (this.status.remainingS <= 1) {
      this.enterPhase(this.phaseStepIndex + 1);
    } else {
      this.status.remainingS -= 1;
    }

    if (this.status.plan === 'adaptive') {
      this.status.A.green = computeAdaptiveGreen(this.status.A.queue);
      this.status.B.green = computeAdaptiveGreen(this.status.B.queue);
    }

    this.emitStatus();
  }

  public getStatus(): SignalStatus {
    return {
      ...this.status,
      updatedAt: Date.now(),
      A: { ...this.status.A },
      B: { ...this.status.B },
    };
  }

  public applyControl(
    plan: SignalPlan,
    options?: ApplyPlanOptions
  ): number {
    this.control.seq += 1;
    const seq = this.control.seq;
    this.control.plan = plan;
    if (options?.fixed) {
      this.control.fixed = { ...this.control.fixed, ...options.fixed };
    }
    if (options?.custom) {
      this.control.custom = { ...this.control.custom, ...options.custom };
    }
    if (options?.autoEmergency !== undefined) {
      this.control.autoEmergency = options.autoEmergency;
    }
    if (options?.issuedBy) {
      this.control.issuedBy = options.issuedBy;
    }

    this.status.wantPlan = plan;
    this.status.updatedAt = Date.now();
    this.emitControl();
    this.emitStatus();

    if (this.ackTimer) clearTimeout(this.ackTimer);
    // Simulate real ESP32 acknowledgement after 0.5-2 s (850 ms)
    this.ackTimer = setTimeout(() => {
      const wasHold = this.status.hold;
      this.status.ackSeq = seq;
      this.status.updatedAt = Date.now();

      if (plan === 'emergency') {
        this.status.hold = true;
        this.status.clearanceLeftS = 0;
        this.status.plan = 'emergency';
        this.status.A.state = 'RED';
        this.status.B.state = 'RED';
        this.status.phase = 'EMERGENCY_HOLD';
        this.status.remainingS = 0;
      } else if (wasHold) {
        // Transitioning out of Emergency hold triggers 60 s road-clear check
        this.status.hold = true;
        this.status.clearanceLeftS = 60;
        this.status.A.state = 'RED';
        this.status.B.state = 'RED';
        this.status.phase = 'ROAD_CLEAR';
        this.status.remainingS = 60;
      } else {
        this.status.hold = false;
        this.status.clearanceLeftS = 0;
        this.status.plan = plan;
        this.enterPhase(0);
      }

      this.emitStatus();
    }, 850);

    return seq;
  }

  public setAutoEmergency(enabled: boolean, issuedBy?: string) {
    this.control.autoEmergency = enabled;
    if (issuedBy) this.control.issuedBy = issuedBy;
    this.emitControl();
  }

  public acknowledge(eventId: string, acknowledgedBy: string) {
    this.acks[eventId] = {
      eventId,
      acknowledgedBy,
      acknowledgedAt: Date.now(),
    };
    this.emitAcks();
  }

  public setScenarioState(params: {
    queueA?: number;
    queueB?: number;
    plan?: SignalPlan;
    hold?: boolean;
    blocked?: boolean;
    blockSensor?: 1 | 2 | 3 | 4 | null;
    sensors?: string;
    emitBlockageEvent?: boolean;
    detail?: string;
  }) {
    if (params.queueA !== undefined) this.status.A.queue = params.queueA;
    if (params.queueB !== undefined) this.status.B.queue = params.queueB;
    if (params.plan) {
      this.control.plan = params.plan;
      this.status.plan = params.plan;
      this.status.wantPlan = params.plan;
    }
    if (params.hold !== undefined) {
      this.status.hold = params.hold;
      this.status.clearanceLeftS = 0;
      if (params.hold) {
        this.status.A.state = 'RED';
        this.status.B.state = 'RED';
        this.status.phase = 'EMERGENCY_HOLD';
        this.status.remainingS = 0;
      } else {
        this.enterPhase(0);
      }
    } else if (params.plan) {
      this.enterPhase(0);
    }

    if (params.blocked !== undefined) {
      this.status.blocked = params.blocked;
      this.status.blockSensor = params.blockSensor ?? (params.blocked ? 2 : null);
      this.status.sensors =
        params.sensors ??
        (params.blocked && this.status.blockSensor
          ? [1, 2, 3, 4].map((n) => (n === this.status.blockSensor ? '1' : '0')).join('')
          : '0000');

      if (params.emitBlockageEvent && params.blocked && this.status.blockSensor) {
        const sNum = this.status.blockSensor as 1 | 2 | 3 | 4;
        const ev: SignalEvent = {
          id: `demo-ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'vehicle_blockage',
          sensor: sNum,
          detail: params.detail || `Sensor ${sNum} detecting continuously for >= 5 s (simulated)`,
          source: 'demo-uno',
          ts: Date.now(),
        };
        this.events = [ev, ...this.events].slice(0, 50);
        if (this.control.autoEmergency && !this.status.hold) {
          this.status.hold = true;
          this.status.plan = 'emergency';
          this.status.wantPlan = 'emergency';
          this.status.A.state = 'RED';
          this.status.B.state = 'RED';
          this.status.phase = 'EMERGENCY_HOLD';
          this.status.remainingS = 0;
        }
        this.emitEvents();
      } else if (!params.blocked && params.emitBlockageEvent) {
        const prevSensor = (this.status.blockSensor || 2) as 1 | 2 | 3 | 4;
        const ev: SignalEvent = {
          id: `demo-ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'blockage_cleared',
          sensor: prevSensor,
          detail: params.detail || `Sensor ${prevSensor} cleared (simulated)`,
          source: 'demo-uno',
          ts: Date.now(),
        };
        this.events = [ev, ...this.events].slice(0, 50);
        this.emitEvents();
      }
    }

    this.status.updatedAt = Date.now();
    this.emitStatus();
    this.emitControl();
  }

  public clearDemoBlockage() {
    const sensorToClear = (this.status.blockSensor || 2) as 1 | 2 | 3 | 4;
    this.status.blocked = false;
    this.status.blockSensor = null;
    this.status.sensors = '0000';
    this.status.updatedAt = Date.now();
    const ev: SignalEvent = {
      id: `demo-ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'blockage_cleared',
      sensor: sensorToClear,
      detail: `Sensor ${sensorToClear} IR beam restored (simulated)`,
      source: 'demo-uno',
      ts: Date.now(),
    };
    this.events = [ev, ...this.events].slice(0, 50);
    this.emitEvents();
    this.emitStatus();
  }

  public subscribeStatus(cb: (s: SignalStatus | null) => void): () => void {
    this.statusListeners.add(cb);
    this.ensureTicker();
    cb(this.getStatus());
    return () => {
      this.statusListeners.delete(cb);
      this.stopTickerIfUnused();
    };
  }

  public subscribeEvents(cb: (e: SignalEvent[]) => void): () => void {
    this.eventListeners.add(cb);
    this.ensureTicker();
    cb([...this.events].sort((a, b) => b.ts - a.ts));
    return () => {
      this.eventListeners.delete(cb);
      this.stopTickerIfUnused();
    };
  }

  public subscribeAcks(cb: (a: Record<string, EventAck>) => void): () => void {
    this.ackListeners.add(cb);
    this.ensureTicker();
    cb({ ...this.acks });
    return () => {
      this.ackListeners.delete(cb);
      this.stopTickerIfUnused();
    };
  }

  public subscribeControl(cb: (c: ControlState | null) => void): () => void {
    this.controlListeners.add(cb);
    this.ensureTicker();
    cb({ ...this.control, fixed: { ...this.control.fixed }, custom: { ...this.control.custom } });
    return () => {
      this.controlListeners.delete(cb);
      this.stopTickerIfUnused();
    };
  }
}

export const demoEsp32Simulator = new DemoEsp32Simulator();

// Cached control values for preserving unspecified fields during applyPlan()
let cachedControl: ControlState = { ...DEFAULT_CONTROL_STATE };
let localSeqCounter = 0;

function isDemoTarget(explicitDemo?: boolean): boolean {
  if (explicitDemo !== undefined) return explicitDemo;
  return serviceDemoMode || !rtdb;
}

/**
 * Write signal plan command to /control (or simulated ESP32 in Demo Mode).
 * Returns the monotonic command seq number so the UI can await ackSeq === seq.
 */
export async function applyPlan(
  plan: SignalPlan,
  options: ApplyPlanOptions = {}
): Promise<number> {
  if (isDemoTarget(options.demo)) {
    return demoEsp32Simulator.applyControl(plan, options);
  }

  if (!rtdb) {
    throw new Error('Firebase Realtime Database is not initialized.');
  }

  // Ensure Firebase Auth session is active before reading/writing to RTDB
  if (!auth?.currentUser) {
    try {
      await ensureFirebaseAuth();
    } catch (e) {
      console.warn('[applyPlan] ensureFirebaseAuth failed:', e);
    }
    // Wait briefly for auth state to propagate
    if (!auth?.currentUser) {
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }
  if (!auth?.currentUser) {
    throw new Error('Not authenticated. Please sign in again.');
  }

  // Ensure seq strictly advances over current server /control seq
  let serverSeq = cachedControl.seq;
  try {
    const snap = await get(ref(rtdb, 'control'));
    if (snap.exists()) {
      const val = snap.val();
      cachedControl = {
        plan: normalizePlan(val.plan),
        fixed: { ...DEFAULT_FIXED_CONFIG, ...(val.fixed || {}) },
        custom: { ...DEFAULT_CUSTOM_CONFIG, ...(val.custom || {}) },
        autoEmergency: Boolean(val.autoEmergency),
        seq: Number(val.seq) || 0,
        issuedBy: String(val.issuedBy || 'dashboard'),
      };
      serverSeq = cachedControl.seq;
    }
  } catch {
    // Proceed cleanly with local cached seq if initial read fails
  }

  const nextSeq = Math.max(serverSeq, localSeqCounter) + 1;
  localSeqCounter = nextSeq;

  const fixed: FixedPlanConfig = {
    green: options.fixed?.green ?? cachedControl.fixed.green ?? DEFAULT_FIXED_CONFIG.green,
    amber: options.fixed?.amber ?? cachedControl.fixed.amber ?? DEFAULT_FIXED_CONFIG.amber,
    allRed: options.fixed?.allRed ?? cachedControl.fixed.allRed ?? DEFAULT_FIXED_CONFIG.allRed,
  };

  const custom: CustomPlanConfig = {
    green: options.custom?.green ?? cachedControl.custom.green ?? DEFAULT_CUSTOM_CONFIG.green,
    amber: options.custom?.amber ?? cachedControl.custom.amber ?? DEFAULT_CUSTOM_CONFIG.amber,
    red: options.custom?.red ?? cachedControl.custom.red ?? DEFAULT_CUSTOM_CONFIG.red,
    target: options.custom?.target ?? cachedControl.custom.target ?? DEFAULT_CUSTOM_CONFIG.target,
  };

  const issuedBy =
    options.issuedBy ||
    auth?.currentUser?.email ||
    auth?.currentUser?.uid ||
    cachedControl.issuedBy ||
    'dashboard-operator';

  const payload: ControlState = {
    plan,
    fixed,
    custom,
    autoEmergency:
      options.autoEmergency !== undefined ? options.autoEmergency : cachedControl.autoEmergency,
    seq: nextSeq,
    issuedBy,
  };

  cachedControl = payload;
  try {
    await set(ref(rtdb, 'control'), payload);
  } catch (err: any) {
    if (err?.message?.includes('PERMISSION_DENIED') || err?.code === 'PERMISSION_DENIED') {
      await ensureFirebaseAuth();
      await set(ref(rtdb, 'control'), payload);
    } else {
      throw err;
    }
  }
  return nextSeq;
}

/**
 * Update only control.autoEmergency (admin Settings toggle).
 */
export async function setAutoEmergency(
  enabled: boolean,
  issuedBy?: string,
  options?: { demo?: boolean }
): Promise<void> {
  if (isDemoTarget(options?.demo)) {
    demoEsp32Simulator.setAutoEmergency(enabled, issuedBy);
    return;
  }
  if (!rtdb) {
    throw new Error('Firebase Realtime Database is not initialized.');
  }
  if (!auth?.currentUser) {
    await ensureFirebaseAuth().catch(() => {});
  }
  cachedControl = {
    ...cachedControl,
    autoEmergency: enabled,
    issuedBy: issuedBy || cachedControl.issuedBy,
  };
  try {
    await update(ref(rtdb, 'control'), {
      autoEmergency: enabled,
      issuedBy: issuedBy || auth?.currentUser?.email || 'admin',
    });
  } catch (err: any) {
    if (err?.message?.includes('PERMISSION_DENIED') || err?.code === 'PERMISSION_DENIED') {
      await ensureFirebaseAuth();
      await update(ref(rtdb, 'control'), {
        autoEmergency: enabled,
        issuedBy: issuedBy || auth?.currentUser?.email || 'admin',
      });
    } else {
      throw err;
    }
  }
}

/**
 * Acknowledge a blockage event at /acks/{eventId}.
 */
export async function acknowledgeEvent(
  eventId: string,
  acknowledgedBy: string,
  options?: { demo?: boolean }
): Promise<void> {
  if (!eventId) return;
  if (isDemoTarget(options?.demo)) {
    demoEsp32Simulator.acknowledge(eventId, acknowledgedBy);
    return;
  }
  if (!rtdb) {
    throw new Error('Firebase Realtime Database is not initialized.');
  }
  if (!auth?.currentUser) {
    await ensureFirebaseAuth().catch(() => {});
  }
  try {
    await set(ref(rtdb, `acks/${eventId}`), {
      acknowledgedBy,
      acknowledgedAt: serverTimestamp(),
    });
  } catch (err: any) {
    if (err?.message?.includes('PERMISSION_DENIED') || err?.code === 'PERMISSION_DENIED') {
      await ensureFirebaseAuth();
      await set(ref(rtdb, `acks/${eventId}`), {
        acknowledgedBy,
        acknowledgedAt: serverTimestamp(),
      });
    } else {
      throw err;
    }
  }
}

/**
 * Subscribe to /status in Realtime Database (or Demo simulator).
 */
export function subscribeStatus(
  callback: (status: SignalStatus | null) => void,
  onError?: (error: Error) => void,
  options?: { demo?: boolean }
): () => void {
  if (isDemoTarget(options?.demo)) {
    return demoEsp32Simulator.subscribeStatus(callback);
  }
  if (!rtdb) {
    callback(null);
    return () => {};
  }

  if (!auth?.currentUser) {
    ensureFirebaseAuth().catch(() => {});
  }

  const statusRef = ref(rtdb, 'status');
  return onValue(
    statusRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }
      callback(normalizeStatusPayload(snapshot.val()));
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Subscribe to /events in Realtime Database, sorted newest first.
 */
export function subscribeEvents(
  callback: (events: SignalEvent[]) => void,
  onError?: (error: Error) => void,
  options?: { demo?: boolean; limit?: number }
): () => void {
  if (isDemoTarget(options?.demo)) {
    return demoEsp32Simulator.subscribeEvents(callback);
  }
  if (!rtdb) {
    callback([]);
    return () => {};
  }

  if (!auth?.currentUser) {
    ensureFirebaseAuth().catch(() => {});
  }

  const eventsQuery = query(
    ref(rtdb, 'events'),
    orderByChild('ts'),
    limitToLast(options?.limit || 100)
  );

  return onValue(
    eventsQuery,
    (snapshot) => {
      if (!snapshot.exists()) {
        callback([]);
        return;
      }
      const raw = snapshot.val() as Record<string, any>;
      const list: SignalEvent[] = Object.entries(raw).map(([id, item]) => {
        const sNum = Number(item?.sensor);
        const sensor: 1 | 2 | 3 | 4 =
          sNum === 1 || sNum === 2 || sNum === 3 || sNum === 4 ? sNum : 2;
        const type: SignalEventType =
          item?.type === 'blockage_cleared' ? 'blockage_cleared' : 'vehicle_blockage';
        return {
          id,
          type,
          sensor,
          detail: String(item?.detail || ''),
          source: String(item?.source || 'esp32'),
          ts: normalizeEpochMs(item?.ts),
        };
      });
      list.sort((a, b) => b.ts - a.ts);
      callback(list);
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Subscribe to /acks in Realtime Database.
 */
export function subscribeAcks(
  callback: (acks: Record<string, EventAck>) => void,
  onError?: (error: Error) => void,
  options?: { demo?: boolean }
): () => void {
  if (isDemoTarget(options?.demo)) {
    return demoEsp32Simulator.subscribeAcks(callback);
  }
  if (!rtdb) {
    callback({});
    return () => {};
  }

  if (!auth?.currentUser) {
    ensureFirebaseAuth().catch(() => {});
  }

  return onValue(
    ref(rtdb, 'acks'),
    (snapshot) => {
      if (!snapshot.exists()) {
        callback({});
        return;
      }
      const raw = snapshot.val() as Record<string, any>;
      const mapped: Record<string, EventAck> = {};
      Object.entries(raw).forEach(([eventId, val]) => {
        if (val && typeof val === 'object') {
          mapped[eventId] = {
            eventId,
            acknowledgedBy: String(val.acknowledgedBy || 'operator'),
            acknowledgedAt: normalizeEpochMs(val.acknowledgedAt),
          };
        }
      });
      callback(mapped);
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Subscribe to /control in Realtime Database.
 */
export function subscribeControl(
  callback: (control: ControlState | null) => void,
  onError?: (error: Error) => void,
  options?: { demo?: boolean }
): () => void {
  if (isDemoTarget(options?.demo)) {
    return demoEsp32Simulator.subscribeControl(callback);
  }
  if (!rtdb) {
    callback(null);
    return () => {};
  }

  return onValue(
    ref(rtdb, 'control'),
    (snapshot) => {
      if (!snapshot.exists()) {
        callback(null);
        return;
      }
      const val = snapshot.val();
      const ctrl: ControlState = {
        plan: normalizePlan(val.plan),
        fixed: { ...DEFAULT_FIXED_CONFIG, ...(val.fixed || {}) },
        custom: { ...DEFAULT_CUSTOM_CONFIG, ...(val.custom || {}) },
        autoEmergency: Boolean(val.autoEmergency),
        seq: Number(val.seq) || 0,
        issuedBy: String(val.issuedBy || 'dashboard'),
      };
      cachedControl = ctrl;
      callback(ctrl);
    },
    (err) => {
      onError?.(err);
    }
  );
}

/**
 * Subscribe to .info/serverTimeOffset in Realtime Database.
 */
export function subscribeServerOffset(
  callback: (offsetMs: number) => void,
  options?: { demo?: boolean }
): () => void {
  if (isDemoTarget(options?.demo) || !rtdb) {
    callback(0);
    return () => {};
  }
  return onValue(ref(rtdb, '.info/serverTimeOffset'), (snap) => {
    const val = snap.val();
    callback(typeof val === 'number' && Number.isFinite(val) ? val : 0);
  });
}

export interface UseSignalStatusResult {
  status: SignalStatus | null;
  online: boolean;
  offsetMs: number;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/**
 * React hook subscribing to /status + .info/serverTimeOffset with 1 s watchdog
 * so online status flips offline automatically after 15 s without requiring new writes.
 */
export function useSignalStatus(options?: { demo?: boolean }): UseSignalStatusResult {
  const demo = options?.demo;
  const [status, setStatus] = useState<SignalStatus | null>(null);
  const [offsetMs, setOffsetMs] = useState<number>(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<number>(0);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setAttempt((a) => a + 1);
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    let receivedFirst = false;

    const unsubOffset = subscribeServerOffset((offset) => {
      setOffsetMs(offset);
    }, { demo });

    const unsubStatus = subscribeStatus(
      (nextStatus) => {
        receivedFirst = true;
        setStatus(nextStatus);
        setLoading(false);
        setError(null);
      },
      (err) => {
        receivedFirst = true;
        setError(err.message || 'Unable to read /status from Realtime Database.');
        setLoading(false);
      },
      { demo }
    );

    const watchdogTimer = setTimeout(() => {
      if (!receivedFirst) {
        setLoading(false);
      }
    }, 5000);

    const tick = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      clearTimeout(watchdogTimer);
      clearInterval(tick);
      unsubOffset();
      unsubStatus();
    };
  }, [demo, attempt]);

  const effectiveOnline = demo ? true : isOnline(status, offsetMs, nowMs);

  return {
    status,
    online: effectiveOnline,
    offsetMs,
    loading,
    error,
    retry,
  };
}

// ============================================================================
// Firestore Sensor Map (settings/sensorMap) with localStorage fallback
// ============================================================================

export function getCachedSensorMap(): SensorLocationMap {
  try {
    const raw = localStorage.getItem(SENSOR_MAP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        1: String(parsed[1] || DEFAULT_SENSOR_MAP[1]),
        2: String(parsed[2] || DEFAULT_SENSOR_MAP[2]),
        3: String(parsed[3] || DEFAULT_SENSOR_MAP[3]),
        4: String(parsed[4] || DEFAULT_SENSOR_MAP[4]),
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_SENSOR_MAP };
}

export function subscribeSensorMap(
  callback: (map: SensorLocationMap) => void
): () => void {
  const cached = getCachedSensorMap();
  callback(cached);

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  try {
    const docRef = doc(db, 'settings', 'sensorMap');
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          const next: SensorLocationMap = {
            1: String(data['1'] || data.sensor1 || DEFAULT_SENSOR_MAP[1]),
            2: String(data['2'] || data.sensor2 || DEFAULT_SENSOR_MAP[2]),
            3: String(data['3'] || data.sensor3 || DEFAULT_SENSOR_MAP[3]),
            4: String(data['4'] || data.sensor4 || DEFAULT_SENSOR_MAP[4]),
          };
          localStorage.setItem(SENSOR_MAP_STORAGE_KEY, JSON.stringify(next));
          callback(next);
        }
      },
      () => {
        // Keep localStorage cache silently on Firestore read error/demo auth
      }
    );
  } catch {
    return () => {};
  }
}

export async function saveSensorMap(map: SensorLocationMap): Promise<void> {
  const clean: SensorLocationMap = {
    1: map[1].trim() || DEFAULT_SENSOR_MAP[1],
    2: map[2].trim() || DEFAULT_SENSOR_MAP[2],
    3: map[3].trim() || DEFAULT_SENSOR_MAP[3],
    4: map[4].trim() || DEFAULT_SENSOR_MAP[4],
  };

  localStorage.setItem(SENSOR_MAP_STORAGE_KEY, JSON.stringify(clean));

  if (isFirebaseConfigured && db && auth?.currentUser) {
    await setDoc(
      doc(db, 'settings', 'sensorMap'),
      {
        1: clean[1],
        2: clean[2],
        3: clean[3],
        4: clean[4],
        updatedAt: Date.now(),
        updatedBy: auth.currentUser.email || auth.currentUser.uid,
      },
      { merge: true }
    );
  }
}
