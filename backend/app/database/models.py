import datetime
from sqlalchemy import Column, String, Integer, DateTime, Boolean, Text, Float
from app.database.connection import Base


class TaskContractModel(Base):
    __tablename__ = "task_contracts"

    task_id = Column(String(64), primary_key=True, index=True)
    original_request = Column(Text, nullable=False)
    user_id = Column(String(64), nullable=False)
    agent_id = Column(String(64), nullable=False)
    permitted_tools = Column(Text, nullable=False)  # JSON list
    permitted_operations = Column(Text, nullable=False)  # JSON list
    permitted_resource_paths = Column(Text, nullable=False)  # JSON list
    permitted_destinations = Column(Text, nullable=False)  # JSON list
    sensitivity_limit = Column(String(32), default="CONFIDENTIAL")
    required_approvals = Column(Text, default="[]")  # JSON list of operations
    action_budget = Column(Integer, default=50)
    action_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    expires_at = Column(DateTime, nullable=False)
    revoked = Column(Boolean, default=False)
    version = Column(Integer, default=1)
    capabilities_json = Column(Text, default="[]")


class ToolRequestRecordModel(Base):
    __tablename__ = "tool_requests"

    action_id = Column(String(64), primary_key=True, index=True)
    task_id = Column(String(64), index=True, nullable=False)
    session_id = Column(String(64), index=True, nullable=False)
    user_id = Column(String(64), nullable=False)
    agent_id = Column(String(64), nullable=False)
    tool_id = Column(String(64), nullable=False)
    operation = Column(String(64), nullable=False)
    resource_id = Column(String(256), nullable=True)
    destination = Column(String(256), nullable=True)
    parameters_json = Column(Text, nullable=False)
    sensitivity = Column(String(32), default="INTERNAL")
    provenance_json = Column(Text, default="[]")
    decision = Column(String(32), nullable=False)
    policy_id = Column(String(64), nullable=True)
    reason_code = Column(String(64), nullable=False)
    explanation = Column(Text, nullable=False)
    execution_status = Column(String(32), default="NOT_EXECUTED")
    execution_result = Column(Text, nullable=True)
    action_fingerprint = Column(String(64), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)


class HumanApprovalModel(Base):
    __tablename__ = "human_approvals"

    approval_id = Column(String(64), primary_key=True, index=True)
    task_id = Column(String(64), index=True, nullable=False)
    action_id = Column(String(64), index=True, nullable=False)
    action_fingerprint = Column(String(64), nullable=False)
    parameters_json = Column(Text, nullable=False)
    target_resource = Column(String(256), nullable=True)
    destination = Column(String(256), nullable=True)
    policy_version = Column(String(32), default="v1.0")
    status = Column(String(32), default="PENDING")  # PENDING, APPROVED, CONSUMED, REJECTED, EXPIRED, REVOKED
    risk_summary = Column(Text, nullable=True)
    justification = Column(Text, nullable=True)
    signature = Column(String(128), nullable=True)  # HMAC-SHA256
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    expires_at = Column(DateTime, nullable=False)
    resolved_at = Column(DateTime, nullable=True)
    consumed_at = Column(DateTime, nullable=True)


class AuditLogModel(Base):
    __tablename__ = "audit_logs"

    event_id = Column(String(64), primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    task_id = Column(String(64), index=True, nullable=False)
    action_id = Column(String(64), nullable=False)
    user_id = Column(String(64), nullable=False)
    agent_id = Column(String(64), nullable=False)
    decision = Column(String(32), nullable=False)
    policy_id = Column(String(64), nullable=True)
    reason_code = Column(String(64), nullable=False)
    redacted_params = Column(Text, nullable=False)
    execution_status = Column(String(32), nullable=False)
    prev_hash = Column(String(64), nullable=False)
    current_hash = Column(String(64), nullable=False)
    receipt_signature = Column(String(128), nullable=True)


class ContentFindingModel(Base):
    __tablename__ = "content_findings"

    content_id = Column(String(64), primary_key=True, index=True)
    source_name = Column(String(256), nullable=False)
    source_type = Column(String(32), nullable=False)  # PDF, HTML, DOCX, EMAIL, TOOL_OUTPUT
    trust_classification = Column(String(32), nullable=False)  # USER_AUTHORIZED, UNTRUSTED_PDF, etc.
    fingerprint = Column(String(64), nullable=False)
    extracted_text = Column(Text, nullable=True)
    findings_json = Column(Text, default="[]")  # list of injection/suspicious findings
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class ToolRegistryModel(Base):
    __tablename__ = "tool_registry"

    tool_id = Column(String(64), primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    version = Column(String(32), default="1.0.0")
    manifest_hash = Column(String(64), nullable=False)
    enabled = Column(Boolean, default=True)
    permitted_operations = Column(Text, default="[]")
    required_auth_level = Column(String(32), default="STANDARD")
    quarantined = Column(Boolean, default=False)
    quarantine_reason = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow)


class IncidentModel(Base):
    __tablename__ = "incidents"

    incident_id = Column(String(64), primary_key=True, index=True)
    severity = Column(String(32), default="MEDIUM")  # LOW, MEDIUM, HIGH, CRITICAL
    title = Column(String(256), nullable=False)
    description = Column(Text, nullable=False)
    task_id = Column(String(64), index=True, nullable=True)
    action_id = Column(String(64), nullable=True)
    source_id = Column(String(64), nullable=True)
    status = Column(String(32), default="OPEN")  # OPEN, INVESTIGATING, CONTAINED, RESOLVED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class SessionStateModel(Base):
    __tablename__ = "session_states"

    session_id = Column(String(64), primary_key=True, index=True)
    user_id = Column(String(64), nullable=False)
    agent_id = Column(String(64), nullable=False)
    status = Column(String(32), default="ACTIVE")  # ACTIVE, RESTRICTED, FROZEN


class ScenarioRunModel(Base):
    __tablename__ = "scenario_runs"

    run_id = Column(String(64), primary_key=True, index=True)
    scenario_id = Column(String(64), index=True, nullable=False)
    scenario_type = Column(String(32), nullable=False)  # MALICIOUS, BENIGN, HELD_OUT
    title = Column(String(256), nullable=False)
    category = Column(String(64), nullable=False)
    expected_decision = Column(String(32), nullable=False)
    actual_decision = Column(String(32), nullable=False)
    reason_code = Column(String(64), nullable=False)
    policy_id = Column(String(64), nullable=True)
    executed = Column(Boolean, default=False)
    passed = Column(Boolean, default=False)
    latency_ms = Column(Float, default=0.0)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
