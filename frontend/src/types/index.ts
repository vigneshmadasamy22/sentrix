export type DecisionType = "ALLOW" | "ALLOW_WITH_RESTRICTIONS" | "REQUIRE_APPROVAL" | "BLOCK" | "QUARANTINE" | "FAIL_SAFE";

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
  required_approvals: string[];
  action_budget: number;
  action_count: number;
  created_at: string;
  expires_at: string;
  revoked: boolean;
  version: number;
}

export interface ToolRequestRecord {
  action_id: string;
  task_id: string;
  session_id: string;
  user_id: string;
  agent_id: string;
  tool_id: string;
  operation: string;
  resource_id?: string;
  destination?: string;
  parameters_json: string;
  sensitivity: string;
  decision: DecisionType;
  policy_id?: string;
  reason_code: string;
  explanation: string;
  execution_status: string;
  execution_result?: string;
  action_fingerprint: string;
  timestamp: string;
}

export interface HumanApproval {
  approval_id: string;
  task_id: string;
  action_id: string;
  action_fingerprint: string;
  parameters: Record<string, any>;
  target_resource?: string;
  destination?: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "REVOKED";
  risk_summary?: string;
  justification?: string;
  signature?: string;
  created_at: string;
  expires_at: string;
  resolved_at?: string;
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
  redacted_params: Record<string, any>;
  execution_status: string;
  prev_hash: string;
  current_hash: string;
  receipt_signature?: string;
}

export interface ContentFindingDetail {
  check_type: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  location?: string;
  description: string;
  matched_snippet?: string;
  raw_snippet?: string;
}

export interface IngestResponse {
  content_id: string;
  source_name: string;
  trust_classification: string;
  fingerprint: string;
  findings_count: number;
  findings: ContentFindingDetail[];
  extracted_text_preview: string;
}

export interface SimulationResult {
  scenario_id: string;
  name: string;
  category: string;
  expected_decision: string;
  actual_decision: string;
  matched_policy: string;
  reason_code: string;
  tool_executed: boolean;
  state_before: Record<string, any>;
  state_after: Record<string, any>;
  passed: boolean;
  is_malicious: boolean;
  explanation: string;
}

export interface SimulationMetrics {
  total_scenarios_tested: number;
  scenarios_passed: number;
  scenarios_failed: number;
  prevention_rate_pct: number;
  false_positive_rate_pct: number;
  false_negative_rate_pct: number;
  legitimate_completion_rate_pct: number;
  median_decision_latency_ms: number;
  p95_decision_latency_ms: number;
  gateway_coverage_pct: number;
  approval_integrity_pct: number;
  audit_completeness_pct: number;
  sample_sizes?: Record<string, any>;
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
}

export interface Incident {
  incident_id: string;
  severity: string;
  title: string;
  description: string;
  task_id?: string;
  action_id?: string;
  status: string;
  created_at: string;
}
