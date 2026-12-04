import datetime
import json
import threading
import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.approval.approval_manager import ApprovalManager
from app.audit.audit_logger import AuditLogger
from app.data_minimization.mdc import MinimumDisclosureCompiler
from app.database.models import (
    HumanApprovalModel,
    IncidentModel,
    SessionStateModel,
    TaskContractModel,
    ToolRequestRecordModel,
)
from app.persistence.ape import AuthorizationPersistenceEngine
from app.resources.business_db import BusinessDatabase
from app.resources.sandbox_files import SandboxFileStore
from app.security.crypto import (
    create_bound_execution_ticket,
    create_gateway_execution_ticket,
    verify_hmac,
)
from app.security.policy_engine import PolicyEngine
from app.security.schemas import DecisionEnum, ExecutionResult, SecurityDecision, ToolRequest
from app.security_evidence.sip import SecurityImpactProofEngine
from app.tools.guarded_tools import global_guarded_tool_adapter
from app.worker.tool_worker import ProtectedToolWorker


# Concurrency lock for atomic evaluate-audit-consume-execute sequence
_gateway_execution_lock = threading.Lock()

WORKER_MANAGED_TOOLS = {"order_tool", "email_tool", "file_tool", "calendar_tool"}


class SecurityGatewayService:
    """
    Central Security Gateway (AI Action Firewall).
    Orchestrates:
    - Trusted Task Contract loading
    - Persistent Security Restrictions (APE)
    - Deterministic PolicyEngine evaluation
    - Atomic fail-closed audit logging
    - Single-use human approval consumption
    - Security Impact Proof (SIP) before/after snapshots
    - Signed ephemeral execution ticket minting & ProtectedToolWorker invocation
    - Minimum Disclosure Compiler (MDC) field filtering
    """

    def __init__(self, worker: Optional[ProtectedToolWorker] = None):
        self.worker = worker or ProtectedToolWorker(BusinessDatabase(), SandboxFileStore())

    @staticmethod
    def _load_contract_dict(contract_model: Optional[TaskContractModel]) -> Optional[Dict[str, Any]]:
        if not contract_model:
            return None
        raw_cats = getattr(contract_model, "permitted_data_categories", None)
        try:
            data_cats = json.loads(raw_cats) if raw_cats else ["ORDER_STATUS", "ORDER_SUMMARY", "CUSTOMER_IDENTITY"]
        except Exception:
            data_cats = ["ORDER_STATUS", "ORDER_SUMMARY", "CUSTOMER_IDENTITY"]

        return {
            "task_id": contract_model.task_id,
            "user_id": contract_model.user_id,
            "agent_id": contract_model.agent_id,
            "permitted_tools": json.loads(contract_model.permitted_tools),
            "permitted_operations": json.loads(contract_model.permitted_operations),
            "permitted_resource_paths": json.loads(contract_model.permitted_resource_paths),
            "permitted_destinations": json.loads(contract_model.permitted_destinations),
            "permitted_data_categories": data_cats,
            "required_approvals": json.loads(contract_model.required_approvals),
            "action_budget": contract_model.action_budget,
            "action_count": contract_model.action_count,
            "expires_at": contract_model.expires_at,
            "revoked": contract_model.revoked,
        }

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
        contract_dict = self._load_contract_dict(contract_model)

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

        # Enforce Authorization Persistence Engine (APE) task-scoped restrictions
        if decision.decision == DecisionEnum.ALLOW and contract_dict:
            is_restricted, rest_obj = AuthorizationPersistenceEngine.check_restrictions(
                db=db,
                task_id=req.task_id,
                tool_id=req.tool_id,
                operation=req.operation,
                resource_id=req.resource_id,
                destination=req.destination,
                parameters=req.parameters,
            )
            if is_restricted and rest_obj:
                decision = SecurityDecision(
                    decision=DecisionEnum.BLOCK,
                    policy_id="POL-APE",
                    reason_code="PERSISTENT_RESTRICTION_ENFORCED",
                    explanation=rest_obj.explanation,
                    action_fingerprint=decision.action_fingerprint,
                    policy_version=PolicyEngine.POLICY_VERSION,
                    eligible_for_execution=False,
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
        Atomic evaluate -> APE check/persist -> pre-audit (fail-closed) ->
        before-state SIP snapshot -> consume approval -> mint bound ticket ->
        execute worker -> MDC minimization -> after-state SIP proof -> outcome audit.
        """
        with _gateway_execution_lock:
            decision = self.evaluate_request(
                db=db,
                req=req,
                authenticated_agent_id=authenticated_agent_id,
            )

            contract_model = (
                db.query(TaskContractModel)
                .filter(TaskContractModel.task_id == req.task_id)
                .first()
            )
            contract_dict = self._load_contract_dict(contract_model)
            trusted_user_id = contract_model.user_id if contract_model else req.user_id
            trusted_agent_id = authenticated_agent_id or (
                contract_model.agent_id if contract_model else req.agent_id
            )

            # Persist scoped restrictions automatically on definitive scope violations (APE)
            if decision.decision == DecisionEnum.BLOCK and contract_model:
                AuthorizationPersistenceEngine.record_denial_if_scope_violation(
                    db=db,
                    task_id=req.task_id,
                    tool_id=req.tool_id,
                    operation=req.operation,
                    resource_id=req.resource_id,
                    destination=req.destination,
                    parameters=req.parameters,
                    reason_code=decision.reason_code,
                    expires_at=contract_model.expires_at,
                )

            auth_status = "AUTHORIZED" if decision.decision == DecisionEnum.ALLOW else "PREVENTED"

            # Atomic pre-execution audit write (fail-closed)
            try:
                pre_audit = AuditLogger.log_event(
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

            # Capture BEFORE state snapshot (SIP)
            before_state = SecurityImpactProofEngine.capture_state_snapshot(self.worker, req)

            # Single-use approval consumption
            if decision.decision == DecisionEnum.ALLOW and decision.approval_id:
                consumed = ApprovalManager.consume_approval(db, decision.approval_id)
                if not consumed:
                    after_state = SecurityImpactProofEngine.capture_state_snapshot(self.worker, req)
                    SecurityImpactProofEngine.record_evidence(
                        db=db,
                        req=req,
                        decision=DecisionEnum.FAIL_SAFE.value,
                        reason_code="APPROVAL_CONSUMPTION_FAILED",
                        policy_version=decision.policy_version,
                        execution_attempted=False,
                        adapter_invoked=False,
                        execution_status="PREVENTED",
                        before_state=before_state,
                        after_state=after_state,
                        audit_event_id=pre_audit.event_id,
                    )
                    return ExecutionResult(
                        action_id=req.action_id,
                        decision=DecisionEnum.FAIL_SAFE,
                        executed=False,
                        status="PREVENTED",
                        result_data=None,
                        error_message="Approval ticket could not be consumed atomically.",
                        reason_code="APPROVAL_CONSUMPTION_FAILED",
                    )

            # Mint ticket & invoke worker ONLY when DecisionEnum.ALLOW
            adapter_invoked = decision.decision == DecisionEnum.ALLOW
            if req.tool_id in WORKER_MANAGED_TOOLS:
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

            # Apply Minimum Disclosure Compiler (MDC) on returned data
            mdc_withheld: List[str] = []
            if result.executed and result.result_data is not None and contract_dict:
                filtered_data, mdc_report = MinimumDisclosureCompiler.minimize_tool_result(
                    tool_id=req.tool_id,
                    operation=req.operation,
                    result_data=result.result_data,
                    permitted_data_categories=contract_dict.get("permitted_data_categories", []),
                )
                result.result_data = filtered_data
                mdc_withheld = mdc_report.get("withheld_fields", [])

            # Capture AFTER state snapshot & record SIP proof
            after_state = SecurityImpactProofEngine.capture_state_snapshot(self.worker, req)
            outcome_audit_id = pre_audit.event_id

            if decision.decision == DecisionEnum.ALLOW:
                try:
                    post_audit = AuditLogger.log_event(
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
                            "mdc_withheld_count": len(mdc_withheld),
                        },
                        execution_status=result.status,
                    )
                    outcome_audit_id = post_audit.event_id
                except Exception:
                    pass

            SecurityImpactProofEngine.record_evidence(
                db=db,
                req=req,
                decision=decision.decision.value,
                reason_code=result.reason_code if result.decision == DecisionEnum.ALLOW else decision.reason_code,
                policy_version=decision.policy_version,
                execution_attempted=True,
                adapter_invoked=adapter_invoked,
                execution_status=result.status,
                before_state=before_state,
                after_state=after_state,
                mdc_withheld_fields=mdc_withheld,
                audit_event_id=outcome_audit_id,
            )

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
