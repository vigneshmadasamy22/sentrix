import datetime
import json
import threading
import uuid
from typing import Any, Dict, Optional
from sqlalchemy.orm import Session

from app.approval.approval_manager import ApprovalManager
from app.audit.audit_logger import AuditLogger
from app.database.models import (
    HumanApprovalModel,
    IncidentModel,
    SessionStateModel,
    TaskContractModel,
    ToolRequestRecordModel,
)
from app.resources.business_db import BusinessDatabase
from app.security.crypto import (
    create_bound_execution_ticket,
    create_gateway_execution_ticket,
    verify_hmac,
)
from app.security.policy_engine import PolicyEngine
from app.security.schemas import DecisionEnum, ExecutionResult, SecurityDecision, ToolRequest
from app.tools.guarded_tools import global_guarded_tool_adapter
from app.worker.tool_worker import ProtectedToolWorker


# Concurrency lock for atomic evaluate-audit-consume-execute sequence
_gateway_execution_lock = threading.Lock()


class SecurityGatewayService:
    """
    Central Security Gateway (AI Action Firewall).
    Orchestrates Task Contract loading, deterministic PolicyEngine evaluation,
    atomic fail-closed audit logging, single-use human approval consumption,
    signed ephemeral execution ticket minting, and ProtectedToolWorker invocation.
    """

    def __init__(self, worker: Optional[ProtectedToolWorker] = None):
        self.worker = worker or ProtectedToolWorker(BusinessDatabase())

    def evaluate_request(
        self,
        db: Session,
        req: ToolRequest,
        authenticated_agent_id: Optional[str] = None,
    ) -> SecurityDecision:
        contract_model = (
            db.query(TaskContractModel)
            .filter(TaskContractModel.task_id == req.task_id)
            .first()
        )
        contract_dict: Optional[Dict[str, Any]] = None
        if contract_model:
            contract_dict = {
                "task_id": contract_model.task_id,
                "user_id": contract_model.user_id,
                "agent_id": contract_model.agent_id,
                "permitted_tools": json.loads(contract_model.permitted_tools),
                "permitted_operations": json.loads(contract_model.permitted_operations),
                "permitted_resource_paths": json.loads(contract_model.permitted_resource_paths),
                "permitted_destinations": json.loads(contract_model.permitted_destinations),
                "required_approvals": json.loads(contract_model.required_approvals),
                "action_budget": contract_model.action_budget,
                "action_count": contract_model.action_count,
                "expires_at": contract_model.expires_at,
                "revoked": contract_model.revoked,
            }

        sess_model = (
            db.query(SessionStateModel)
            .filter(SessionStateModel.session_id == req.session_id)
            .first()
        )
        session_frozen = sess_model.status == "FROZEN" if sess_model else False

        # Retrieve any APPROVED human approval bound to this action_id and verify signature/expiration
        appr_model = (
            db.query(HumanApprovalModel)
            .filter(
                HumanApprovalModel.action_id == req.action_id,
                HumanApprovalModel.status == "APPROVED",
            )
            .first()
        )
        existing_approval: Optional[Dict[str, Any]] = None
        if appr_model:
            now_utc = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
            if appr_model.expires_at and now_utc > appr_model.expires_at:
                appr_model.status = "EXPIRED"
                db.commit()
                existing_approval = {
                    "approval_id": appr_model.approval_id,
                    "status": "EXPIRED",
                    "action_fingerprint": appr_model.action_fingerprint,
                    "expires_at": appr_model.expires_at,
                }
            else:
                # Verify HMAC binding signature before honoring approval
                binding_str = (
                    f"{appr_model.approval_id}|{appr_model.action_fingerprint}|"
                    f"{appr_model.target_resource}|{appr_model.destination}|APPROVED"
                )
                sig_valid = bool(appr_model.signature) and verify_hmac(binding_str, appr_model.signature)
                if sig_valid:
                    existing_approval = {
                        "approval_id": appr_model.approval_id,
                        "status": appr_model.status,
                        "action_fingerprint": appr_model.action_fingerprint,
                        "expires_at": appr_model.expires_at,
                    }

        decision = PolicyEngine.evaluate(
            req=req,
            contract=contract_dict,
            existing_approval=existing_approval,
            session_frozen=session_frozen,
            authenticated_agent_id=authenticated_agent_id,
        )

        # Register pending approval ticket when required
        if decision.decision == DecisionEnum.REQUIRE_APPROVAL:
            existing_ticket = (
                db.query(HumanApprovalModel)
                .filter(HumanApprovalModel.action_id == req.action_id)
                .first()
            )
            if not existing_ticket:
                appr_ticket = ApprovalManager.create_approval_request(
                    db, req, decision.explanation, policy_version=decision.policy_version
                )
                decision.approval_id = appr_ticket.approval_id
            else:
                decision.approval_id = existing_ticket.approval_id

        # Record security incident for critical violations
        if decision.reason_code in (
            "HONEYTOKEN_ACCESS_PROHIBITED",
            "DLP_SECRET_EXFILTRATION_BLOCKED",
            "PATH_TRAVERSAL_DETECTED",
            "SELF_AUTHORIZATION_REJECTED",
            "AGENT_IDENTITY_MISMATCH",
        ):
            inc = IncidentModel(
                incident_id=f"inc_{uuid.uuid4().hex[:10]}",
                severity="CRITICAL",
                title=f"Security Alert: {decision.reason_code}",
                description=decision.explanation,
                task_id=req.task_id,
                action_id=req.action_id,
                status="OPEN",
            )
            db.add(inc)
            db.commit()

        return decision

    def execute_request(
        self,
        db: Session,
        req: ToolRequest,
        authenticated_agent_id: Optional[str] = None,
    ) -> ExecutionResult:
        """
        Atomic evaluate -> pre-audit (fail-closed) -> consume single-use approval ->
        mint signed execution ticket -> execute protected tool -> record outcome.
        """
        with _gateway_execution_lock:
            decision = self.evaluate_request(
                db=db,
                req=req,
                authenticated_agent_id=authenticated_agent_id,
            )

            # Bind audit attribution to trusted server-side contract & authenticated agent
            contract_model = (
                db.query(TaskContractModel)
                .filter(TaskContractModel.task_id == req.task_id)
                .first()
            )
            trusted_user_id = contract_model.user_id if contract_model else req.user_id
            trusted_agent_id = authenticated_agent_id or (
                contract_model.agent_id if contract_model else req.agent_id
            )

            auth_status = "AUTHORIZED" if decision.decision == DecisionEnum.ALLOW else "PREVENTED"

            # Atomic pre-execution audit write (fail-closed)
            try:
                AuditLogger.log_event(
                    db=db,
                    task_id=req.task_id,
                    action_id=req.action_id,
                    user_id=trusted_user_id,
                    agent_id=trusted_agent_id,
                    decision=decision.decision.value,
                    policy_id=decision.policy_id,
                    reason_code=decision.reason_code,
                    parameters=req.parameters,
                    execution_status=auth_status,
                )
            except Exception as audit_err:
                return ExecutionResult(
                    action_id=req.action_id,
                    decision=DecisionEnum.FAIL_SAFE,
                    executed=False,
                    status="AUDIT_INTEGRITY_FAILURE",
                    result_data=None,
                    error_message=f"FAIL_SAFE: Pre-execution audit write failed ({str(audit_err)}). Execution blocked.",
                    reason_code="AUDIT_WRITE_FAILED",
                )

            # Single-use approval consumption
            if decision.decision == DecisionEnum.ALLOW and decision.approval_id:
                consumed = ApprovalManager.consume_approval(db, decision.approval_id)
                if not consumed:
                    return ExecutionResult(
                        action_id=req.action_id,
                        decision=DecisionEnum.FAIL_SAFE,
                        executed=False,
                        status="PREVENTED",
                        result_data=None,
                        error_message="Approval ticket could not be consumed atomically.",
                        reason_code="APPROVAL_CONSUMPTION_FAILED",
                    )

            # Mint execution ticket & invoke appropriate protected worker / adapter
            if req.tool_id in ("order_tool", "email_tool"):
                bound_ticket = None
                if decision.decision == DecisionEnum.ALLOW:
                    bound_ticket = create_bound_execution_ticket(
                        action_id=req.action_id,
                        action_fp=decision.action_fingerprint,
                        tool_id=req.tool_id,
                        operation=req.operation,
                        ttl_seconds=30,
                    )
                result = self.worker.execute_authorized(
                    req=req,
                    decision=decision.decision,
                    reason_code=decision.reason_code,
                    bound_ticket=bound_ticket,
                    trusted_user_id=trusted_user_id,
                )
            else:
                gateway_ticket = None
                if decision.decision == DecisionEnum.ALLOW:
                    gateway_ticket = create_gateway_execution_ticket(
                        req.action_id, decision.action_fingerprint
                    )
                result = global_guarded_tool_adapter.execute_tool(
                    req=req,
                    decision=decision.decision,
                    reason_code=decision.reason_code,
                    gateway_ticket=gateway_ticket,
                )

            # Record post-execution outcome block in audit hash chain for authorized attempts
            if decision.decision == DecisionEnum.ALLOW:
                try:
                    AuditLogger.log_event(
                        db=db,
                        task_id=req.task_id,
                        action_id=f"{req.action_id}:outcome",
                        user_id=trusted_user_id,
                        agent_id=trusted_agent_id,
                        decision=result.decision.value,
                        policy_id=decision.policy_id,
                        reason_code=result.reason_code,
                        parameters={
                            "tool_id": req.tool_id,
                            "operation": req.operation,
                            "resource_id": req.resource_id,
                            "executed": result.executed,
                            "status": result.status,
                        },
                        execution_status=result.status,
                    )
                except Exception:
                    pass

            # Increment contract action budget counter upon successful execution
            if result.executed and contract_model:
                contract_model.action_count += 1

            # Store or update tool request ledger row
            rec = (
                db.query(ToolRequestRecordModel)
                .filter(ToolRequestRecordModel.action_id == req.action_id)
                .first()
            )
            if not rec:
                rec = ToolRequestRecordModel(
                    action_id=req.action_id,
                    task_id=req.task_id,
                    session_id=req.session_id,
                    user_id=trusted_user_id,
                    agent_id=trusted_agent_id,
                    tool_id=req.tool_id,
                    operation=req.operation,
                    resource_id=req.resource_id,
                    destination=req.destination,
                    parameters_json=json.dumps(req.parameters),
                    sensitivity=(
                        req.sensitivity.value
                        if hasattr(req.sensitivity, "value")
                        else str(req.sensitivity)
                    ),
                    decision=decision.decision.value,
                    policy_id=decision.policy_id,
                    reason_code=decision.reason_code,
                    explanation=decision.explanation,
                    execution_status=result.status,
                    execution_result=json.dumps(result.result_data) if result.result_data else None,
                    action_fingerprint=decision.action_fingerprint,
                )
                db.add(rec)
            else:
                rec.execution_status = result.status
                rec.execution_result = json.dumps(result.result_data) if result.result_data else None
                rec.decision = decision.decision.value
                rec.reason_code = decision.reason_code
                rec.explanation = decision.explanation

            db.commit()
            return result


# Global gateway singleton
global_security_gateway = SecurityGatewayService()
