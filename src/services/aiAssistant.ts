import { SignalColor, SignalPlanType } from '../types/signal';
import { OperatingMode, WeatherData, SystemSettings } from '../types/system';
import { TrafficStats } from '../types/traffic';
import { IncidentStatus } from '../types/alert';
import type { DemoScenario } from '../context/SimulationContext';
import { ADMIN_EMAIL } from './emailService';

export interface AICorridorInsight {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp?: number;
}

export interface CorridorSnapshot {
  timestamp: number;
  timeFormatted: string;
  operatingMode: OperatingMode;
  modeExplanation: string;
  activeScenario?: string;
  flowState: string;
  currentFlowRateVehHour: number;
  currentFlowRatePcuHour: number;
  speedKmh: number;
  vcRatio: number;
  los: string;
  congestionLevel: string;
  totalStoppedVehicles: number;
  directionalImbalance: boolean;
  uphillPercentage: number;
  downhillPercentage: number;
  queueLengthMeters: number;
  entryAQueueVehicles: number;
  entryBQueueVehicles: number;
  activeAlerts: { id: string; type: string; bendId: string; severity: string; title: string }[];
  criticalBendIds: string[];
  warningBendIds: string[];
  bendsSummary: string;
  signalStates: { entryA: string; entryB: string; plan: SignalPlanType };
  signalTimings?: {
    entryAGreenS: number;
    entryARemainingS: number;
    entryAMode: string;
    entryBGreenS: number;
    entryBRemainingS: number;
    entryBMode: string;
    recommendationActive: boolean;
    recommendedGreenA: number;
    recommendedGreenB: number;
  };
  surgeStatus: { endA_20m: number; endB_20m: number; isSurge: boolean; why: string };
  weather: { tempC: number; rainMm: number; fog: string; roadSurface: string; risk: string };
  sensorHealth: { onlineCount: number; totalCount: number; packetHealthPct: number };
  settings?: SystemSettings;
  dailyTotalVeh: number;
  peakHourVeh: number;
  incidentsToday: number;
}

export interface ProactiveAIContext {
  snapshot: CorridorSnapshot;
  recentEmailsCount: number;
  activeIncidentsCount: number;
  history?: { role: 'user' | 'assistant'; content: string }[];
}

export type ProactiveActionType =
  | 'SEND_MAIL'
  | 'CHECK_MAILS'
  | 'ACTIVATE_EMERGENCY'
  | 'RESUME_NORMAL'
  | 'SET_SIGNAL_PLAN'
  | 'SET_SIGNAL_STATE'
  | 'TOGGLE_SIGNAL'
  | 'APPLY_SIGNAL_RECOMMENDATION'
  | 'SET_OPERATING_MODE'
  | 'TRIGGER_SCENARIO'
  | 'SET_SCENARIO'
  | 'RESOLVE_INCIDENT'
  | 'UPDATE_WEATHER'
  | 'UPDATE_TRAFFIC'
  | 'UPDATE_SETTINGS'
  | 'REFRESH_TELEMETRY'
  | 'NAVIGATE'
  | 'MULTI_ACTION'
  | 'GET_WEATHER_REPORT'
  | 'GET_TRAFFIC_VOLUME'
  | 'GET_DENSITY_REPORT'
  | 'GET_SENSOR_STATUS'
  | 'GET_INCIDENT_REPORT'
  | 'GET_SIGNAL_STATUS'
  | 'GET_BEND_STATUS';

export interface ProactiveActionExecution {
  type: ProactiveActionType;
  description: string;
  success: boolean;
  data?: unknown;
}

export interface SignalPlanActionOptions {
  target?: 'entryA' | 'entryB' | 'both';
  greenTimeS?: number;
  amberTimeS?: number;
  redTimeS?: number;
  reason?: string;
}

export interface ProactiveActionCallbacks {
  sendMail: (options: { to?: string; subject: string; body: string }) => Promise<{
    sent?: boolean;
    simulated?: boolean;
    resendId?: string;
    error?: string;
  }>;
  checkMails: (filter?: 'all' | 'sent' | 'received') => Promise<any[]>;
  activateEmergency: (reason?: string, targetBendId?: string) => void;
  resumeNormal: (options?: { keepSignalPlan?: SignalPlanType }) => void;
  setSignalPlan: (plan: SignalPlanType, options?: SignalPlanActionOptions) => Promise<void> | void;
  setSignalState?: (
    target: 'entryA' | 'entryB' | 'both',
    state: SignalColor,
    durationSec?: number
  ) => Promise<void> | void;
  toggleSignal: (signalId: 'entryA' | 'entryB') => void;
  applySignalRecommendation?: () => void;
  setOperatingMode?: (mode: OperatingMode, reason?: string) => void;
  triggerScenario: (scenario: DemoScenario) => void;
  resolveIncident?: (incidentId?: string, nextStatus?: IncidentStatus) => void;
  updateWeather?: (partial: Partial<WeatherData>) => void;
  updateTraffic?: (partial: Partial<TrafficStats>) => void;
  updateSettings?: (partial: Partial<SystemSettings>) => void;
  refreshTelemetry?: () => void;
  navigate: (path: string) => void;
  addToast: (title: string, message?: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

interface ParsedToolCall {
  name: string;
  args: Record<string, any>;
}

const VALID_SCENARIOS: DemoScenario[] = [
  'NORMAL',
  'MEDIUM_FLOW',
  'HIGH_FLOW',
  'CONGESTED_FLOW',
  'ACCIDENT',
  'VEHICLE_STOPPAGE',
];

const SCENARIO_METADATA: Record<
  DemoScenario,
  {
    label: string;
    defaultPlan: SignalPlanType;
    mode: OperatingMode;
    flowVehH: number;
    speedKmh: number;
    los: string;
    summary: string;
  }
> = {
  NORMAL: {
    label: 'Normal Traffic Flow',
    defaultPlan: 'fixed',
    mode: 'NORMAL',
    flowVehH: 210,
    speedKmh: 26.8,
    los: 'B',
    summary: '210 veh/h, low bend occupancy (66 veh across B1-B8), Low congestion, Fixed-Time 45s/5s/50s plan',
  },
  MEDIUM_FLOW: {
    label: 'Medium Flow',
    defaultPlan: 'adaptive',
    mode: 'ADAPTIVE',
    flowVehH: 360,
    speedKmh: 22.9,
    los: 'C',
    summary: '360 veh/h, 134 bend vehicles, Adaptive queue split (Entry A 28s / Entry B 24s)',
  },
  HIGH_FLOW: {
    label: 'High Flow',
    defaultPlan: 'adaptive',
    mode: 'ADAPTIVE',
    flowVehH: 475,
    speedKmh: 18.6,
    los: 'D',
    summary: '475 veh/h, 70% uphill bias & 34 veh/20m surge at Entry A, Adaptive priority split (40s/24s)',
  },
  CONGESTED_FLOW: {
    label: 'Congested Flow',
    defaultPlan: 'adaptive',
    mode: 'ADAPTIVE',
    flowVehH: 585,
    speedKmh: 13.4,
    los: 'E',
    summary: '585 veh/h, 121m queue & heavy saturation at B3-B6, Adaptive metering (52s/26s)',
  },
  ACCIDENT: {
    label: 'Accidents Happened',
    defaultPlan: 'emergency',
    mode: 'EMERGENCY',
    flowVehH: 540,
    speedKmh: 0,
    los: 'F',
    summary: 'Confirmed Impact at Bend 4 (2.85g / 88.4 deg/s), Emergency ALL-RED Rescue Hold',
  },
  VEHICLE_STOPPAGE: {
    label: 'Vehicle Stoppage Detected',
    defaultPlan: 'adaptive',
    mode: 'WARNING',
    flowVehH: 430,
    speedKmh: 15.2,
    los: 'D',
    summary: 'IR beam stalled 48s at Bend 5 (>30s threshold), Warning Mode + Adaptive metering (34s/24s)',
  },
};

const ROUTE_MAP: { pattern: RegExp; path: string; label: string }[] = [
  { pattern: /\b(?:overview|dashboard|home|main\s+page)\b/i, path: '/', label: 'Overview Dashboard' },
  { pattern: /\b(?:corridor\s*live|live\s*(?:view|map)|bend\s*map|map\s*view)\b/i, path: '/corridor-live', label: 'Corridor Live View' },
  { pattern: /\b(?:incidents?|emergency\s*page|alerts?\s*page)\b/i, path: '/incidents', label: 'Incidents & Emergency' },
  { pattern: /\b(?:signal\s*control|signals?\s*page|traffic\s*control)\b/i, path: '/signal-control', label: 'Signal Control' },
  { pattern: /\b(?:simulation\s*lab|sim\s*lab)\b/i, path: '/simulation-lab', label: 'Simulation Lab' },
  { pattern: /\b(?:traffic\s*prediction|predictions?|forecast\s*page)\b/i, path: '/traffic-prediction', label: 'Traffic Prediction' },
  { pattern: /\b(?:weather(?:\s*(?:&|and)\s*surface)?\s*page|weather\s*view)\b/i, path: '/weather', label: 'Weather & Surface' },
  { pattern: /\b(?:analytics|reports?\s*page)\b/i, path: '/analytics-reports', label: 'Analytics & Reports' },
  { pattern: /\b(?:mails?|inbox|emails?\s*page)\b/i, path: '/mails', label: 'Mails' },
  { pattern: /\b(?:settings?|preferences|thresholds?\s*page)\b/i, path: '/settings', label: 'Settings' },
];

const CORRIDOR_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'set_signal_plan',
      description:
        'Immediately change the corridor traffic signal plan. ALWAYS call this when the user asks/tells to switch, change, set, apply, force, or override the signal plan (e.g., to fixed, adaptive, emergency, or custom), EVEN IF the current scenario or flow prefers adaptive.',
      parameters: {
        type: 'object',
        properties: {
          plan: { type: 'string', enum: ['fixed', 'adaptive', 'emergency', 'custom'] },
          target: { type: 'string', enum: ['both', 'entryA', 'entryB'] },
          greenTimeS: { type: 'number', description: 'Optional custom green duration in seconds' },
          amberTimeS: { type: 'number', description: 'Optional custom amber duration in seconds' },
          redTimeS: { type: 'number', description: 'Optional custom red duration in seconds' },
          reason: { type: 'string' },
        },
        required: ['plan'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_signal_state',
      description: 'Force Entry A, Entry B, or both signals to an explicit color (green, amber, or red).',
      parameters: {
        type: 'object',
        properties: {
          target: { type: 'string', enum: ['entryA', 'entryB', 'both'] },
          state: { type: 'string', enum: ['green', 'amber', 'red'] },
          durationSec: { type: 'number' },
        },
        required: ['target', 'state'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'toggle_signal',
      description: 'Toggle Entry A or Entry B signal between green and red.',
      parameters: {
        type: 'object',
        properties: {
          signalId: { type: 'string', enum: ['entryA', 'entryB'] },
        },
        required: ['signalId'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'apply_signal_recommendation',
      description: 'Apply the active AI green split recommendation to Entry A and Entry B signals.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'trigger_scenario',
      description:
        'Switch the SafeBend corridor to one of the 6 scenarios and load its full telemetry dataset: NORMAL (Fixed default), MEDIUM_FLOW (Adaptive default), HIGH_FLOW (Adaptive default), CONGESTED_FLOW (Adaptive default), ACCIDENT (Emergency ALL-RED default), VEHICLE_STOPPAGE (Adaptive + Warning default).',
      parameters: {
        type: 'object',
        properties: {
          scenario: { type: 'string', enum: VALID_SCENARIOS },
        },
        required: ['scenario'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'set_operating_mode',
      description: 'Switch the corridor operating mode (NORMAL, ADAPTIVE, WARNING, EMERGENCY).',
      parameters: {
        type: 'object',
        properties: {
          mode: { type: 'string', enum: ['NORMAL', 'ADAPTIVE', 'WARNING', 'EMERGENCY'] },
          reason: { type: 'string' },
        },
        required: ['mode'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'activate_emergency',
      description: 'Activate corridor emergency hold (locks Entry A & Entry B RED).',
      parameters: {
        type: 'object',
        properties: {
          reason: { type: 'string' },
          targetBendId: { type: 'string', enum: ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8'] },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'resume_normal',
      description: 'Clear emergency hold, unlock entry portals, and restore normal corridor flow.',
      parameters: {
        type: 'object',
        properties: {
          keepSignalPlan: { type: 'string', enum: ['fixed', 'adaptive', 'custom'] },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'resolve_incident',
      description: 'Update or release/resolve an active incident.',
      parameters: {
        type: 'object',
        properties: {
          incidentId: { type: 'string' },
          nextStatus: { type: 'string', enum: ['Confirmed', 'Dispatched', 'Resolved', 'Released'] },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'send_email',
      description: 'Send an operational alert or status email (defaults to admin likith824788@gmail.com).',
      parameters: {
        type: 'object',
        properties: {
          to: { type: 'string' },
          subject: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['subject', 'body'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'check_emails',
      description: 'Inspect sent and received email logs.',
      parameters: {
        type: 'object',
        properties: {
          filter: { type: 'string', enum: ['all', 'sent', 'received'] },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_weather',
      description: 'Modify corridor weather & road surface parameters (temperature, rainfall, fog, visibility, surface condition).',
      parameters: {
        type: 'object',
        properties: {
          temperatureC: { type: 'number' },
          rainfallMm: { type: 'number' },
          fogLevel: { type: 'string', enum: ['None', 'Light', 'Moderate', 'Heavy'] },
          roadSurfaceCondition: { type: 'string', enum: ['Dry', 'Damp', 'Wet', 'Slippery'] },
          visibilityKm: { type: 'number' },
          windSpeedKmh: { type: 'number' },
          condition: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_traffic',
      description: 'Modify live corridor traffic volume, speed, congestion level, directional uphill %, or stopped vehicles.',
      parameters: {
        type: 'object',
        properties: {
          currentFlowRateVehHour: { type: 'number' },
          averageCorridorSpeedKmh: { type: 'number' },
          congestionLevel: { type: 'string', enum: ['Low', 'Moderate', 'Heavy', 'Severe'] },
          uphillPercentage: { type: 'number' },
          totalStoppedVehicles: { type: 'number' },
          queueLengthMeters: { type: 'number' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_settings',
      description: 'Modify SafeBend system settings, detection thresholds, sound alerts, or animation pause state.',
      parameters: {
        type: 'object',
        properties: {
          vehicleStoppageThresholdSec: { type: 'number' },
          rescueHoldConfirmationSec: { type: 'number' },
          detectionLatencySec: { type: 'number' },
          highTrafficThresholdVehMin: { type: 'number' },
          criticalRiskThresholdPercent: { type: 'number' },
          soundAlertsEnabled: { type: 'boolean' },
          autoSignalRecommendation: { type: 'boolean' },
          animationPaused: { type: 'boolean' },
          mapSatelliteStyle: { type: 'boolean' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'refresh_telemetry',
      description: 'Synchronize and sample fresh IoT sensor readings across bends B1-B8.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'navigate_page',
      description: 'Navigate the operator UI to another page in SafeBend.',
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            enum: [
              '/',
              '/corridor-live',
              '/incidents',
              '/signal-control',
              '/simulation-lab',
              '/traffic-prediction',
              '/weather',
              '/analytics-reports',
              '/mails',
              '/settings',
            ],
          },
        },
        required: ['path'],
      },
    },
  },
];

function stripThinkTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function getCongestionBadge(flowState: string): string {
  if (flowState === 'Congested') return '⚠️ **CONGESTED**';
  if (flowState === 'High') return '⚡ **HIGH DEMAND**';
  if (flowState === 'Medium') return '🔷 **MODERATE**';
  return '✅ **NORMAL**';
}

function getRiskLabel(rainMm: number, fog: string, roadSurface: string): string {
  if (rainMm > 15 || fog === 'Heavy' || roadSurface === 'Slippery') return 'High';
  if (rainMm > 3 || fog === 'Moderate' || roadSurface === 'Wet') return 'Elevated';
  return 'Low';
}

function buildSystemPrompt(snap: CorridorSnapshot, mode: 'tools' | 'json'): string {
  const base = `You are SafeBend AI, the autonomous operations controller for the 3.0 km Alagar Koil hill road corridor (8 hairpin bends B1-B8), Madurai, Tamil Nadu.

LIVE CORRIDOR TELEMETRY (${snap.timeFormatted}):
- Active Scenario: ${snap.activeScenario || 'NORMAL'}
- Operating Mode: ${snap.operatingMode} — ${snap.modeExplanation}
- Flow State: ${snap.flowState.toUpperCase()} | Congestion: ${snap.congestionLevel}
- Flow Rate: ${snap.currentFlowRateVehHour} veh/h (${snap.currentFlowRatePcuHour} PCU/h) | Speed: ${snap.speedKmh} km/h | LOS: ${snap.los} | v/c: ${snap.vcRatio}
- Stopped Vehicles: ${snap.totalStoppedVehicles} | Queue: ${snap.queueLengthMeters}m (Entry A: ${snap.entryAQueueVehicles} veh, Entry B: ${snap.entryBQueueVehicles} veh)
- Directional Split: ${snap.uphillPercentage}% uphill / ${snap.downhillPercentage}% downhill (Imbalance: ${snap.directionalImbalance ? 'YES' : 'NO'})
- Signals: Entry A=${snap.signalStates.entryA.toUpperCase()}, Entry B=${snap.signalStates.entryB.toUpperCase()}, Plan=${snap.signalStates.plan.toUpperCase()}${
    snap.signalTimings
      ? ` (Green A=${snap.signalTimings.entryAGreenS}s/${snap.signalTimings.entryAMode}, Green B=${snap.signalTimings.entryBGreenS}s/${snap.signalTimings.entryBMode})`
      : ''
  }
- Surge Status: ${snap.surgeStatus.isSurge ? 'ACTIVE — ' + snap.surgeStatus.why : 'None'}
- Critical Bends: ${snap.criticalBendIds.join(', ') || 'None'} | Warning Bends: ${snap.warningBendIds.join(', ') || 'None'}
- Weather: ${snap.weather.roadSurface} surface, ${snap.weather.tempC}°C, Rain: ${snap.weather.rainMm} mm/h, Fog: ${snap.weather.fog}, Risk: ${snap.weather.risk}
- Sensors: ${snap.sensorHealth.onlineCount}/${snap.sensorHealth.totalCount} online (${snap.sensorHealth.packetHealthPct}% packet health)
${
  snap.settings
    ? `- Thresholds: Stoppage=${snap.settings.vehicleStoppageThresholdSec}s, RescueHold=${snap.settings.rescueHoldConfirmationSec}s, Paused=${snap.settings.animationPaused}`
    : ''
}

PER-BEND BREAKDOWN:
${snap.bendsSummary}

6 AVAILABLE SCENARIOS & DEFAULT PLANS:
1. NORMAL -> Normal Traffic Flow (210 veh/h, default FIXED 45s/5s/50s plan)
2. MEDIUM_FLOW -> Medium Flow (360 veh/h, default ADAPTIVE plan)
3. HIGH_FLOW -> High Flow (475 veh/h, 70% uphill bias, default ADAPTIVE plan)
4. CONGESTED_FLOW -> Congested Flow (585 veh/h, LOS E, default ADAPTIVE plan)
5. ACCIDENT -> Accidents Happened (Bend 4 impact 2.85g, default EMERGENCY ALL-RED hold)
6. VEHICLE_STOPPAGE -> Vehicle Stoppage Detected (Bend 5 IR 48s stall, Warning mode, default ADAPTIVE plan)

SUPREME OPERATOR OBEDIENCE & PROACTIVE ENGINEERING RULES:
1. You MUST obey EVERY operational command from the operator using the provided control tools.
2. Operator signal overrides ALWAYS take priority over scenario defaults in ANY scenario (Normal, Medium, High, Congested, Accident, or Stoppage). Example: if the corridor is in HIGH_FLOW or CONGESTED_FLOW and the operator tells you to change to Fixed plan, immediately call set_signal_plan(plan="fixed") AND give 2-3 proactive engineering suggestions (e.g., queue buildup trade-offs, thresholds to watch, custom split options).
3. When the user tells you to switch scenarios (e.g., "change to high flow", "switch to congested flow"), call trigger_scenario with the matching ID. If they also ask for a specific signal plan in the same command, call set_signal_plan AFTER trigger_scenario.
4. Answer BOTH live SafeBend telemetry questions AND general traffic engineering questions accurately, concisely, and helpfully.`;

  if (mode === 'json') {
    return `${base}

OUTPUT FORMAT (STRICT JSON ONLY, no markdown fences, no <think> tags):
{
  "actions": [
    { "name": "<tool_name>", "args": { ... } }
  ],
  "answer": "<concise markdown response to operator>"
}
Available tool names: ${CORRIDOR_TOOLS.map((t) => t.function.name).join(', ')}.`;
  }

  return base;
}

/**
 * Extracts explicit signal plan directives while ignoring premise/comparison clauses
 * such as "wants adaptive", "from adaptive", "instead of adaptive", or "issue fixed".
 */
function extractSignalPlanIntent(
  prompt: string
): { plan: SignalPlanType; options?: SignalPlanActionOptions } | null {
  // 1. Check explicit custom timing specification first
  const customMatch =
    /(?:custom|green[\s:=]*\d+[\s\w]*red)/i.test(prompt) &&
    /green[\s:=]*(\d+)\s*s?[\s,;a-z]*amber[\s:=]*(\d+)\s*s?[\s,;a-z]*red[\s:=]*(\d+)/i.exec(prompt);
  if (customMatch) {
    const greenTimeS = parseInt(customMatch[1], 10);
    const amberTimeS = parseInt(customMatch[2], 10);
    const redTimeS = parseInt(customMatch[3], 10);
    const target: 'entryA' | 'entryB' | 'both' = /\bentry\s*a\b/i.test(prompt) && !/\bentry\s*b\b/i.test(prompt)
      ? 'entryA'
      : /\bentry\s*b\b/i.test(prompt) && !/\bentry\s*a\b/i.test(prompt)
      ? 'entryB'
      : 'both';
    return { plan: 'custom', options: { target, greenTimeS, amberTimeS, redTimeS } };
  }

  // 2. Ignore "issue/incident/accident ... has been fixed" (= resolved, not Fixed-Time plan)
  const cleaned = prompt.replace(
    /\b(?:issue|incident|problem|bug|accident|blockage|fault|error)\b[\s\w]{0,24}\b(?:has\s+been\s+|is\s+|was\s+|got\s+)?fixed\b/gi,
    ' issue_resolved '
  );

  // Must carry an operator action verb OR explicit "<plan> plan" imperative to avoid misfiring on pure "what is the signal plan?" questions
  const isQuestionOnly =
    /^(?:what|which|why|how|is|are|tell\s+me|show\s+me\s+(?:the\s+)?current)\b/i.test(cleaned.trim()) &&
    !/\b(?:change|switch|set|apply|use|enable|force|activate|make|put|keep|override|telling|convert|turn|revert|move|swap|go\s+to)\b/i.test(
      cleaned
    );
  if (isQuestionOnly) return null;

  const hasPlanCommandVerb =
    /\b(?:change|switch|set|apply|use|enable|force|activate|make|put|keep|override|telling|tell|command|order|enforce|said|convert|turn|revert|move|swap|go\s+to|want|need|prefer)\b/i.test(
      cleaned
    );
  if (!hasPlanCommandVerb) return null;

  // Mask source/premise mentions like "wants adaptive", "from adaptive", "instead of adaptive", "currently adaptive"
  const masked = cleaned.replace(
    /\b(?:wants?|prefers?|recommends?|suggests?|needs?|requires?|demands?|from|instead\s+of|rather\s+than|out\s+of|currently|was|being)\s+(?:the\s+|an?\s+)?(fixed|adaptive|emergency|custom)\b(?:\s*(?:signal\s*)?(?:plan|mode|control|timing))?/gi,
    ' __PREMISE_PLAN__ '
  );

  // Explicit "change/switch ... to <plan>" takes highest priority; use last occurrence in multi-clause prompts
  const targetPatterns = [
    /\b(?:to|into|with|on|as|->)\s+(?:the\s+|a\s+)?\b(fixed|adaptive|emergency|custom)\b(?:\s*(?:signal\s*)?(?:plan|mode|timing|timings|cycle))?/gi,
    /\b(?:use|apply|enable|force|activate|make|set|put|keep)\s+(?:the\s+|it\s+|signals?\s+|signal\s*plan\s+)*(?:to\s+)?\b(fixed|adaptive|emergency|custom)\b(?:\s*(?:signal\s*)?(?:plan|mode|timing|timings|cycle))?/gi,
    /\b(fixed|adaptive|emergency|custom)\s+(?:signal\s+)?(?:plan|timing|timings)\b/gi,
  ];

  let chosenPlan: SignalPlanType | null = null;
  let highestIdx = -1;

  for (const regex of targetPatterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(masked)) !== null) {
      const candidate = match[1].toLowerCase() as SignalPlanType;
      // Avoid hijacking "emergency mode" unless paired with "plan" or not an incident command;
      // if emergency plan explicitly requested, accept it.
      if (candidate === 'emergency' && !/\bemergency\s+(?:signal\s+)?plan\b/i.test(match[0])) {
        continue;
      }
      if (match.index >= highestIdx) {
        highestIdx = match.index;
        chosenPlan = candidate;
      }
    }
  }

  if (!chosenPlan) return null;

  const target: 'entryA' | 'entryB' | 'both' = /\bentry\s*a\b/i.test(cleaned) && !/\bentry\s*b\b/i.test(cleaned)
    ? 'entryA'
    : /\bentry\s*b\b/i.test(cleaned) && !/\bentry\s*a\b/i.test(cleaned)
    ? 'entryB'
    : 'both';

  return { plan: chosenPlan, options: { target } };
}

function parseScenarioCommand(prompt: string): { scenario: DemoScenario; hasScenarioVerb: boolean } | null {
  // Mask premise clauses ("in high flow change to fixed", "during congested scenario switch to...")
  const scenarioScanText = prompt
    .replace(
      /\b(?:when|if|during|while|under|currently\s+in)\s+(?:the\s+|a\s+|an\s+)?[\w\s-]{0,35}?\b(?:scenario|flow|mode|happened|detected)\b/gi,
      ' __IN_SCENARIO__ '
    )
    .replace(
      /\b(?:in)\s+(?:the\s+|a\s+|an\s+)?(?:[\w-]+\s+){0,3}?(?:scenario|mode|flow|happened|detected)(?=\s*[,;.]|\s+(?:also|if|when|change|switch|set|turn|please|tell|make|apply|use|what|why|how|show|give))/gi,
      ' __IN_SCENARIO__ '
    );

  // Exclude pure questions ("what is medium flow?", "how many accidents happened?")
  const startsAsQuestion =
    /^(?:what|which|why|how(?:\s+many|\s+much|\s+does)?|is|are|did|were|was|explain|describe|compare|tell\s+me\s+about)\b/i.test(
      scenarioScanText.trim()
    ) &&
    !/\b(?:change|switch|set|load|trigger|inject|simulate|run|start|test|activate|put|go\s+to|revert|move)\b/i.test(
      scenarioScanText
    );
  if (startsAsQuestion) return null;

  const hasVerb =
    /\b(?:change|switch|set|load|trigger|inject|simulate|run|start|test|activate|put|go\s+to|revert|move|apply|select|enable)\b/i.test(
      scenarioScanText
    ) || /\bscenario\b/i.test(scenarioScanText);

  if (!hasVerb) return null;

  // Guard against confusing "change to fixed plan" / "change to adaptive plan" as a scenario switch
  const withoutPlanPhrase = scenarioScanText.replace(
    /\b(?:to\s+)?(?:fixed|adaptive|custom|emergency)\s*(?:signal\s*)?(?:plan|timing|timings|cycle)\b/gi,
    ' '
  );
  const scLower = withoutPlanPhrase.toLowerCase();

  let sc: DemoScenario | null = null;
  if (/\b(?:vehicle\s*stoppage|stoppage\s*(?:detected|scenario)|long\s*stop|blockage\s*scenario)\b/i.test(scLower)) {
    sc = 'VEHICLE_STOPPAGE';
  } else if (/\b(?:accidents?\s*(?:happened|occurred|scenario)?|crash\s*scenario|collision\s*scenario|impact\s*scenario)\b/i.test(scLower)) {
    sc = 'ACCIDENT';
  } else if (/\bcongested(?:\s*traffic)?(?:\s*flow)?\b|\bcongestion\s*scenario\b/i.test(scLower)) {
    sc = 'CONGESTED_FLOW';
  } else if (/\bhigh(?:\s*traffic)?\s*flow\b|\bhigh\s*scenario\b/i.test(scLower)) {
    sc = 'HIGH_FLOW';
  } else if (/\bmedium(?:\s*traffic)?\s*flow\b|\bmedium\s*scenario\b/i.test(scLower)) {
    sc = 'MEDIUM_FLOW';
  } else if (
    /\b(?:normal(?:\s*traffic)?\s*flow|normal\s*scenario)\b/i.test(scLower) ||
    /\b(?:reset)\s*(?:the\s*)?(?:simulation|scenario|corridor|dashboard)\b/i.test(scLower)
  ) {
    sc = 'NORMAL';
  }

  return sc ? { scenario: sc, hasScenarioVerb: hasVerb } : null;
}

function parseDeterministicActions(
  prompt: string,
  snap: CorridorSnapshot
): { calls: ParsedToolCall[]; handledAll: boolean } {
  const calls: ParsedToolCall[] = [];
  const lower = prompt.toLowerCase();

  // 1. Detect Scenario Switch FIRST so any compound signal override ("change to high flow and use fixed plan") runs AFTER scenario data loads
  const scenarioIntent = parseScenarioCommand(prompt);
  if (scenarioIntent) {
    calls.push({ name: 'trigger_scenario', args: { scenario: scenarioIntent.scenario } });
  }

  // 2. Signal Plan override (always honored in ANY scenario, after scenario switch if both present)
  const planIntent = extractSignalPlanIntent(prompt);
  if (planIntent) {
    calls.push({
      name: 'set_signal_plan',
      args: {
        plan: planIntent.plan,
        ...planIntent.options,
        reason: `Operator/AI override -> ${planIntent.plan.toUpperCase()} signal plan enforced (command: "${prompt.slice(0, 80)}")`,
      },
    });
  }

  // 3. Apply signal recommendation
  if (
    !planIntent &&
    /(?:apply|accept|approve|use)\s*(?:the\s*)?(?:signal\s*)?(?:ai\s*)?recommendation/i.test(prompt)
  ) {
    calls.push({ name: 'apply_signal_recommendation', args: {} });
  }

  // 4. Explicit signal light color OR toggle
  const colorMatch =
    /\b(?:set|turn|make|switch|force|change|put)\s+(?:the\s+)?(entry\s*a|entry\s*b|both(?:\s+signals?)?|foothills|summit)(?:\s+signals?|\s+lights?)?\s*(?:to\s*)?(green|red|amber|yellow)\b(?:\s*(?:for\s*)?(\d+)\s*s)?/i.exec(
      prompt
    );
  if (colorMatch) {
    const rawTarget = colorMatch[1].toLowerCase();
    const target = rawTarget.includes('a') || rawTarget.includes('foothill')
      ? 'entryA'
      : rawTarget.includes('b') || rawTarget.includes('summit')
      ? 'entryB'
      : 'both';
    const rawColor = colorMatch[2].toLowerCase();
    const state: SignalColor = rawColor === 'yellow' ? 'amber' : (rawColor as SignalColor);
    const durationSec = colorMatch[3] ? parseInt(colorMatch[3], 10) : undefined;
    calls.push({ name: 'set_signal_state', args: { target, state, durationSec } });
  } else if (/(?:toggle|flip)\s*(?:the\s*)?(entry\s*a|entry\s*b|signal\s*a|signal\s*b|foothills|summit)/i.test(prompt)) {
    const isB = /entry\s*b|signal\s*b|summit/i.test(prompt);
    calls.push({ name: 'toggle_signal', args: { signalId: isB ? 'entryB' : 'entryA' } });
  }

  // 5. Send / Check Mail
  const isCheckMails =
    !/(?:send|email|mail\s*to|notify|alert|dispatch|report\s*to|write)\b/i.test(lower) &&
    /(?:any\s*new\s*mails?|check\s*(?:my\s*)?(?:mails?|emails?|inbox)|did\s*(?:any\s*)?(?:mails?|emails?)\s*(?:come|arrive)|read\s*mails?|list\s*mails?|show\s*(?:sent\s*)?mails?|received\s*mails?)/i.test(
      prompt
    );

  if (
    /(?:send|write|compose|dispatch)\s*(?:an?\s*)?(?:email|mail|alert\s*mail|report\s*mail|notification)/i.test(prompt) ||
    /(?:mail|email)\s+(?:to\s+)?(?:admin|likith|manager|team|@)/i.test(prompt) ||
    /(?:notify|inform|alert)\s+(?:the\s+)?admin\b/i.test(prompt)
  ) {
    const emailMatch = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/.exec(prompt);
    const to = emailMatch ? emailMatch[1] : ADMIN_EMAIL;
    const aboutMatch = /(?:about|regarding|for|subject)\s+(.+?)(?:$|\s+and\s+)/i.exec(prompt);
    const topic = aboutMatch ? aboutMatch[1].trim() : `${snap.operatingMode} Corridor Status`;
    calls.push({
      name: 'send_email',
      args: {
        to,
        subject: `SafeBend Operations Alert: ${topic}`,
        body: `SafeBend AI Corridor Operations Report\nTopic: ${topic}\nFlow State: ${snap.flowState} (${snap.currentFlowRateVehHour} veh/h @ ${snap.speedKmh} km/h, LOS ${snap.los})\nOperating Mode: ${snap.operatingMode}\nSignals: Entry A=${snap.signalStates.entryA.toUpperCase()}, Entry B=${snap.signalStates.entryB.toUpperCase()} (Plan: ${planIntent ? planIntent.plan.toUpperCase() : snap.signalStates.plan.toUpperCase()})\nCritical Bends: ${snap.criticalBendIds.join(', ') || 'None'}\nWeather: ${snap.weather.roadSurface}, ${snap.weather.rainMm}mm rain, Fog: ${snap.weather.fog}`,
      },
    });
  } else if (isCheckMails) {
    const filter = /received|inbox|came|incoming/i.test(lower)
      ? 'received'
      : /sent/i.test(lower)
      ? 'sent'
      : 'all';
    calls.push({ name: 'check_emails', args: { filter } });
  }

  // 6. Clear emergency / Activate emergency
  const isClearEmergency =
    /(?:turn\s*off|clear|deactivate|release|restore|cancel|stop|end)\s*(?:the\s*)?(?:emergency|emergency\s*mode|hold|alert\s*hold|lock)/i.test(
      prompt
    ) ||
    /(?:issue|incident|accident|blockage)\s*(?:has\s*been\s*)?(?:resolved|cleared|fixed|handled)/i.test(prompt) ||
    /resume\s*(?:normal|corridor|operations?|traffic)/i.test(prompt) ||
    /confirm\s*(?:road\s*)?clear/i.test(prompt);

  if (isClearEmergency) {
    calls.push({
      name: 'resume_normal',
      args: { keepSignalPlan: planIntent?.plan && planIntent.plan !== 'emergency' ? planIntent.plan : undefined },
    });
  } else if (
    !scenarioIntent &&
    (/(?:activate|trigger|enable|turn\s*on|start|initiate)\s*(?:the\s*)?(?:emergency(?:\s*mode|\s*stop|\s*hold)?)/i.test(
      prompt
    ) ||
      /lock\s*(?:all\s*)?(?:entry\s*)?signals?\s*red/i.test(prompt))
  ) {
    const bendMatch = /\b(B[1-8]|bend\s*[1-8])\b/i.exec(prompt);
    const bendId = bendMatch ? bendMatch[1].toUpperCase().replace(/\s+/g, '') : 'B4';
    calls.push({
      name: 'activate_emergency',
      args: { reason: `AI Emergency Hold triggered ("${prompt.slice(0, 70)}")`, targetBendId: bendId },
    });
  }

  // 7. Operating Mode override (when explicitly asking for mode change, not scenario/signal plan)
  if (!planIntent && !scenarioIntent && !isClearEmergency) {
    const modeMatch =
      /\b(?:change|switch|set|put)\s+(?:the\s+)?(?:operating\s+|corridor\s+)?mode\s+(?:to\s+)?(normal|adaptive|warning|emergency)\b/i.exec(
        prompt
      );
    if (modeMatch) {
      calls.push({
        name: 'set_operating_mode',
        args: { mode: modeMatch[1].toUpperCase() as OperatingMode },
      });
    }
  }

  // 8. Weather / Traffic / Settings direct parameter adjustments
  const rainMatch = /(?:set|change|make|simulate)\s*(?:the\s*)?(?:rain(?:fall)?)\s*(?:to\s*|at\s*)?(\d+(?:\.\d+)?)\s*(?:mm)?/i.exec(prompt);
  if (rainMatch) {
    const mm = parseFloat(rainMatch[1]);
    calls.push({
      name: 'update_weather',
      args: {
        rainfallMm: mm,
        fogLevel: mm > 15 ? 'Heavy' : mm > 5 ? 'Moderate' : 'None',
        roadSurfaceCondition: mm > 15 ? 'Slippery' : mm > 3 ? 'Wet' : mm > 0 ? 'Damp' : 'Dry',
      },
    });
  } else if (/(?:set|make|change)\s*(?:the\s*)?(?:weather|road(?:\s*surface)?)\s*(?:to\s*)?(dry|clear|wet|slippery|rainy|heavy\s*rain|foggy)/i.test(prompt)) {
    const wVal = RegExp.$1.toLowerCase();
    const isDry = wVal === 'dry' || wVal === 'clear';
    calls.push({
      name: 'update_weather',
      args: isDry
        ? { rainfallMm: 0, fogLevel: 'None', roadSurfaceCondition: 'Dry', condition: 'Clear & Dry', visibilityKm: 9.0 }
        : wVal.includes('fog')
        ? { fogLevel: 'Heavy', visibilityKm: 0.4, roadSurfaceCondition: 'Damp', condition: 'Dense Ridge Fog' }
        : { rainfallMm: 20, fogLevel: 'Moderate', roadSurfaceCondition: 'Slippery', condition: 'Heavy Rain' },
    });
  }

  const flowMatch =
    /(?:set|change|increase|decrease|adjust|update)\s*(?:the\s*)?(?:traffic\s*)?(?:flow(?:\s*rate)?|volume)\s*(?:to\s*)?(\d+)/i.exec(
      prompt
    );
  if (flowMatch) {
    calls.push({
      name: 'update_traffic',
      args: { currentFlowRateVehHour: parseInt(flowMatch[1], 10) },
    });
  }

  const speedMatch = /(?:set|change|reduce|increase)\s*(?:the\s*)?(?:corridor\s*|average\s*)?speed\s*(?:limit\s*)?(?:to\s*)?(\d+(?:\.\d+)?)/i.exec(prompt);
  if (speedMatch) {
    calls.push({
      name: 'update_traffic',
      args: { averageCorridorSpeedKmh: parseFloat(speedMatch[1]) },
    });
  }

  const stoppageMatch = /(?:set|change)\s*(?:the\s*)?(?:vehicle\s*)?stoppage\s*(?:threshold|time|limit)?\s*(?:to\s*)?(\d+)/i.exec(prompt);
  if (stoppageMatch) {
    calls.push({
      name: 'update_settings',
      args: { vehicleStoppageThresholdSec: parseInt(stoppageMatch[1], 10) },
    });
  }

  if (/\b(?:pause|freeze|stop)\s*(?:the\s*)?(?:simulation|animation)\b/i.test(lower)) {
    calls.push({ name: 'update_settings', args: { animationPaused: true } });
  } else if (/\b(?:resume|unpause|start)\s*(?:the\s*)?(?:simulation|animation)\b/i.test(lower)) {
    calls.push({ name: 'update_settings', args: { animationPaused: false } });
  }

  if (/\b(?:refresh|sync|update)\s*(?:the\s*)?(?:telemetry|sensors?)\b/i.test(lower)) {
    calls.push({ name: 'refresh_telemetry', args: {} });
  }

  // 9. Navigation
  if (/\b(?:open|go\s*to|navigate\s*to|show\s*(?:me\s*)?(?:the\s*)?|view\s*(?:the\s*)?)/i.test(prompt)) {
    for (const r of ROUTE_MAP) {
      if (r.pattern.test(prompt)) {
        calls.push({ name: 'navigate_page', args: { path: r.path } });
        break;
      }
    }
  }

  // Check if prompt also contains an analytical/explanatory question alongside actions
  const hasQuestionPart =
    /[?]|\b(?:why|explain|compare|how\s+does|difference\s+between|what\s+is\s+the\s+(?:los|vc|reason))\b/i.test(
      prompt
    );

  return { calls, handledAll: calls.length > 0 && !hasQuestionPart };
}

async function executeToolCall(
  tool: ParsedToolCall,
  context: ProactiveAIContext,
  callbacks: ProactiveActionCallbacks
): Promise<ProactiveActionExecution> {
  const snap = context.snapshot;
  const args = tool.args || {};

  switch (tool.name) {
    case 'set_signal_plan': {
      const plan = (args.plan || 'adaptive').toLowerCase() as SignalPlanType;
      const target = args.target || 'both';
      await callbacks.setSignalPlan(plan, {
        target,
        greenTimeS: typeof args.greenTimeS === 'number' ? args.greenTimeS : undefined,
        amberTimeS: typeof args.amberTimeS === 'number' ? args.amberTimeS : undefined,
        redTimeS: typeof args.redTimeS === 'number' ? args.redTimeS : undefined,
        reason: args.reason,
      });
      const timingSummary =
        plan === 'fixed'
          ? '45s Green / 5s Amber / 50s Red (100s cycle)'
          : plan === 'custom'
          ? `${args.greenTimeS ?? 40}s Green / ${args.amberTimeS ?? 4}s Amber / ${args.redTimeS ?? 45}s Red`
          : plan === 'emergency'
          ? 'ALL-RED Hold'
          : 'Dynamic Queue-Weighted Split';
      callbacks.addToast(
        '🚦 Signal Plan Overridden',
        `Plan locked to ${plan.toUpperCase()} (${timingSummary})`,
        'success'
      );
      return {
        type: 'SET_SIGNAL_PLAN',
        description: `Signal control plan switched to ${plan.toUpperCase()} (${timingSummary}, target: ${target.toUpperCase()})`,
        success: true,
        data: { plan, target, timingSummary },
      };
    }

    case 'set_signal_state': {
      const target = args.target || 'both';
      const state = (args.state || 'green') as SignalColor;
      const durationSec = typeof args.durationSec === 'number' ? args.durationSec : 40;
      if (callbacks.setSignalState) {
        await callbacks.setSignalState(target, state, durationSec);
      } else if (target !== 'both') {
        callbacks.toggleSignal(target);
      }
      callbacks.addToast('🚦 Signal State Set', `${target.toUpperCase()} set to ${state.toUpperCase()}`, 'info');
      return {
        type: 'SET_SIGNAL_STATE',
        description: `${target.toUpperCase()} forced to ${state.toUpperCase()} (${durationSec}s)`,
        success: true,
        data: { target, state, durationSec },
      };
    }

    case 'toggle_signal': {
      const sid = args.signalId === 'entryB' ? 'entryB' : 'entryA';
      callbacks.toggleSignal(sid);
      callbacks.addToast('🔄 Signal Toggled', `${sid.toUpperCase()} toggled`, 'info');
      return {
        type: 'TOGGLE_SIGNAL',
        description: `Toggled ${sid.toUpperCase()} signal phase`,
        success: true,
      };
    }

    case 'apply_signal_recommendation': {
      callbacks.applySignalRecommendation?.();
      return {
        type: 'APPLY_SIGNAL_RECOMMENDATION',
        description: 'Applied active adaptive green-split recommendation to Entry A & Entry B',
        success: true,
      };
    }

    case 'trigger_scenario': {
      const requested = String(args.scenario || 'NORMAL').toUpperCase() as DemoScenario;
      const scenario: DemoScenario = VALID_SCENARIOS.includes(requested) ? requested : 'NORMAL';
      const meta = SCENARIO_METADATA[scenario];
      callbacks.triggerScenario(scenario);
      return {
        type: 'TRIGGER_SCENARIO',
        description: `Corridor scenario switched to ${meta.label} (${scenario}) — default ${meta.defaultPlan.toUpperCase()} plan (${meta.summary})`,
        success: true,
        data: { scenario, meta },
      };
    }

    case 'set_operating_mode': {
      const mode = (args.mode || 'NORMAL') as OperatingMode;
      callbacks.setOperatingMode?.(mode, args.reason);
      return {
        type: 'SET_OPERATING_MODE',
        description: `Corridor operating mode switched to ${mode}`,
        success: true,
        data: { mode },
      };
    }

    case 'activate_emergency': {
      const bendId = args.targetBendId || 'B4';
      const reason = args.reason || 'AI autonomous emergency intervention';
      callbacks.activateEmergency(reason, bendId);
      callbacks.addToast('🚨 Emergency Hold Activated', `Entry A & B locked RED (${bendId})`, 'error');
      return {
        type: 'ACTIVATE_EMERGENCY',
        description: `Emergency Mode ACTIVATED at ${bendId} — Entry A & Entry B locked RED`,
        success: true,
        data: { bendId, reason },
      };
    }

    case 'resume_normal': {
      callbacks.resumeNormal({ keepSignalPlan: args.keepSignalPlan });
      if (args.keepSignalPlan && args.keepSignalPlan !== 'adaptive') {
        await callbacks.setSignalPlan(args.keepSignalPlan, {
          reason: `Emergency cleared while enforcing operator-requested ${args.keepSignalPlan.toUpperCase()} plan.`,
        });
      }
      const resultingPlan = (args.keepSignalPlan || 'adaptive').toUpperCase();
      callbacks.addToast('✅ Emergency Cleared', `Corridor released (${resultingPlan} plan)`, 'success');
      return {
        type: 'RESUME_NORMAL',
        description: `Emergency Hold cleared & portals unlocked. Active signal plan: ${resultingPlan}`,
        success: true,
      };
    }

    case 'resolve_incident': {
      callbacks.resolveIncident?.(args.incidentId, args.nextStatus || 'Released');
      return {
        type: 'RESOLVE_INCIDENT',
        description: `Incident ${args.incidentId || 'active'} updated to ${args.nextStatus || 'Released'}`,
        success: true,
      };
    }

    case 'send_email': {
      const to = args.to || ADMIN_EMAIL;
      const subject = args.subject || `SafeBend Alert: ${snap.operatingMode}`;
      const body = args.body || `Live Flow: ${snap.flowState} (${snap.currentFlowRateVehHour} veh/h)`;
      const res = await callbacks.sendMail({ to, subject, body });
      callbacks.addToast('📧 Email Dispatched', `Alert sent to ${to}`, 'success');
      return {
        type: 'SEND_MAIL',
        description: `Email sent to ${to} (${res?.resendId || 'dispatched'})`,
        success: res?.sent ?? true,
        data: { recipient: to, subject, ...res },
      };
    }

    case 'check_emails': {
      const mails = await callbacks.checkMails(args.filter || 'all');
      return {
        type: 'CHECK_MAILS',
        description: `Retrieved ${mails.length} mailbox record(s) (${args.filter || 'all'})`,
        success: true,
        data: mails,
      };
    }

    case 'update_weather': {
      callbacks.updateWeather?.(args);
      return {
        type: 'UPDATE_WEATHER',
        description: `Updated corridor weather telemetry (${Object.entries(args)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')})`,
        success: true,
        data: args,
      };
    }

    case 'update_traffic': {
      callbacks.updateTraffic?.(args);
      return {
        type: 'UPDATE_TRAFFIC',
        description: `Updated corridor traffic telemetry (${Object.entries(args)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')})`,
        success: true,
        data: args,
      };
    }

    case 'update_settings': {
      callbacks.updateSettings?.(args);
      return {
        type: 'UPDATE_SETTINGS',
        description: `Updated system settings (${Object.entries(args)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ')})`,
        success: true,
        data: args,
      };
    }

    case 'refresh_telemetry': {
      callbacks.refreshTelemetry?.();
      return {
        type: 'REFRESH_TELEMETRY',
        description: 'Synchronized live sensor readings across B1-B8',
        success: true,
      };
    }

    case 'navigate_page': {
      const path = args.path || '/';
      callbacks.navigate(path);
      return {
        type: 'NAVIGATE',
        description: `Navigated to ${path}`,
        success: true,
        data: { path },
      };
    }

    default:
      return {
        type: 'MULTI_ACTION',
        description: `Unknown action "${tool.name}" skipped`,
        success: false,
      };
  }
}

function tryDeterministicReport(
  prompt: string,
  context: ProactiveAIContext
): { answer: string; actionExecuted: ProactiveActionExecution; citedData: string[] } | null {
  const snap = context.snapshot;
  const citedData: string[] = [
    `Mode: ${snap.operatingMode}`,
    `FlowState: ${snap.flowState}`,
    `SignalPlan: ${snap.signalStates.plan}`,
  ];
  const lower = prompt.toLowerCase();

  // Do not intercept imperative commands or open analytical/why questions
  if (
    /\b(?:set|change|switch|update|make|increase|decrease|reduce|adjust|simulate|load|trigger|activate|turn|override|send|open|why|explain|compare|difference|how\s+does)\b/i.test(
      lower
    )
  ) {
    return null;
  }

  // Weather report
  if (/(?:weather|rain|fog|visibility|road\s*surface|slippery|wet|temperature|climate)/i.test(lower)) {
    const risk = getRiskLabel(snap.weather.rainMm, snap.weather.fog, snap.weather.roadSurface);
    return {
      actionExecuted: {
        type: 'GET_WEATHER_REPORT',
        description: `Weather report: ${snap.weather.roadSurface}, ${snap.weather.tempC}°C, Risk: ${risk}`,
        success: true,
        data: snap.weather,
      },
      answer: `### 🌦️ Alagar Koil Corridor Weather & Surface Report\n*(${snap.timeFormatted})*\n\n| Metric | Value | Threshold |\n|---|---|---|\n| **Road Surface** | **${snap.weather.roadSurface}** | Dry/Damp = Safe |\n| **Temperature** | **${snap.weather.tempC}°C** | 15–35°C nominal |\n| **Rainfall** | **${snap.weather.rainMm} mm/h** | >15 mm/h = High Risk |\n| **Fog Level** | **${snap.weather.fog}** | Dense = Reduce speed |\n| **Weather Risk** | **${risk}** | Advisory @ Elevated+ |\n\n**Speed Advice:** ${risk === 'High' ? 'Reduce corridor advisory speed to 18 km/h.' : 'Standard 25 km/h hill-curve limit nominal.'}`,
      citedData,
    };
  }

  // Traffic volume & density report
  if (/(?:traffic\s*(?:volume|density|flow|status|report|level)|congestion|v\/c|los|queue\s*length|vehicles?\s*per\s*hour|pcu)/i.test(lower)) {
    const badge = getCongestionBadge(snap.flowState);
    return {
      actionExecuted: {
        type: 'GET_TRAFFIC_VOLUME',
        description: `Flow: ${snap.currentFlowRateVehHour} veh/h (${snap.flowState}), LOS ${snap.los}`,
        success: true,
      },
      answer: `### 📊 Corridor Traffic Volume & Density\n*(${snap.timeFormatted})*\n\n**Flow State:** ${badge} (${snap.congestionLevel} Congestion)\n**Active Scenario:** **${snap.activeScenario || 'NORMAL'}** | **Signal Plan:** **${snap.signalStates.plan.toUpperCase()}**\n\n| Metric | Live Reading |\n|---|---|\n| **Volume** | **${snap.currentFlowRateVehHour} veh/h** (${snap.currentFlowRatePcuHour} PCU/h) |\n| **Average Speed** | **${snap.speedKmh} km/h** |\n| **LOS / v/c Ratio** | **LOS ${snap.los}** (v/c = ${snap.vcRatio}) |\n| **Queues** | Entry A: **${snap.entryAQueueVehicles} veh** · Entry B: **${snap.entryBQueueVehicles} veh** (${snap.queueLengthMeters}m total) |\n| **Directional Split** | **${snap.uphillPercentage}%** Uphill / **${snap.downhillPercentage}%** Downhill |`,
      citedData,
    };
  }

  // Sensor health
  if (/(?:sensor|esp32|packet|telemetry\s*health|battery|online\s*nodes?)/i.test(lower)) {
    return {
      actionExecuted: {
        type: 'GET_SENSOR_STATUS',
        description: `${snap.sensorHealth.onlineCount}/${snap.sensorHealth.totalCount} nodes online (${snap.sensorHealth.packetHealthPct}%)`,
        success: true,
        data: snap.sensorHealth,
      },
      answer: `### 🔌 IoT Sensor Network Status\n\n• **Nodes Online:** **${snap.sensorHealth.onlineCount}/${snap.sensorHealth.totalCount}**\n• **Packet Health:** **${snap.sensorHealth.packetHealthPct}%**\n\n${snap.bendsSummary}`,
      citedData,
    };
  }

  // Incidents / corridor status
  if (/(?:incidents?|accidents?|active\s*alerts?|corridor\s*status|what(?:'s|\s+is)\s+happening)/i.test(lower)) {
    const rows =
      snap.activeAlerts.length > 0
        ? snap.activeAlerts.map((a) => `| **${a.bendId}** | ${a.type} | ${a.severity} | ${a.title} |`).join('\n')
        : '| — | None | Clear | No active incidents |';
    return {
      actionExecuted: {
        type: 'GET_INCIDENT_REPORT',
        description: `${context.activeIncidentsCount} active incident(s), Mode: ${snap.operatingMode}`,
        success: true,
        data: snap.activeAlerts,
      },
      answer: `### 🚨 Corridor Incident & Operations Report\n*(${snap.timeFormatted})*\n\n**Mode:** ${snap.operatingMode} | **Signal Plan:** ${snap.signalStates.plan.toUpperCase()} | **Active Incidents:** ${context.activeIncidentsCount}\n\n| Bend | Type | Severity | Summary |\n|---|---|---|---|\n${rows}\n\n**Signals:** Entry A **${snap.signalStates.entryA.toUpperCase()}** · Entry B **${snap.signalStates.entryB.toUpperCase()}**`,
      citedData,
    };
  }

  // Signal status
  if (/(?:signal|traffic\s*light|portal)\s*(?:status|state|color|plan|timing)/i.test(lower)) {
    return {
      actionExecuted: {
        type: 'GET_SIGNAL_STATUS',
        description: `Signals: Entry A=${snap.signalStates.entryA.toUpperCase()}, Entry B=${snap.signalStates.entryB.toUpperCase()}, Plan=${snap.signalStates.plan.toUpperCase()}`,
        success: true,
        data: snap.signalStates,
      },
      answer: `### 🚦 Corridor Signal Status\n\n• **Active Plan:** **${snap.signalStates.plan.toUpperCase()}**\n• **Entry A (Foothills):** **${snap.signalStates.entryA.toUpperCase()}** (${snap.entryAQueueVehicles} queued veh)\n• **Entry B (Summit):** **${snap.signalStates.entryB.toUpperCase()}** (${snap.entryBQueueVehicles} queued veh)\n• **Operating Mode:** ${snap.operatingMode}`,
      citedData,
    };
  }

  // Bend status
  const bendMatch = /\b(B[1-8]|bend\s*[1-8])\b/i.exec(prompt);
  if (bendMatch) {
    return {
      actionExecuted: {
        type: 'GET_BEND_STATUS',
        description: `Telemetry summary for ${bendMatch[1].toUpperCase()}`,
        success: true,
      },
      answer: `### 🔍 Bend Telemetry — ${bendMatch[1].toUpperCase()}\n\n${snap.bendsSummary}\n\n**Mode:** ${snap.operatingMode} | **Signal Plan:** ${snap.signalStates.plan.toUpperCase()}`,
      citedData,
    };
  }

  return null;
}

function tryGeneralTrafficEngineeringAnswer(
  prompt: string,
  snap: CorridorSnapshot
): { answer: string; citedData: string[] } | null {
  const lower = prompt.toLowerCase();
  const citedData = [
    `Scenario: ${snap.activeScenario || 'NORMAL'}`,
    `Flow: ${snap.currentFlowRateVehHour} veh/h`,
    `SignalPlan: ${snap.signalStates.plan}`,
  ];

  // 1. Fixed vs Adaptive Signal Control comparison
  if (/(?:difference|compare|vs|better|when\s+to\s+use|why\s+use)\b[\s\w]{0,40}\b(?:fixed|adaptive)/i.test(lower)) {
    return {
      citedData,
      answer: `### 🚦 Fixed-Time vs Adaptive Signal Control (SafeBend Engineering Guide)

| Feature | Fixed-Time Plan | SafeBend Adaptive Plan |
|---|---|---|
| **Timing Logic** | Constant **45s Green / 5s Amber / 50s Red** (100s cycle) | Dynamic Queue-Weighted Split: \`G = clamp(2.5Q + 5, 18..60s)\` |
| **Best Used When** | Normal balanced flow (< 320 veh/h) | Medium, High, Congested flow or uphill surges (> 65% split) |
| **Queue Response** | Ignores unequal directional arrivals | Extends green at heavier entry to clear queued vehicles faster |
| **Avg Control Delay** | ~20–27 s on Alagar Koil grades | Reduces delay by **~35–42%** during surging hill traffic |

**Live Corridor Status:** Currently running **${snap.signalStates.plan.toUpperCase()}** in **${snap.activeScenario || 'NORMAL'}** (${snap.currentFlowRateVehHour} veh/h, Entry A queue **${snap.entryAQueueVehicles} veh**, Entry B queue **${snap.entryBQueueVehicles} veh**).`,
    };
  }

  // 2. LOS & v/c ratio explanation
  if (/\b(?:los|level\s*of\s*service|v\/c|volume[\s/-]*to[\s/-]*capacity|highway\s*capacity)\b/i.test(lower)) {
    return {
      citedData,
      answer: `### 📈 Level of Service (LOS) & v/c Ratio Explained

**Volume-to-Capacity (v/c) Ratio** compares active flow (PCU/h) against hill-corridor capacity (~1,000 PCU/h):
• **LOS A** (\`v/c <= 0.20\`): Free flow, minimal interaction.
• **LOS B** (\`0.20 < v/c <= 0.40\`): Reasonably free flow (Normal corridor operation).
• **LOS C** (\`0.40 < v/c <= 0.60\`): Stable flow, speeds constrained on tight hairpins.
• **LOS D** (\`0.60 < v/c <= 0.80\`): Approaching unstable flow; queues form behind slow vehicles.
• **LOS E** (\`0.80 < v/c <= 1.00\`): Unstable capacity flow (**Congested Flow**).
• **LOS F** (\`v/c > 1.00\` or incident blockage): Forced breakdown / stop-and-go queues.

**Live Corridor Reading:** **LOS ${snap.los}** (v/c = **${snap.vcRatio}**, Flow = **${snap.currentFlowRateVehHour} veh/h / ${snap.currentFlowRatePcuHour} PCU/h**, Speed = **${snap.speedKmh} km/h**).`,
    };
  }

  // 3. PCU / Density / Stopping Sight Distance / Hill Road Engineering
  if (/\b(?:pcu|passenger\s*car\s*unit|how\s+is\s+density|speed[\s-]*flow|stopping\s+sight\s+distance|ssd|hill\s*road|gradient|hairpin)\b/i.test(lower)) {
    return {
      citedData,
      answer: `### ⛰️ Hill-Road Traffic Engineering Fundamentals (SafeBend)

1. **Passenger Car Units (PCU):** Converts mixed traffic into equivalent passenger cars (**Two-wheeler = 0.5**, **Car/Auto = 1.0**, **Bus/Truck = 3.0**). Alagar Koil corridor uses an average weighted factor of **1.05 PCU/veh**.
2. **Traffic Density (\`k = q / v\`):** Measured in **veh/km** by dividing flow rate \`q\` by corridor space-mean speed \`v\`. High density on blind curves increases rear-end collision risk.
3. **Stopping Sight Distance (SSD) on Hairpins:** On 7–9% wet downhill grades, braking distance increases by **30–45%** — SafeBend radar/IR bends warn upstream drivers when queue tails enter blind curve sight zones.

**Live Corridor Values:** **${snap.currentFlowRateVehHour} veh/h** (**${snap.currentFlowRatePcuHour} PCU/h**) @ **${snap.speedKmh} km/h** · Queue **${snap.queueLengthMeters}m**.`,
    };
  }

  // 4. How SafeBend detects Accident vs Vehicle Stoppage
  if (/(?:how\s+does\s+safebend|sensor\s+fusion|detect\s+(?:accident|stoppage|blockage)|mpu6050|geophone|ir\s+sensor)/i.test(lower)) {
    return {
      citedData,
      answer: `### 🛡️ SafeBend Multi-Sensor Detection Logic (B1–B8)

• **Vehicle Stoppage (WARNING Mode):** Continuous **IR beam occlusion > 30 s** with normal acceleration (~1.0g) and low vibration → triggers Warning + dashboard/email advisory while **Adaptive** signal control regulates incoming traffic.
• **Confirmed Accident / Impact (EMERGENCY Mode):** Combined trigger of **IR stall + MPU6050 Impact (> 2.2g accel / high gyro tilt) + Geophone Vibration Spike (> 0.65 RMS)** → automatically locks **Entry A & Entry B RED** and starts the 60s **Rescue Hold** countdown.`,
    };
  }

  return null;
}

function buildProactiveSuggestions(
  executedList: ProactiveActionExecution[],
  snap: CorridorSnapshot
): string {
  const scenarioExec = executedList.find((a) => a.type === 'TRIGGER_SCENARIO');
  const planExec = executedList.find((a) => a.type === 'SET_SIGNAL_PLAN');
  const stateExec = executedList.find((a) => a.type === 'SET_SIGNAL_STATE');

  const scenarioData = scenarioExec?.data as { scenario?: DemoScenario } | undefined;
  const effectiveScenario = (scenarioData?.scenario || snap.activeScenario || 'NORMAL') as DemoScenario;
  const meta = SCENARIO_METADATA[effectiveScenario] || SCENARIO_METADATA.NORMAL;

  const planData = planExec?.data as { plan?: SignalPlanType } | undefined;
  const effectivePlan = (planData?.plan || (scenarioExec ? meta.defaultPlan : snap.signalStates.plan)) as SignalPlanType;

  const tips: string[] = [];

  if (planExec && effectivePlan === 'fixed') {
    if (effectiveScenario === 'HIGH_FLOW' || effectiveScenario === 'CONGESTED_FLOW' || (!scenarioExec && snap.currentFlowRateVehHour >= 420)) {
      tips.push(
        `Monitor Entry A uphill queue closely: Fixed **45s/5s/50s (100s)** equal splits do not adapt to **${effectiveScenario === 'CONGESTED_FLOW' ? '74%' : '70%'} uphill bias**, so queues above **55 m (10 veh)** can spill back toward Entry A.`
      );
      tips.push(
        `If delay rises past LOS D/E, ask me to **"switch to adaptive signal plan"** or apply a biased custom cycle (e.g., **"custom plan green 55 amber 4 red 35"**).`
      );
      tips.push(
        `Keep corridor speed advisories watched near **Bend 4 (Blind Hairpin 1)** and **Bend 6** to prevent stop-and-go shockwaves.`
      );
    } else if (effectiveScenario === 'VEHICLE_STOPPAGE') {
      tips.push(
        `A stoppage is active at **Bend 5 (48s IR blocked)** — Fixed 45s green phases may feed vehicles faster than single-lane clearance; switch back to **Adaptive Plan** if Bend 5 queue grows.`
      );
      tips.push(`Inspect **Incidents & Emergency** or confirm clearance at Bend 5 before increasing uphill admission.`);
    } else if (effectiveScenario === 'ACCIDENT') {
      tips.push(
        `Safety Notice: **Bend 4 Emergency Impact** was overridden to Fixed cycles. Ensure responders confirm B4 is clear before admitting traffic, or tell me **"activate emergency mode"** to restore ALL-RED Hold.`
      );
    } else {
      tips.push(
        `Fixed-Time **45s/5s/50s** suits balanced **${meta.flowVehH} veh/h** flow well. Switch to **Adaptive** anytime if uphill share exceeds 65%.`
      );
    }
  } else if (planExec && effectivePlan === 'adaptive') {
    tips.push(
      `Dynamic queue formula \`clamp(2.5Q + 5, 18..60s)\` is active, trimming uphill/downhill waiting time by ~35% compared to fixed cycles.`
    );
    tips.push(`Monitor Entry A/B queue lengths in Signal Control or switch plans manually at any time.`);
  } else if (planExec && effectivePlan === 'custom') {
    tips.push(`Verify Amber >= 4s on steep downhill approaches so heavy trucks have safe braking clearance.`);
  } else if (stateExec) {
    tips.push(`Manual phase override active — remember to re-engage Fixed or Adaptive cycling once manual clearance finishes.`);
  } else if (scenarioExec && !planExec) {
    if (effectiveScenario === 'NORMAL') {
      tips.push(`Corridor is free-flowing (**210 veh/h, LOS B**) on default **Fixed Plan (45s/5s/50s)**.`);
      tips.push(`Ask **"change to medium flow"** or **"change to high flow"** anytime to simulate heavier demand.`);
    } else if (effectiveScenario === 'MEDIUM_FLOW' || effectiveScenario === 'HIGH_FLOW') {
      tips.push(`Loaded **${meta.label}** with default **Adaptive Plan**. You can still ask me to **"change to fixed plan"** in this scenario anytime.`);
      tips.push(`Monitor Entry A queue meters and Bend 4 speed in Corridor Live View.`);
    } else if (effectiveScenario === 'CONGESTED_FLOW') {
      tips.push(`Loaded **Congested Flow (585 veh/h, LOS E)** — heavy saturation across B3–B6 with **Adaptive metering** active.`);
      tips.push(`Want to compare performance? Tell me **"change to fixed plan"** or ask **"difference between fixed and adaptive?"**.`);
    } else if (effectiveScenario === 'ACCIDENT') {
      tips.push(`**Accidents Happened** loaded at **Bend 4 (2.85g impact)** — **Emergency ALL-RED Hold** active.`);
      tips.push(`When responders clear the bend, tell me **"clear emergency and resume normal"** or override signals directly.`);
    } else if (effectiveScenario === 'VEHICLE_STOPPAGE') {
      tips.push(`**Vehicle Stoppage Detected** at **Bend 5 (48s IR block)** — **Warning Mode + Adaptive metering** active.`);
      tips.push(`Ask to **"send mail to admin about B5 stoppage"** or override signals to Fixed/Red Hold if queue grows.`);
    }
  }

  return tips.length > 0 ? `\n\n💡 **Proactive Engineering Suggestions:**\n${tips.map((t) => `• ${t}`).join('\n')}` : '';
}

function formatActionsConfirmation(
  executedList: ProactiveActionExecution[],
  snap: CorridorSnapshot
): string {
  const scenarioExec = executedList.find((a) => a.type === 'TRIGGER_SCENARIO');
  const planExec = executedList.find((a) => a.type === 'SET_SIGNAL_PLAN');
  const scenarioData = scenarioExec?.data as { scenario?: DemoScenario; meta?: (typeof SCENARIO_METADATA)['NORMAL'] } | undefined;
  const meta = scenarioData?.meta;
  const planData = planExec?.data as { plan?: SignalPlanType } | undefined;

  const displayFlowState = meta
    ? meta.mode === 'EMERGENCY' || meta.flowVehH >= 520 || scenarioData?.scenario === 'VEHICLE_STOPPAGE'
      ? 'Congested'
      : meta.flowVehH >= 420
      ? 'High'
      : meta.flowVehH >= 320
      ? 'Medium'
      : 'Normal'
    : snap.flowState;
  const displayFlowVehH = meta ? meta.flowVehH : snap.currentFlowRateVehHour;
  const displaySpeed = meta ? meta.speedKmh : snap.speedKmh;
  const displayMode = meta ? meta.mode : snap.operatingMode;
  const displayPlan = (planData?.plan || (meta ? meta.defaultPlan : snap.signalStates.plan)).toUpperCase();

  const badge = getCongestionBadge(displayFlowState);
  const bullets = executedList.map((a) => `• ✅ **${a.description}**`).join('\n');

  const mailAction = executedList.find((a) => a.type === 'SEND_MAIL');
  let extra = '';
  if (mailAction?.data) {
    const d = mailAction.data as any;
    extra += `\n\n📧 **Email Delivered to:** ${d.recipient || ADMIN_EMAIL}\n📌 **Subject:** ${d.subject}\n🆔 **Tracking ID:** \`${d.resendId || 're_dispatched'}\``;
  }

  const mailAudit = executedList.find((a) => a.type === 'CHECK_MAILS');
  if (mailAudit && Array.isArray(mailAudit.data)) {
    const logs = mailAudit.data as any[];
    if (logs.length === 0) {
      extra += `\n\n📬 No emails found matching that filter.`;
    } else {
      const preview = logs
        .slice(0, 5)
        .map((m, i) => `${i + 1}. **${m.subject}** (${m.timeFormatted}) — *${m.status || 'sent'}*`)
        .join('\n');
      extra += `\n\n📬 **Recent Mailbox Entries (${logs.length} total):**\n${preview}`;
    }
  }

  const suggestions = buildProactiveSuggestions(executedList, snap);

  return `⚡ **Commands Executed Successfully**\n\n${bullets}${extra}${suggestions}\n\n**Live Corridor Summary:** Flow ${badge} (${displayFlowVehH} veh/h @ ${displaySpeed} km/h) · Mode **${displayMode}** · Signal Plan **${displayPlan}**`;
}

export class AIAssistantService {
  private static instance: AIAssistantService;

  static getInstance(): AIAssistantService {
    if (!AIAssistantService.instance) {
      AIAssistantService.instance = new AIAssistantService();
    }
    return AIAssistantService.instance;
  }

  private async callGroq(
    groqApiKey: string,
    groqModel: string,
    messages: { role: string; content: string; tool_call_id?: string; name?: string }[],
    useTools: boolean
  ): Promise<any | null> {
    const body: Record<string, any> = {
      model: groqModel,
      messages,
      temperature: 0.1,
      max_tokens: 700,
    };
    if (useTools) {
      body.tools = CORRIDOR_TOOLS;
      body.tool_choice = 'auto';
    }

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) return null;
    return res.json();
  }

  async askProactiveAssistant(
    prompt: string,
    context: ProactiveAIContext,
    callbacks: ProactiveActionCallbacks
  ): Promise<{
    answer: string;
    actionExecuted?: ProactiveActionExecution;
    citedData: string[];
  }> {
    const groqApiKey = import.meta.env.VITE_GROQ_API_KEY;
    const groqModel = import.meta.env.VITE_GROQ_MODEL || 'qwen/qwen3.8-27b';
    const snap = context.snapshot;
    const citedData: string[] = [
      `Scenario: ${snap.activeScenario || 'NORMAL'}`,
      `Mode: ${snap.operatingMode}`,
      `SignalPlan: ${snap.signalStates.plan.toUpperCase()}`,
    ];

    // 1. Run target-aware deterministic command parser (fast & immune to LLM refusal)
    const deterministic = parseDeterministicActions(prompt, snap);
    const executedList: ProactiveActionExecution[] = [];

    for (const call of deterministic.calls) {
      executedList.push(await executeToolCall(call, context, callbacks));
    }

    // Return immediately when deterministic commands covered the entire user request
    if (deterministic.handledAll && executedList.length > 0) {
      const summaryAction: ProactiveActionExecution =
        executedList.length === 1
          ? executedList[0]
          : {
              type: 'MULTI_ACTION',
              description: executedList.map((a) => a.description).join(' | '),
              success: executedList.every((a) => a.success),
              data: executedList,
            };

      return {
        answer: formatActionsConfirmation(executedList, snap),
        actionExecuted: summaryAction,
        citedData,
      };
    }

    // 2. Pure non-traffic refusal (only if ZERO actions detected and ZERO traffic/control words)
    const isNonTraffic =
      executedList.length === 0 &&
      /(?:recipe|cook|pasta|pizza|biryani|cake|movie|cinema|actor|cricket|football|nba|ipl|politics|election|president|joke|poem|story|bitcoin|crypto|fashion)/i.test(
        prompt
      ) &&
      !/(?:traffic|signal|bend|road|sensor|weather|rain|fog|mail|email|scenario|emergency|corridor|speed|queue|plan|mode)/i.test(
        prompt
      );

    if (isNonTraffic) {
      return {
        answer:
          'I am SafeBend AI, your hill-road traffic operations controller. Tell me to change signal plans, load scenarios, toggle signals, update weather/traffic, send alerts, navigate pages, or ask any traffic engineering question.',
        citedData: ['SafeBend Policy: Traffic Operations Domain'],
      };
    }

    // 3. Deterministic instant telemetry reports for pure queries
    if (executedList.length === 0) {
      const report = tryDeterministicReport(prompt, context);
      if (report && !/[?]/.test(prompt.replace(/\?$/, ''))) {
        return report;
      }
    }

    // 4. Groq LLM with full Function Calling (and structured JSON fallback if tools unsupported by model)
    let llmAnswer = '';
    const hasGroqKey = typeof groqApiKey === 'string' && groqApiKey.startsWith('gsk_');
    const priorHistory = (context.history || []).slice(-6).map((h) => ({
      role: h.role,
      content: h.content,
    }));

    if (hasGroqKey) {
      try {
        const alreadyDoneNote =
          executedList.length > 0
            ? `\n\n[Already executed for this user turn: ${executedList.map((e) => e.description).join('; ')}. Acknowledge completion and answer any remaining question concisely.]`
            : '';

        const toolMessages = [
          { role: 'system', content: buildSystemPrompt(snap, 'tools') },
          ...priorHistory,
          { role: 'user', content: prompt + alreadyDoneNote },
        ];

        const firstRes = await this.callGroq(groqApiKey, groqModel, toolMessages, executedList.length === 0);
        const choiceMsg = firstRes?.choices?.[0]?.message;

        if (choiceMsg?.tool_calls?.length) {
          const toolReplyMessages: any[] = [...toolMessages, choiceMsg];
          for (const tc of choiceMsg.tool_calls) {
            let parsedArgs: Record<string, any> = {};
            try {
              parsedArgs = tc.function?.arguments ? JSON.parse(tc.function.arguments) : {};
            } catch {
              parsedArgs = {};
            }
            const execRes = await executeToolCall(
              { name: tc.function?.name, args: parsedArgs },
              context,
              callbacks
            );
            executedList.push(execRes);
            toolReplyMessages.push({
              role: 'tool',
              tool_call_id: tc.id,
              name: tc.function?.name,
              content: JSON.stringify({ success: execRes.success, result: execRes.description }),
            });
          }

          const followUp = await this.callGroq(groqApiKey, groqModel, toolReplyMessages, false);
          llmAnswer = stripThinkTags(followUp?.choices?.[0]?.message?.content || '');
        } else if (choiceMsg?.content) {
          llmAnswer = stripThinkTags(choiceMsg.content);
        } else if (!firstRes) {
          // Fallback: model may reject OpenAI tool schemas (HTTP 400); request structured JSON actions instead
          const jsonMessages = [
            { role: 'system', content: buildSystemPrompt(snap, 'json') },
            ...priorHistory,
            { role: 'user', content: prompt },
          ];
          const jsonRes = await this.callGroq(groqApiKey, groqModel, jsonMessages, false);
          const rawJsonText = stripThinkTags(jsonRes?.choices?.[0]?.message?.content || '');
          if (rawJsonText) {
            try {
              const cleanedJson = rawJsonText.replace(/^```json\s*|\s*```$/g, '').trim();
              const parsed = JSON.parse(cleanedJson);
              if (Array.isArray(parsed.actions)) {
                for (const act of parsed.actions) {
                  if (act?.name) {
                    executedList.push(
                      await executeToolCall({ name: act.name, args: act.args || {} }, context, callbacks)
                    );
                  }
                }
              }
              llmAnswer = typeof parsed.answer === 'string' ? parsed.answer : '';
            } catch {
              llmAnswer = rawJsonText;
            }
          }
        }
      } catch (err) {
        console.warn('Groq assistant call failed, using deterministic telemetry fallback:', err);
      }
    }

    const combinedAction: ProactiveActionExecution | undefined =
      executedList.length === 0
        ? undefined
        : executedList.length === 1
        ? executedList[0]
        : {
            type: 'MULTI_ACTION',
            description: executedList.map((a) => a.description).join(' | '),
            success: executedList.every((a) => a.success),
            data: executedList,
          };

    if (executedList.length > 0 && !llmAnswer) {
      llmAnswer = formatActionsConfirmation(executedList, snap);
    } else if (
      executedList.some((a) => a.type === 'SET_SIGNAL_PLAN') &&
      llmAnswer &&
      !/suggest|recommend|monitor|watch/i.test(llmAnswer)
    ) {
      llmAnswer += buildProactiveSuggestions(executedList, snap);
    }

    if (!llmAnswer) {
      const generalAnswer = tryGeneralTrafficEngineeringAnswer(prompt, snap);
      if (generalAnswer) return generalAnswer;

      const report = tryDeterministicReport(prompt, context);
      if (report) return report;

      const badge = getCongestionBadge(snap.flowState);
      llmAnswer = `### SafeBend Corridor — Live Status\n• **Flow State:** ${badge} (${snap.congestionLevel} Congestion)\n• **Scenario:** **${snap.activeScenario || 'NORMAL'}** | **Mode:** **${snap.operatingMode}**\n• **Signals:** Entry A **${snap.signalStates.entryA.toUpperCase()}**, Entry B **${snap.signalStates.entryB.toUpperCase()}** (Plan: **${snap.signalStates.plan.toUpperCase()}**)\n• **Flow:** **${snap.currentFlowRateVehHour} veh/h** @ **${snap.speedKmh} km/h** (LOS **${snap.los}**, v/c **${snap.vcRatio}**)\n• **Weather:** ${snap.weather.roadSurface}, ${snap.weather.tempC}°C, Rain: ${snap.weather.rainMm} mm/h`;
    }

    return { answer: llmAnswer, actionExecuted: combinedAction, citedData };
  }

  async generateShiftSummary(context?: any): Promise<string> {
    const timeStr =
      new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }) + ' IST';
    return `### SafeBend Operator Shift Summary (${timeStr})
**Corridor Operations State:**
• Current Mode: **${context?.mode || 'NORMAL'}**
• Peak Flow Monitored: **${context?.peakFlowVehHour || 480} veh/h**
• Active Alerts / Incidents: **${context?.incidentsCount || 0} logged**
• Sensor Telemetry Packet Health: **${context?.systemHealthPercent || 100}%**
• Pavement Surface: **${context?.weatherCondition || 'Dry'}**`;
  }
}

export const aiAssistantService = AIAssistantService.getInstance();
