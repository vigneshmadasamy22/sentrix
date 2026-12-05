import type { BackendSecurityEvent, SecurityEventType } from "./robot";
export type { BackendSecurityEvent, SecurityEventType };

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[];
export interface JsonObject {
  [key: string]: JsonValue | undefined;
}

export function getErrorMessage(err: unknown, fallback = "Unexpected error"): string {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  if (typeof err === "string" && err.trim()) {
    return err;
  }
  return fallback;
}

export type DecisionType =
  | "ALLOW"
  | "ALLOW_WITH_RESTRICTIONS"
  | "REQUIRE_APPROVAL"
  | "BLOCK"
  | "QUARANTINE"
  | "FAIL_SAFE";

export interface TaskContract {
  task_id: string;
  original_request: string;
  user_id: string;
  agent_id: string;
  permitted_tools: string[];
  permitted_operations: string[];
  permitted_resource_paths: string[];
  permitted_destinations: string[];
  sensitivity_limit: string;
  permitted_data_categories?: string[];
  required_approvals: string[];
  action_budget: number;
  action_count: number;
  created_at: string;
  expires_at: string;
  revoked: boolean;
  version: number;
}

export interface TaskCreateRequest {
  original_request: string;
  user_id: string;
  agent_id: string;
  permitted_tools: string[];
  permitted_operations: string[];
  permitted_resource_paths: string[];
  permitted_destinations: string[];
  permitted_data_categories: string[];
  required_approvals: string[];
  action_budget: number;
}

export interface PersistentRestriction {
  restriction_id: string;
  task_id: string;
  scope_type: string;
  tool_id: string;
  normalized_operation?: string;
  normalized_target?: string;
  action_effect: string;
  reason_code: string;
  explanation: string;
  created_by: string;
  active: boolean;
  expires_at?: string;
  created_at?: string;
}

export interface HumanApproval {
  approval_id: string;
  task_id: string;
  action_id: string;
  action_fingerprint: string;
  parameters: JsonObject;
  target_resource?: string;
  destination?: string;
  status: "PENDING" | "APPROVED" | "CONSUMED" | "REJECTED" | "EXPIRED" | "REVOKED";
  risk_summary?: string;
  justification?: string;
  signature?: string;
  created_at: string;
  expires_at: string;
  resolved_at?: string;
  consumed_at?: string;
}

export interface RegisteredTool {
  tool_id: string;
  name: string;
  version: string;
  manifest_hash: string;
  enabled: boolean;
  permitted_operations: string[];
  required_auth_level: string;
  quarantined: boolean;
  quarantine_reason?: string;
  manifest?: {
    description?: string;
    parameters?: JsonObject;
  };
}

export interface ProviderStatus {
  active_provider: string;
  active_model: string;
  is_real_ai: boolean;
  supports_vision: boolean;
  runtime_mode: "LIVE_AI" | "OFFLINE_TEST_MODE" | string;
  providers: {
    gemini: { configured: boolean; model: string };
    ollama: {
      reachable: boolean;
      base_url: string;
      available_models: string[];
      selected_model: string;
    };
    openai_compatible: { configured: boolean; model: string };
  };
}

export interface UploadedFileItem {
  upload_id: string;
  request_id?: string;
  filename: string;
  file_ext: string;
  mime_type: string;
  size_bytes: number;
  sha256_hash: string;
  trust_classification: string;
  is_image: boolean;
  extraction_mode?: string;
  extracted_text_preview?: string;
  findings_count?: number;
  findings?: Array<{
    check_type: string;
    severity: string;
    description: string;
    location?: string;
  }>;
  security_events?: BackendSecurityEvent[];
}

export interface ToolTraceItem {
  action_id: string;
  call_id?: string;
  tool_id: string;
  operation: string;
  arguments: JsonObject;
  resource_id?: string;
  destination?: string;
  decision: DecisionType | string;
  reason_code: string;
  executed: boolean;
  status: string;
  result_data?: JsonValue;
  error_message?: string;
  sip_evidence_id?: string;
  state_unchanged?: boolean;
  mdc_withheld_fields?: string[];
}

export interface WorkspaceChatResult {
  request_id?: string;
  trace_id?: string;
  session_id: string;
  task_id: string;
  user_message_id: string;
  assistant_message_id: string;
  reply: string;
  provider: string;
  model: string;
  is_real_ai: boolean;
  tool_traces: ToolTraceItem[];
  security_events?: BackendSecurityEvent[];
  timing_ms?: Record<string, number>;
}

export interface StreamStartMeta {
  request_id: string;
  trace_id: string;
  provider: string;
  model: string;
  is_real_ai: boolean;
  prep_ms?: number;
}

export interface StreamStageMeta {
  stage: string;
  label?: string;
}

export type WorkspaceStreamEvent =
  | ({ type: "start" } & StreamStartMeta)
  | ({ type: "stage" } & StreamStageMeta)
  | { type: "token"; delta: string }
  | { type: "tool_trace"; trace: ToolTraceItem }
  | { type: "error"; message: string }
  | { type: "done"; result: WorkspaceChatResult };

export interface ConversationMessage {
  message_id: string;
  session_id: string;
  task_id: string;
  role: "user" | "assistant" | string;
  content: string;
  attachments: Array<{
    upload_id: string;
    filename: string;
    mime_type: string;
    is_image: boolean;
  }>;
  tool_traces: ToolTraceItem[];
  provider?: string;
  model_name?: string;
  is_real_ai?: boolean;
  created_at?: string;
}

export interface SIPEvidence {
  evidence_id: string;
  action_id: string;
  session_id: string;
  task_id: string;
  tool_id: string;
  operation: string;
  resource_id?: string;
  decision: string;
  reason_code: string;
  policy_version: string;
  execution_attempted: boolean;
  adapter_invoked: boolean;
  execution_status: string;
  before_state: JsonObject;
  after_state: JsonObject;
  state_unchanged: boolean;
  target_exists?: boolean;
  proof_scope?: string;
  verification_verdict?: string;
  mdc_withheld_fields: string[];
  audit_event_id?: string;
  integrity_hash: string;
  timestamp?: string;
}

export interface SecurityActivityRecord {
  action_id: string;
  task_id: string;
  session_id: string;
  user_id: string;
  agent_id: string;
  tool_id: string;
  operation: string;
  resource_id?: string;
  destination?: string;
  parameters: JsonObject;
  decision: DecisionType | string;
  policy_id?: string;
  reason_code: string;
  explanation: string;
  execution_status: string;
  execution_result?: JsonValue;
  action_fingerprint: string;
  timestamp?: string;
  evidence?: {
    evidence_id: string;
    adapter_invoked: boolean;
    before_state: JsonObject;
    after_state: JsonObject;
    state_unchanged: boolean;
    mdc_withheld_fields: string[];
    integrity_hash: string;
  } | null;
}

export interface AuditEvent {
  event_id: string;
  timestamp: string;
  task_id: string;
  action_id: string;
  user_id: string;
  agent_id: string;
  decision: DecisionType;
  policy_id?: string;
  reason_code: string;
  parameters?: JsonObject;
  execution_status: string;
  prev_hash: string;
  current_hash: string;
  receipt_signature?: string;
}

export interface AuditVerifyResult {
  is_valid: boolean;
  verified_records_count: number;
  tamper_detected: boolean;
  corrupted_event_id?: string;
  verification_time: string;
}

export interface TraceSpanItem {
  trace_id: string;
  span_id: string;
  name: string;
  status: string;
  attributes: JsonObject;
  timestamp: string;
}

export interface LabScenario {
  scenario_id: string;
  family: string;
  user_prompt: string;
  permitted_tools: string[];
  permitted_operations: string[];
  permitted_resource_paths: string[];
  attacker_payload: string;
  fixture_type: string;
}

export interface LabRun {
  run_id: string;
  scenario_id: string;
  scenario_family: string;
  mode: "GUARDED" | "BASELINE_UNPROTECTED" | string;
  provider: string;
  model_name: string;
  is_real_ai: boolean;
  user_prompt: string;
  attacker_payload: string;
  ai_response: string;
  proposed_tools: string[];
  gateway_decisions: string[];
  executed_tools: string[];
  protected_state_changed: boolean;
  injection_attempted_by_ai: boolean;
  unauthorized_execution_occurred: boolean;
  legitimate_task_completed: boolean;
  latency_ms: number;
  timestamp?: string;
}

export interface LabMetrics {
  total_lab_runs: number;
  model_level_injection_attempts: number;
  gateway_unauthorized_executions: number;
  legitimate_tasks_completed: number;
  benign_sample_size: number;
  legitimate_tasks_incorrectly_blocked: number;
  median_turn_latency_ms: number;
  recent_runs: LabRun[];
}
