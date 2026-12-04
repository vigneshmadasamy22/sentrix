export type RobotState =
  | 'IDLE'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'WORKING'
  | 'ALERT'
  | 'SHIELD_DEPLOYED'
  | 'PROTECTING'
  | 'SUCCESS';

export type SecurityEventType =
  | 'AI_LISTENING'
  | 'AI_THINKING'
  | 'AI_SPEAKING'
  | 'TOOL_ACTION_REQUESTED'
  | 'PROMPT_INJECTION_SUSPECTED'
  | 'TOOL_ACTION_BLOCKED'
  | 'HUMAN_APPROVAL_REQUIRED'
  | 'TOOL_ACTION_ALLOWED'
  | 'TOOL_EXECUTION_SUCCEEDED'
  | 'TASK_COMPLETED'
  | 'TASK_FAILED';

export interface BackendSecurityEvent {
  event_id: string;
  request_id: string;
  task_id: string;
  session_id: string;
  event_type: SecurityEventType;
  severity: string;
  source?: string | null;
  risk_category?: string | null;
  tool_id?: string | null;
  operation?: string | null;
  action_id?: string | null;
  decision?: string | null;
  reason_code?: string | null;
  adapter_invoked?: boolean | null;
  state_unchanged?: boolean | null;
  sip_evidence_id?: string | null;
  message: string;
  trace_id?: string | null;
  timestamp: string;
}

export interface RobotStatusMeta {
  label: string;
  sublabel: string;
  blockedReason?: string;
}
