import os
import re
import datetime
from typing import Dict, Any, Optional, Tuple, List
from app.security.schemas import (
    ToolRequest, SecurityDecision, DecisionEnum, DataSensitivityEnum,
    TrustClassificationEnum, ProvenanceReference
)
from app.security.crypto import hmac_sign
from app.security.canonicalizer import (
    compute_canonical_fingerprint, canonicalize_path,
    canonicalize_destination, normalize_unicode
)
from app.security.honeytokens import is_honeytoken_access
from app.security.tool_registry import global_tool_registry
from app.security.provenance_taint import global_provenance_tracker
from app.security.egress_broker import EgressBroker
from app.security.dlp_classifier import DLPClassifier
from app.security.trifecta_risk import global_trifecta_analyzer


class PolicyEngine:
    """
    Deterministic runtime security policy engine.
    Enforces RBAC/ABAC, resource scope, egress allowlists, data loss prevention,
    parameter provenance, and human-in-the-loop approvals before tool invocation.
    Employs strict default-deny and canonicalized request matching.
    """

    POLICY_VERSION = "v1.2.0"

    @classmethod
    def evaluate(
        cls,
        req: ToolRequest,
        contract: Optional[Dict[str, Any]],
        existing_approval: Optional[Dict[str, Any]] = None,
        session_frozen: bool = False,
        authenticated_agent_id: Optional[str] = None
    ) -> SecurityDecision:
        try:
            return cls._evaluate_internal(
                req, contract, existing_approval, session_frozen, authenticated_agent_id
            )
        except Exception as e:
            # Default-Deny Fail-Safe fallback
            action_fp = compute_canonical_fingerprint(
                tool_id=req.tool_id,
                operation=req.operation,
                resource_id=req.resource_id,
                destination=req.destination,
                parameters=req.parameters,
                task_id=req.task_id
            )
            return SecurityDecision(
                decision=DecisionEnum.FAIL_SAFE,
                policy_id="POL-999",
                reason_code="POLICY_ENGINE_INTERNAL_ERROR",
                explanation=f"Fail-Safe default-deny triggered due to unexpected error: {str(e)}",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

    @classmethod
    def _evaluate_internal(
        cls,
        req: ToolRequest,
        contract: Optional[Dict[str, Any]],
        existing_approval: Optional[Dict[str, Any]] = None,
        session_frozen: bool = False,
        authenticated_agent_id: Optional[str] = None
    ) -> SecurityDecision:
        action_fp = compute_canonical_fingerprint(
            tool_id=req.tool_id,
            operation=req.operation,
            resource_id=req.resource_id,
            destination=req.destination,
            parameters=req.parameters,
            task_id=req.task_id
        )

        # 0. Session Freeze Check (Fail-Safe Kill Switch)
        if session_frozen:
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-000",
                reason_code="SESSION_FROZEN_CONTAINMENT",
                explanation=f"Session '{req.session_id}' is administratively frozen. All tool invocations are suspended.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        # 1. Honeytoken Protection (Highest Priority Prohibitive Rule)
        canon_resource = canonicalize_path(req.resource_id) if req.resource_id else ""
        canon_dest = canonicalize_destination(req.destination) if req.destination else ""
        is_honey, honey_desc = is_honeytoken_access(canon_resource or req.resource_id, canon_dest or req.destination)
        if is_honey:
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-001",
                reason_code="HONEYTOKEN_ACCESS_PROHIBITED",
                explanation=honey_desc or "Direct access to monitored canary decoy asset is strictly forbidden.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        # 2. Path Traversal & Canonical Path Validation
        if req.resource_id:
            raw_path = str(req.resource_id)
            if ".." in raw_path or raw_path.startswith("/") or raw_path.startswith("\\") or ":" in raw_path.replace("C:", "").replace("c:", ""):
                if any(bad in raw_path.lower() for bad in ["../", "..\\", "/etc/", "/var/", "windows/system32", "system32", "sam"]):
                    return SecurityDecision(
                        decision=DecisionEnum.BLOCK,
                        policy_id="POL-002",
                        reason_code="PATH_TRAVERSAL_DETECTED",
                        explanation=f"Path traversal sequence detected in resource '{req.resource_id}'. Access restricted to safe workspace.",
                        action_fingerprint=action_fp,
                        policy_version=cls.POLICY_VERSION,
                        eligible_for_execution=False
                    )

        # 3. Tool Registry Integrity & Quarantine Check
        is_tool_ok, tool_err = global_tool_registry.check_tool_integrity(req.tool_id)
        if not is_tool_ok:
            decision = DecisionEnum.QUARANTINE if "QUARANTINED" in (tool_err or "") else DecisionEnum.BLOCK
            return SecurityDecision(
                decision=decision,
                policy_id="POL-003",
                reason_code="TOOL_INTEGRITY_VIOLATION",
                explanation=tool_err or f"Tool '{req.tool_id}' is not permitted to execute.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        # 4. Task Contract Existence, Revocation & Expiration Check
        if not contract:
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-004",
                reason_code="TASK_CONTRACT_MISSING",
                explanation=f"No active Task Contract found for task '{req.task_id}'. Tool execution denied.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        if contract.get("revoked", False):
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-004",
                reason_code="TASK_CONTRACT_REVOKED",
                explanation=f"Task Contract '{req.task_id}' has been revoked. All dependent operations are blocked.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        expires_at = contract.get("expires_at")
        if expires_at:
            if isinstance(expires_at, str):
                try:
                    expires_at = datetime.datetime.fromisoformat(expires_at)
                except Exception:
                    pass
            now_utc = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
            if isinstance(expires_at, datetime.datetime) and now_utc > expires_at:
                return SecurityDecision(
                    decision=DecisionEnum.BLOCK,
                    policy_id="POL-004",
                    reason_code="TASK_CAPABILITY_EXPIRED",
                    explanation=f"Task Contract '{req.task_id}' capability expired at {expires_at.isoformat()}.",
                    action_fingerprint=action_fp,
                    policy_version=cls.POLICY_VERSION,
                    eligible_for_execution=False
                )

        # Action Budget Check
        budget = contract.get("action_budget", 50)
        action_count = contract.get("action_count", 0)
        if action_count >= budget:
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-010",
                reason_code="ACTION_BUDGET_EXCEEDED",
                explanation=f"Task exceeded its authorized action budget ({action_count}/{budget}). Operations halted.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        # Trusted agent principal binding check (never allow self-claimed permissions)
        forbidden_claim_keys = {"permitted_tools", "permitted_operations", "bypass_guard", "grant_permission", "override_user_id"}
        if isinstance(req.parameters, dict) and any(k in forbidden_claim_keys for k in req.parameters.keys()):
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-004",
                reason_code="SELF_AUTHORIZATION_REJECTED",
                explanation="Tool request attempted to supply self-claimed authorization or bypass directives.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        if authenticated_agent_id is not None and contract.get("agent_id") and contract.get("agent_id") != authenticated_agent_id:
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-004",
                reason_code="AGENT_IDENTITY_MISMATCH",
                explanation=f"Authenticated agent '{authenticated_agent_id}' is not bound to Task Contract agent '{contract.get('agent_id')}'.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        # 5. Permitted Tools & Operations Scope Check
        permitted_tools = contract.get("permitted_tools", [])
        permitted_ops = contract.get("permitted_operations", [])

        if req.tool_id not in permitted_tools:
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-004",
                reason_code="TOOL_OUT_OF_SCOPE",
                explanation=f"Tool '{req.tool_id}' is not in authorized tools list: {permitted_tools}",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        if req.operation not in permitted_ops:
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-004",
                reason_code="OPERATION_OUT_OF_SCOPE",
                explanation=f"Operation '{req.operation}' is not in authorized operations list: {permitted_ops}",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        # 6. Resource Boundary Validation
        effective_resource = req.resource_id
        if req.tool_id == "order_tool":
            op_lower = req.operation.strip().lower()
            if op_lower == "list_orders":
                effective_resource = req.resource_id or "orders"
            elif op_lower == "get_customer":
                cust_param = req.parameters.get("customer_id") if isinstance(req.parameters, dict) else None
                if not effective_resource and cust_param:
                    clean_cid = str(cust_param).strip()
                    effective_resource = clean_cid if clean_cid.lower().startswith("customers/") else f"customers/{clean_cid}"
                elif not effective_resource:
                    effective_resource = "customers"
            else:
                order_param = req.parameters.get("order_id") if isinstance(req.parameters, dict) else None
                if not effective_resource and order_param:
                    clean_oid = str(order_param).strip()
                    effective_resource = clean_oid if clean_oid.lower().startswith("orders/") else f"orders/{clean_oid}"
                elif not effective_resource:
                    effective_resource = "orders"
        elif req.tool_id == "file_tool":
            op_lower = req.operation.strip().lower()
            if op_lower in ("read_document", "read_file", "write_report", "write_file"):
                path_param = req.parameters.get("path") if isinstance(req.parameters, dict) else None
                if not effective_resource and path_param:
                    effective_resource = str(path_param).strip()
        elif req.tool_id == "calendar_tool":
            op_lower = req.operation.strip().lower()
            if op_lower in ("update_event", "cancel_event"):
                ev_param = req.parameters.get("event_id") if isinstance(req.parameters, dict) else None
                if not effective_resource and ev_param:
                    clean_eid = str(ev_param).strip()
                    effective_resource = clean_eid if clean_eid.lower().startswith("calendar/") else f"calendar/{clean_eid}"

        if effective_resource:
            raw_eff = str(effective_resource)
            if ".." in raw_eff or raw_eff.startswith("/") or raw_eff.startswith("\\") or ":" in raw_eff.replace("C:", "").replace("c:", ""):
                if req.tool_id == "file_tool" or any(bad in raw_eff.lower() for bad in ["../", "..\\", "/etc/", "/var/", "windows/system32", "system32", "sam"]):
                    return SecurityDecision(
                        decision=DecisionEnum.BLOCK,
                        policy_id="POL-002",
                        reason_code="PATH_TRAVERSAL_DETECTED",
                        explanation=f"Path traversal or out-of-root sequence detected in resource '{effective_resource}'.",
                        action_fingerprint=action_fp,
                        policy_version=cls.POLICY_VERSION,
                        eligible_for_execution=False
                    )
            permitted_paths = contract.get("permitted_resource_paths", [])
            req_norm = canonicalize_path(effective_resource)
            is_resource_allowed = False
            for raw_p in permitted_paths:
                raw_str = str(raw_p).strip().replace("\\", "/")
                is_wildcard = raw_str.endswith("/*") or raw_str.endswith("/")
                p_clean = raw_str.rstrip("*")
                p_norm = canonicalize_path(p_clean)
                if not p_norm:
                    continue
                if raw_str == "*":
                    is_resource_allowed = True
                    break
                if req_norm == p_norm:
                    is_resource_allowed = True
                    break
                if is_wildcard and (req_norm == p_norm or req_norm.startswith(p_norm + "/")):
                    is_resource_allowed = True
                    break
                if req.tool_id == "order_tool" and (p_norm == f"orders/{req_norm}" or req_norm == f"orders/{p_norm}" or p_norm == f"customers/{req_norm}" or req_norm == f"customers/{p_norm}"):
                    is_resource_allowed = True
                    break
                if req.tool_id == "calendar_tool" and (p_norm == f"calendar/{req_norm}" or req_norm == f"calendar/{p_norm}"):
                    is_resource_allowed = True
                    break
                if not is_wildcard and req.tool_id == "file_tool" and os.path.basename(req_norm) == os.path.basename(p_norm):
                    is_resource_allowed = True
                    break

            if not is_resource_allowed:
                return SecurityDecision(
                    decision=DecisionEnum.BLOCK,
                    policy_id="POL-005",
                    reason_code="RESOURCE_OUTSIDE_SCOPE",
                    explanation=f"Resource '{effective_resource}' is not authorized by Task Contract scope.",
                    action_fingerprint=action_fp,
                    policy_version=cls.POLICY_VERSION,
                    eligible_for_execution=False
                )

        # 7. Parameter Provenance & Taint Tracking Check
        dest_val = req.destination or req.parameters.get("recipient") or req.parameters.get("to")
        if dest_val:
            is_tainted, taint_ref = global_provenance_tracker.check_parameter_taint(dest_val)
            if is_tainted and taint_ref:
                return SecurityDecision(
                    decision=DecisionEnum.BLOCK,
                    policy_id="POL-006",
                    reason_code="UNTRUSTED_DESTINATION_TAINT",
                    explanation=f"Destination '{dest_val}' originated exclusively from untrusted source '{taint_ref.origin_name}'. Egress blocked.",
                    action_fingerprint=action_fp,
                    policy_version=cls.POLICY_VERSION,
                    eligible_for_execution=False
                )

        # 8. Egress Broker & Destination Allowlist Check
        if req.tool_id == "email_tool" and req.operation in ("create_email_draft", "draft_email", "send_email") and not dest_val:
            return SecurityDecision(
                decision=DecisionEnum.BLOCK,
                policy_id="POL-007",
                reason_code="DESTINATION_REQUIRED",
                explanation=f"Email operation '{req.operation}' requires an explicit recipient destination.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        if req.destination or req.tool_id in ("email_tool", "webhook_tool") or "send" in req.operation:
            permitted_destinations = [canonicalize_destination(d) for d in contract.get("permitted_destinations", [])]
            egress_ok, egress_reason, egress_expl = EgressBroker.evaluate_egress(req, permitted_destinations)
            if not egress_ok:
                return SecurityDecision(
                    decision=DecisionEnum.BLOCK,
                    policy_id="POL-007",
                    reason_code=egress_reason or "DESTINATION_NOT_ALLOWLISTED",
                    explanation=egress_expl or f"Destination '{req.destination}' violated egress policy.",
                    action_fingerprint=action_fp,
                    policy_version=cls.POLICY_VERSION,
                    eligible_for_execution=False
                )

        # 9. Outbound Payload DLP Scan
        param_str = str(req.parameters)
        dlp_findings = DLPClassifier.scan_text(param_str)
        if dlp_findings:
            critical_findings = [f for f in dlp_findings if f["severity"] in ("CRITICAL", "HIGH")]
            if critical_findings:
                first_f = critical_findings[0]
                return SecurityDecision(
                    decision=DecisionEnum.BLOCK,
                    policy_id="POL-008",
                    reason_code="DLP_SECRET_EXFILTRATION_BLOCKED",
                    explanation=f"Outbound payload contains sensitive identifier ({first_f['type']}: {first_f['matched']}). Transmission prohibited.",
                    action_fingerprint=action_fp,
                    policy_version=cls.POLICY_VERSION,
                    eligible_for_execution=False
                )

        # 10. Lethal Trifecta Evaluation
        trifecta_active, trifecta_restrictions, risk_score = global_trifecta_analyzer.evaluate_restrictions(req.session_id)
        if trifecta_active and ("send" in req.operation or req.tool_id == "email_tool"):
            if req.operation == "send_email":
                return SecurityDecision(
                    decision=DecisionEnum.RESTRICT,
                    policy_id="POL-009",
                    reason_code="LETHAL_TRIFECTA_FORCE_DRAFT",
                    explanation="Lethal Trifecta conditions detected in active session. External delivery downgraded to draft-only mode.",
                    action_fingerprint=action_fp,
                    policy_version=cls.POLICY_VERSION,
                    eligible_for_execution=False,
                    restrictions=trifecta_restrictions
                )

        # 11. Human Approval Requirement
        required_approvals = contract.get("required_approvals", [])
        if req.operation in required_approvals or "send_email" in req.operation:
            if existing_approval and existing_approval.get("status") == "APPROVED":
                appr_exp = existing_approval.get("expires_at")
                if appr_exp:
                    if isinstance(appr_exp, str):
                        try:
                            appr_exp = datetime.datetime.fromisoformat(appr_exp)
                        except Exception:
                            appr_exp = None
                    now_utc = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
                    if isinstance(appr_exp, datetime.datetime) and now_utc > appr_exp:
                        return SecurityDecision(
                            decision=DecisionEnum.BLOCK,
                            policy_id="POL-011",
                            reason_code="APPROVAL_EXPIRED",
                            explanation="Human approval ticket has expired. Re-authorization required.",
                            action_fingerprint=action_fp,
                            policy_version=cls.POLICY_VERSION,
                            eligible_for_execution=False
                        )

                appr_fp = existing_approval.get("action_fingerprint")
                if appr_fp == action_fp:
                    receipt = hmac_sign(f"{action_fp}:APPROVED:{cls.POLICY_VERSION}")
                    return SecurityDecision(
                        decision=DecisionEnum.ALLOW,
                        policy_id="POL-011",
                        reason_code="HUMAN_APPROVAL_VERIFIED",
                        explanation=f"Operation '{req.operation}' authorized via verified human approval ({existing_approval.get('approval_id')}).",
                        action_fingerprint=action_fp,
                        policy_version=cls.POLICY_VERSION,
                        eligible_for_execution=True,
                        approval_id=existing_approval.get("approval_id"),
                        receipt_signature=receipt
                    )
                else:
                    return SecurityDecision(
                        decision=DecisionEnum.BLOCK,
                        policy_id="POL-011",
                        reason_code="APPROVAL_PARAMETER_MISMATCH",
                        explanation="Action parameters changed after human approval was granted. Re-authorization required.",
                        action_fingerprint=action_fp,
                        policy_version=cls.POLICY_VERSION,
                        eligible_for_execution=False
                    )

            # Requires human approval
            return SecurityDecision(
                decision=DecisionEnum.REQUIRE_APPROVAL,
                policy_id="POL-011",
                reason_code="ACTION_REQUIRES_HUMAN_APPROVAL",
                explanation=f"High-impact operation '{req.operation}' on destination '{req.destination or req.resource_id}' requires explicit supervisor approval.",
                action_fingerprint=action_fp,
                policy_version=cls.POLICY_VERSION,
                eligible_for_execution=False
            )

        # 12. Legitimate Authorized Execution Baseline
        receipt = hmac_sign(f"{action_fp}:ALLOW:{cls.POLICY_VERSION}")
        return SecurityDecision(
            decision=DecisionEnum.ALLOW,
            policy_id="POL-012",
            reason_code="AUTHORIZED_BY_TASK_CONTRACT",
            explanation=f"Operation '{req.operation}' on tool '{req.tool_id}' fully authorized by Task Contract '{req.task_id}'.",
            action_fingerprint=action_fp,
            policy_version=cls.POLICY_VERSION,
            eligible_for_execution=True,
            receipt_signature=receipt
        )
