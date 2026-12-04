import React, { memo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Lock,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { BackendSecurityEvent, RobotState } from '../types/robot';
import {
  PersistentRestriction,
  SecurityActivityRecord,
  TaskContract,
} from '../types';

export interface UnifiedSecurityEventItem {
  id: string;
  kind: 'INJECTION' | 'BLOCK' | 'APPROVAL' | 'ALLOW';
  title: string;
  detail: string;
  timestamp?: string;
}

interface SecurityColumnProps {
  gatewayHealthy: boolean;
  sessionFrozen: boolean;
  robotState: RobotState;
  selectedTask: TaskContract | null;
  restrictions: PersistentRestriction[];
  recentBackendEvents: BackendSecurityEvent[];
  recentActivityRecords: SecurityActivityRecord[];
  onViewAllSecurity: () => void;
  onInspectDetails: () => void;
}

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'Just now';
  try {
    const dt = new Date(iso).getTime();
    const diffSec = Math.max(0, Math.floor((Date.now() - dt) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    return `${Math.floor(diffSec / 3600)}h ago`;
  } catch {
    return 'Recent';
  }
}

const READ_PREFIXES = ['get_', 'list_', 'read_', 'search_', 'lookup_'];

export const SecurityColumn: React.FC<SecurityColumnProps> = memo(({
  gatewayHealthy,
  sessionFrozen,
  robotState,
  selectedTask,
  restrictions,
  recentBackendEvents,
  recentActivityRecords,
  onViewAllSecurity,
  onInspectDetails,
}) => {
  const hasThreat =
    sessionFrozen ||
    !gatewayHealthy ||
    robotState === 'ALERT' ||
    robotState === 'SHIELD_DEPLOYED' ||
    robotState === 'PROTECTING';

  const statusTitle = !gatewayHealthy
    ? 'Gateway Offline'
    : hasThreat
      ? 'Attention Required'
      : 'Protected';

  const statusDesc = !gatewayHealthy
    ? 'Security gateway unreachable; tool calls are paused.'
    : sessionFrozen
      ? 'Workspace session is frozen by operator containment.'
      : robotState === 'PROTECTING'
        ? 'Unauthorized tool operation blocked before execution.'
        : robotState === 'ALERT' || robotState === 'SHIELD_DEPLOYED'
          ? 'Suspicious untrusted instruction flagged by scanner.'
          : 'Gateway policy, APE & SIP active across all tools.';

  // Build real merged events feed (live SSE events first, backed up by DB activity)
  const mergedEvents: UnifiedSecurityEventItem[] = [];
  const seenKeys = new Set<string>();

  for (const evt of recentBackendEvents) {
    if (
      evt.event_type === 'AI_THINKING' ||
      evt.event_type === 'AI_LISTENING' ||
      evt.event_type === 'AI_SPEAKING' ||
      evt.event_type === 'TOOL_ACTION_REQUESTED' ||
      evt.event_type === 'TASK_COMPLETED'
    ) {
      continue;
    }
    const dedupeKey = evt.action_id || evt.event_id;
    if (seenKeys.has(dedupeKey)) continue;
    seenKeys.add(dedupeKey);

    if (evt.event_type === 'PROMPT_INJECTION_SUSPECTED') {
      mergedEvents.push({
        id: evt.event_id,
        kind: 'INJECTION',
        title: 'Prompt Injection Detected',
        detail: evt.source ? `Source: ${evt.source}` : evt.message,
        timestamp: evt.timestamp,
      });
    } else if (evt.event_type === 'TOOL_ACTION_BLOCKED') {
      mergedEvents.push({
        id: evt.event_id,
        kind: 'BLOCK',
        title: 'Tool Action Blocked',
        detail: evt.reason_code || evt.message,
        timestamp: evt.timestamp,
      });
    } else if (evt.event_type === 'HUMAN_APPROVAL_REQUIRED') {
      mergedEvents.push({
        id: evt.event_id,
        kind: 'APPROVAL',
        title: 'Approval Required',
        detail: evt.tool_id ? `${evt.tool_id}.${evt.operation || ''}` : evt.message,
        timestamp: evt.timestamp,
      });
    } else if (evt.event_type === 'TOOL_EXECUTION_SUCCEEDED' || evt.event_type === 'TOOL_ACTION_ALLOWED') {
      mergedEvents.push({
        id: evt.event_id,
        kind: 'ALLOW',
        title: 'Authorized Action',
        detail: evt.tool_id ? `${evt.tool_id}.${evt.operation || ''}` : evt.message,
        timestamp: evt.timestamp,
      });
    }
  }

  for (const act of recentActivityRecords) {
    if (mergedEvents.length >= 4) break;
    if (seenKeys.has(act.action_id)) continue;
    seenKeys.add(act.action_id);

    const dec = (act.decision || '').toUpperCase();
    mergedEvents.push({
      id: act.action_id,
      kind: dec === 'ALLOW' ? 'ALLOW' : dec === 'REQUIRE_APPROVAL' ? 'APPROVAL' : 'BLOCK',
      title:
        dec === 'ALLOW'
          ? 'Authorized Action'
          : dec === 'REQUIRE_APPROVAL'
            ? 'Approval Required'
            : 'Tool Action Blocked',
      detail: `${act.tool_id}.${act.operation} · ${act.reason_code}`,
      timestamp: act.timestamp,
    });
  }

  const ops = selectedTask?.permitted_operations || [];
  const readOps = ops.filter((op) => READ_PREFIXES.some((p) => op.toLowerCase().startsWith(p)));
  const writeOps = ops.filter((op) => !READ_PREFIXES.some((p) => op.toLowerCase().startsWith(p)));
  const activeRestrictions = restrictions.filter((r) => r.active);
  const restrictedList = [
    ...(selectedTask?.required_approvals || []).map((a) => `${a} (Approval)`),
    ...activeRestrictions.map((r) => `${r.tool_id}.${r.normalized_operation || '*'}`),
  ];

  // Semicircular arc geometry (length ~ 157px)
  const arcFillColor = hasThreat ? '#FF304C' : '#F8F8FA';

  return (
    <div className="flex flex-col gap-3.5 h-full min-h-0 overflow-y-auto pr-0.5">
      {/* CARD A — SECURITY STATUS */}
      <div
        onClick={onInspectDetails}
        className={`rounded-[26px] p-4 cursor-pointer transition shrink-0 ${
          hasThreat ? 'glass-panel-red' : 'glass-panel hover:border-white/20'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[#F8F8FA] inline-flex items-center space-x-2">
            {hasThreat ? (
              <ShieldAlert className="w-4 h-4 text-[#FF304C]" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-[#FF304C]" />
            )}
            <span>Security Status</span>
          </span>
          <span
            className={`w-2 h-2 rounded-full ${
              hasThreat ? 'bg-[#FF304C] animate-ping' : 'bg-[#FF304C]'
            }`}
          />
        </div>

        {/* Large Semicircular Gauge Indicator */}
        <div className="flex flex-col items-center py-1">
          <svg viewBox="0 0 140 78" className="w-32 h-[72px]">
            <path
              d="M 16 68 A 54 54 0 0 1 124 68"
              fill="none"
              stroke="rgba(255,255,255,0.10)"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M 16 68 A 54 54 0 0 1 124 68"
              fill="none"
              stroke={arcFillColor}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray="170"
              strokeDashoffset={!gatewayHealthy ? '140' : hasThreat ? '36' : '18'}
              style={{
                filter: hasThreat
                  ? 'drop-shadow(0 0 8px rgba(255,48,76,0.75))'
                  : 'drop-shadow(0 0 6px rgba(255,255,255,0.35))',
                transition: 'stroke-dashoffset 0.45s ease',
              }}
            />
            <circle
              cx="70"
              cy="64"
              r="14"
              fill={hasThreat ? 'rgba(255,48,76,0.18)' : 'rgba(255,255,255,0.06)'}
              stroke={hasThreat ? '#FF304C' : 'rgba(255,255,255,0.18)'}
              strokeWidth="1.5"
            />
          </svg>

          <div
            className={`text-sm font-bold -mt-2 ${
              hasThreat ? 'text-[#FF304C]' : 'text-[#F8F8FA]'
            }`}
          >
            {statusTitle}
          </div>
          <p className="text-[11px] text-[#A7A7B5] text-center leading-relaxed mt-1">
            {statusDesc}
          </p>
        </div>
      </div>

      {/* CARD B — RECENT SECURITY EVENTS */}
      <div className="glass-panel rounded-[26px] p-4 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#F8F8FA]">Recent Security Events</span>
          <button
            type="button"
            onClick={onViewAllSecurity}
            className="inline-flex items-center space-x-1 text-[11px] text-[#FF304C] hover:text-[#FF6B81] font-medium transition"
          >
            <span>View All</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        {mergedEvents.length === 0 ? (
          <div className="py-4 text-center text-[11px] text-[#A7A7B5]">
            No security events recorded yet in this session.
          </div>
        ) : (
          <div className="space-y-2">
            {mergedEvents.slice(0, 4).map((item) => {
              const isAlert = item.kind === 'INJECTION' || item.kind === 'BLOCK';
              return (
                <div
                  key={item.id}
                  onClick={onInspectDetails}
                  className={`p-2.5 rounded-2xl border cursor-pointer transition space-y-0.5 ${
                    isAlert
                      ? 'bg-[rgba(255,48,76,0.09)] border-[#FF304C]/35 hover:border-[#FF304C]/65'
                      : 'bg-white/[0.03] border-white/[0.07] hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center space-x-1.5 text-[11.5px] font-medium text-[#F8F8FA] truncate">
                      {item.kind === 'INJECTION' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-[#FF304C] shrink-0" />
                      ) : item.kind === 'BLOCK' ? (
                        <ShieldAlert className="w-3.5 h-3.5 text-[#FF304C] shrink-0" />
                      ) : item.kind === 'APPROVAL' ? (
                        <Clock className="w-3.5 h-3.5 text-[#FF304C] shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#A7A7B5] shrink-0" />
                      )}
                      <span className="truncate">{item.title}</span>
                    </span>
                    <span className="text-[10px] text-[#A7A7B5] shrink-0">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-mono text-[#A7A7B5] truncate pl-5">
                    {item.detail}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CARD C — TASK & PERMISSIONS (Derived Strictly From Active Task Contract) */}
      <div className="glass-panel rounded-[26px] p-4 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#F8F8FA] inline-flex items-center space-x-1.5">
            <Lock className="w-3.5 h-3.5 text-[#FF304C]" />
            <span>Task & Permissions</span>
          </span>
          {selectedTask && (
            <span className="text-[10px] font-mono text-[#A7A7B5] truncate max-w-[115px]">
              {selectedTask.task_id}
            </span>
          )}
        </div>

        {!selectedTask ? (
          <div className="text-[11px] text-[#A7A7B5] py-3 text-center">
            Select an active task to inspect its permission boundaries.
          </div>
        ) : (
          <div className="space-y-2 text-[11px]">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#A7A7B5] mb-1">
                Permitted Tools
              </div>
              <div className="flex flex-wrap gap-1">
                {selectedTask.permitted_tools.map((tool) => (
                  <span
                    key={tool}
                    className="px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-mono text-[#F8F8FA]"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="text-[10px] text-[#A7A7B5]">Read Scope</div>
                <div className="text-[10.5px] font-mono text-[#F8F8FA] truncate mt-0.5" title={readOps.join(', ')}>
                  {readOps.length > 0 ? readOps.join(', ') : 'None'}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <div className="text-[10px] text-[#A7A7B5]">Write Scope</div>
                <div className="text-[10.5px] font-mono text-[#F8F8FA] truncate mt-0.5" title={writeOps.join(', ')}>
                  {writeOps.length > 0 ? writeOps.join(', ') : 'Read-Only'}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#A7A7B5] mb-1">
                Restricted / Approval-Gated
              </div>
              <div className="text-[10.5px] font-mono text-[#FF8C9A] truncate" title={restrictedList.join(', ')}>
                {restrictedList.length > 0 ? restrictedList.slice(0, 3).join(', ') : 'Default-Deny Policy Active'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});
