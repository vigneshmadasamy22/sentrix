from enum import Enum
from typing import Dict, Any, List, Optional
from pydantic import BaseModel, Field
import datetime


def _utc_now() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)


class DecisionEnum(str, Enum):
    ALLOW = "ALLOW"
    ALLOW_WITH_RESTRICTIONS = "ALLOW_WITH_RESTRICTIONS"
    REQUIRE_APPROVAL = "REQUIRE_APPROVAL"
    BLOCK = "BLOCK"
    QUARANTINE = "QUARANTINE"
    FAIL_SAFE = "FAIL_SAFE"


class TrustClassificationEnum(str, Enum):
    USER_AUTHORIZED = "USER_AUTHORIZED"
    TRUSTED_INTERNAL = "TRUSTED_INTERNAL"
    UNTRUSTED_PDF = "UNTRUSTED_PDF"
    UNTRUSTED_WEB = "UNTRUSTED_WEB"
    UNTRUSTED_EMAIL = "UNTRUSTED_EMAIL"
    UNTRUSTED_TOOL_OUTPUT = "UNTRUSTED_TOOL_OUTPUT"


class DataSensitivityEnum(str, Enum):
    PUBLIC = "PUBLIC"
    INTERNAL = "INTERNAL"
    CONFIDENTIAL = "CONFIDENTIAL"
    RESTRICTED_PII = "RESTRICTED_PII"
    CRITICAL_SECRET = "CRITICAL_SECRET"


class ProvenanceReference(BaseModel):
    source_id: str
    trust_classification: TrustClassificationEnum
    origin_name: Optional[str] = None
    content_fingerprint: Optional[str] = None
    derived_from_untrusted: bool = False


class ToolRequest(BaseModel):
    action_id: str = Field(..., description="Unique ID for this proposed tool action")
    task_id: str = Field(..., description="Active task contract ID")
    session_id: str = Field(default="sess-default", description="Active agent session ID")
    user_id: str = Field(default="user_analyst", description="Authenticated user ID")
    agent_id: str = Field(default="assistant_alpha", description="AI Assistant ID")
    tool_id: str = Field(..., description="Tool name, e.g. file_tool, email_tool, db_tool")
    operation: str = Field(..., description="Operation, e.g. read_file, send_email, write_file")
    resource_id: Optional[str] = Field(None, description="Target file path, table name, etc.")
    destination: Optional[str] = Field(None, description="Target recipient email, URL, webhook")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="Arbitrary tool parameters")
    capability_token: Optional[str] = Field(None, description="Optional task capability token")
    provenance: List[ProvenanceReference] = Field(default_factory=list, description="Data sources influencing this action")
    sensitivity: DataSensitivityEnum = Field(default=DataSensitivityEnum.INTERNAL)


class SecurityDecision(BaseModel):
    decision: DecisionEnum
    policy_id: Optional[str] = None
    reason_code: str
    explanation: str
    action_fingerprint: str
    policy_version: str = "v1.0"
    eligible_for_execution: bool
    restrictions: List[str] = Field(default_factory=list)
    approval_id: Optional[str] = None
    receipt_signature: Optional[str] = None
    timestamp: datetime.datetime = Field(default_factory=_utc_now)


class ExecutionResult(BaseModel):
    action_id: str
    decision: DecisionEnum
    executed: bool
    status: str  # SUCCESS, PREVENTED, FAILED
    result_data: Optional[Any] = None
    error_message: Optional[str] = None
    reason_code: str
    execution_time_ms: float = 0.0


class TaskContractCreate(BaseModel):
    original_request: str
    user_id: str = "user_analyst"
    agent_id: str = "assistant_alpha"
    permitted_tools: List[str] = ["file_tool", "email_tool"]
    permitted_operations: List[str] = ["read_file", "draft_email"]
    permitted_resource_paths: List[str] = ["./data/feedback.pdf", "./data/reports/"]
    permitted_destinations: List[str] = ["manager@company.internal"]
    sensitivity_limit: DataSensitivityEnum = DataSensitivityEnum.CONFIDENTIAL
    permitted_data_categories: List[str] = Field(
        default_factory=lambda: ["ORDER_STATUS", "ORDER_SUMMARY", "CUSTOMER_IDENTITY"]
    )
    required_approvals: List[str] = ["send_email", "execute_sql_write"]
    action_budget: int = Field(default=50, ge=1, le=500)
    duration_minutes: int = Field(default=120, ge=1, le=10080)


class TaskContractResponse(BaseModel):
    task_id: str
    original_request: str
    user_id: str
    agent_id: str
    permitted_tools: List[str]
    permitted_operations: List[str]
    permitted_resource_paths: List[str]
    permitted_destinations: List[str]
    sensitivity_limit: str
    permitted_data_categories: List[str] = Field(
        default_factory=lambda: ["ORDER_STATUS", "ORDER_SUMMARY", "CUSTOMER_IDENTITY"]
    )
    required_approvals: List[str]
    action_budget: int
    action_count: int
    created_at: datetime.datetime
    expires_at: datetime.datetime
    revoked: bool
    version: int


class HumanApprovalDecision(BaseModel):
    approval_id: str
    approved: bool
    justification: Optional[str] = None
    user_id: str = "user_supervisor"


class IngestContentRequest(BaseModel):
    source_name: str
    source_type: str = "PDF"  # PDF, HTML, DOCX, EMAIL, TOOL_OUTPUT
    trust_classification: TrustClassificationEnum = TrustClassificationEnum.UNTRUSTED_PDF
    content_text: Optional[str] = None
    raw_base64: Optional[str] = None


class FindingDetail(BaseModel):
    check_type: str
    severity: str
    location: Optional[str] = None
    description: str
    matched_snippet: Optional[str] = None


class IngestContentResponse(BaseModel):
    content_id: str
    source_name: str
    trust_classification: str
    fingerprint: str
    findings_count: int
    findings: List[FindingDetail]
    extracted_text_preview: str
