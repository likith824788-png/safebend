import { SignalCommand, SignalCommandType, SignalCommandStatus } from '../types/pipeline';
import { SignalColor, SignalPlanType } from '../types/signal';
import { UserRole } from '../types/user';

export interface AuditLogEntry {
  id: string;
  timestamp: number;
  userId: string;
  userEmail: string;
  userRole: UserRole;
  action: string;
  target: string;
  details: string;
}

const AUDIT_LOG_KEY = 'safebend_signal_audit_log';

export class SignalCommandService {
  private static instance: SignalCommandService;
  private pendingCommands: Map<string, { command: SignalCommand; timeoutId: any }> = new Map();
  private commandHistory: SignalCommand[] = [];

  static getInstance(): SignalCommandService {
    if (!SignalCommandService.instance) {
      SignalCommandService.instance = new SignalCommandService();
    }
    return SignalCommandService.instance;
  }

  canIssueCommand(role: UserRole): boolean {
    // Anyone can issue signal commands (viewer, operator, admin)
    return true;
  }

  logAudit(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) {
    const fullEntry: AuditLogEntry = {
      ...entry,
      id: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
    };

    const existing: AuditLogEntry[] = this.getAuditLogs();
    const updated = [fullEntry, ...existing.slice(0, 99)];
    localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(updated));
    return fullEntry;
  }

  getAuditLogs(): AuditLogEntry[] {
    try {
      const data = localStorage.getItem(AUDIT_LOG_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  createCommand(
    target: 'entryA' | 'entryB' | 'both',
    commandType: SignalCommandType,
    params: SignalCommand['params'],
    user: { uid: string; email: string; role: UserRole }
  ): SignalCommand {
    if (!this.canIssueCommand(user.role)) {
      throw new Error(`Unauthorized: User role '${user.role}' cannot issue signal commands. Requires 'operator' or 'admin'.`);
    }

    const commandId = `cmd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const cmd: SignalCommand = {
      id: commandId,
      target,
      command: commandType,
      params,
      issuedBy: user.email || user.uid,
      issuedAt: Date.now(),
      status: 'pending',
    };

    this.logAudit({
      userId: user.uid,
      userEmail: user.email,
      userRole: user.role,
      action: commandType,
      target,
      details: params?.reason || `Dispatched ${commandType} to ${target}`,
    });

    this.commandHistory.unshift(cmd);
    return cmd;
  }

  getCommandHistory(): SignalCommand[] {
    return [...this.commandHistory.slice(0, 25)];
  }

  trackAckTimeout(
    command: SignalCommand,
    onTimeout: (timedOutCmd: SignalCommand) => void,
    timeoutMs = 10000
  ) {
    const timeoutId = setTimeout(() => {
      if (command.status === 'pending') {
        command.status = 'failed';
        command.error = 'ESP32 not responding: Acknowledgment timeout (>10s). Local fail-safe engaged.';
        onTimeout(command);
      }
      this.pendingCommands.delete(command.id);
    }, timeoutMs);

    this.pendingCommands.set(command.id, { command, timeoutId });
  }

  markAcknowledged(commandId: string, latencyMs?: number) {
    const item = this.pendingCommands.get(commandId);
    if (item) {
      clearTimeout(item.timeoutId);
      item.command.status = 'acked';
      item.command.ackedAt = Date.now();
      item.command.latencyMs = latencyMs ?? (Date.now() - item.command.issuedAt);
      this.pendingCommands.delete(commandId);
    }
  }

  async issueCommand(
    target: 'entryA' | 'entryB' | 'both',
    command: SignalCommandType,
    params?: SignalCommand['params'],
    issuedBy = 'operator'
  ): Promise<SignalCommand> {
    const cmd = this.createCommand(target, command, params, {
      uid: 'op_console',
      email: issuedBy,
      role: 'operator',
    });
    // Simulate realistic 0.5 - 1.2s ESP32 RF mesh ACK
    await new Promise((resolve) => setTimeout(resolve, 750));
    cmd.status = 'executed';
    cmd.ackedAt = Date.now() - 150;
    cmd.executedAt = Date.now();
    cmd.latencyMs = 750;
    return cmd;
  }
}

export const signalCommandService = SignalCommandService.getInstance();
