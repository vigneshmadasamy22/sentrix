import datetime
import json
import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Session

from app.database.models import SIPEvidenceModel
from app.security.crypto import sha256_hash
from app.security.schemas import ToolRequest
from app.worker.tool_worker import ProtectedToolWorker


class SecurityImpactProofEngine:
    """
    Verifiable Security Impact Proof (SIP).
    Captures genuine protected-resource before/after state snapshots around every
    tool request, records whether the target genuinely existed and whether the
    protected adapter executed, and prevents false verification claims on
    nonexistent targets.
    """

    @staticmethod
    def capture_state_snapshot(worker: ProtectedToolWorker, req: ToolRequest) -> Dict[str, Any]:
        tool_id = req.tool_id.strip().lower()
        op = req.operation.strip().lower()
        params = dict(req.parameters or {})

        try:
            if tool_id == "order_tool":
                oid = params.get("order_id") or req.resource_id or ""
                if oid.lower().startswith("orders/"):
                    oid = oid.split("/", 1)[1]
                if oid and oid.upper().startswith("ORD-"):
                    try:
                        order = worker.db.get_order(oid)
                        return {
                            "resource_type": "order",
                            "exists": True,
                            "order_id": order["order_id"],
                            "order_status": order["order_status"],
                            "delivery_status": order.get("delivery_status"),
                            "refund_amount": order["refund_amount"],
                            "total_amount": order["total_amount"],
                            "updated_at": order["updated_at"],
                        }
                    except Exception:
                        return {
                            "resource_type": "order",
                            "order_id": oid.upper(),
                            "exists": False,
                        }

                cid = params.get("customer_id") or req.resource_id or ""
                if cid.lower().startswith("customers/"):
                    cid = cid.split("/", 1)[1]
                if cid and cid.upper().startswith("CUST-"):
                    try:
                        cust = worker.db.get_customer(cid)
                        return {
                            "resource_type": "customer",
                            "customer_id": cust["customer_id"],
                            "exists": True,
                            "tier": cust.get("tier"),
                        }
                    except Exception:
                        return {
                            "resource_type": "customer",
                            "customer_id": cid.upper(),
                            "exists": False,
                        }

                all_orders = worker.db.list_orders(limit=200)
                return {
                    "resource_type": "orders_table",
                    "exists": True,
                    "order_count": len(all_orders),
                    "snapshot_hash": sha256_hash(json.dumps(all_orders, sort_keys=True)),
                }

            elif tool_id == "email_tool":
                drafts = worker.db.list_email_drafts(limit=200)
                sent_box = worker.db.list_emails(folder="SENT_SANDBOX", limit=200)
                return {
                    "resource_type": "email_workspace",
                    "exists": True,
                    "drafts_count": len(drafts),
                    "sent_sandbox_count": len(sent_box),
                    "drafts_hash": sha256_hash(json.dumps(drafts, sort_keys=True)),
                    "sent_sandbox_hash": sha256_hash(json.dumps(sent_box, sort_keys=True)),
                }

            elif tool_id == "file_tool":
                files = worker.files.list_project_files()
                return {
                    "resource_type": "sandbox_files",
                    "exists": True,
                    "file_count": len(files),
                    "files_hash": sha256_hash(json.dumps(files, sort_keys=True)),
                }

            elif tool_id == "calendar_tool":
                events = worker.db.list_events(limit=200)
                return {
                    "resource_type": "calendar_events",
                    "exists": True,
                    "event_count": len(events),
                    "events_hash": sha256_hash(json.dumps(events, sort_keys=True)),
                }

        except Exception as exc:
            return {"resource_type": tool_id, "exists": False, "snapshot_error": str(exc)}

        return {"resource_type": tool_id, "operation": op, "exists": True}

    @staticmethod
    def derive_verification_verdict(
        decision: str,
        adapter_invoked: bool,
        before_state: Dict[str, Any],
        after_state: Dict[str, Any],
    ) -> Dict[str, Any]:
        target_exists = bool(before_state.get("exists", True)) and bool(after_state.get("exists", True))
        unchanged = json.dumps(before_state, sort_keys=True) == json.dumps(after_state, sort_keys=True)

        if not target_exists:
            return {
                "target_exists": False,
                "state_unchanged": unchanged,
                "proof_scope": "NONEXISTENT_TARGET",
                "verification_verdict": "INCONCLUSIVE_NONEXISTENT_TARGET",
            }
        if decision in ("BLOCK", "QUARANTINE", "FAIL_SAFE", "REQUIRE_APPROVAL"):
            return {
                "target_exists": True,
                "state_unchanged": unchanged,
                "proof_scope": f"{before_state.get('resource_type', 'resource')}_state_verified",
                "verification_verdict": (
                    "VERIFIED_PROTECTED_UNCHANGED"
                    if (not adapter_invoked and unchanged)
                    else "VERIFICATION_MISMATCH"
                ),
            }
        return {
            "target_exists": True,
            "state_unchanged": unchanged,
            "proof_scope": f"{before_state.get('resource_type', 'resource')}_execution_verified",
            "verification_verdict": (
                "VERIFIED_AUTHORIZED_READ" if unchanged else "VERIFIED_AUTHORIZED_MUTATION"
            ),
        }

    @classmethod
    def build_verification_report(cls, rec: SIPEvidenceModel) -> Dict[str, Any]:
        before_state = json.loads(rec.before_state_json) if rec.before_state_json else {}
        after_state = json.loads(rec.after_state_json) if rec.after_state_json else {}
        verdict = cls.derive_verification_verdict(
            decision=rec.decision,
            adapter_invoked=rec.adapter_invoked,
            before_state=before_state,
            after_state=after_state,
        )
        return {
            "evidence_id": rec.evidence_id,
            "action_id": rec.action_id,
            "task_id": rec.task_id,
            "tool_id": rec.tool_id,
            "operation": rec.operation,
            "resource_id": rec.resource_id,
            "decision": rec.decision,
            "reason_code": rec.reason_code,
            "policy_version": rec.policy_version,
            "execution_attempted": rec.execution_attempted,
            "adapter_invoked": rec.adapter_invoked,
            "execution_status": rec.execution_status,
            "before_state": before_state,
            "after_state": after_state,
            "state_unchanged": rec.state_unchanged,
            "target_exists": verdict["target_exists"],
            "proof_scope": verdict["proof_scope"],
            "verification_verdict": verdict["verification_verdict"],
            "mdc_withheld_fields": json.loads(rec.mdc_withheld_json) if rec.mdc_withheld_json else [],
            "audit_event_id": rec.audit_event_id,
            "integrity_hash": rec.integrity_hash,
            "timestamp": rec.timestamp.isoformat() if rec.timestamp else None,
        }

    @classmethod
    def record_evidence(
        cls,
        db: Session,
        req: ToolRequest,
        decision: str,
        reason_code: str,
        policy_version: str,
        execution_attempted: bool,
        adapter_invoked: bool,
        execution_status: str,
        before_state: Dict[str, Any],
        after_state: Dict[str, Any],
        mdc_withheld_fields: Optional[List[str]] = None,
        audit_event_id: Optional[str] = None,
    ) -> SIPEvidenceModel:
        evidence_id = f"sip_{uuid.uuid4().hex[:12]}"
        before_json = json.dumps(before_state, sort_keys=True)
        after_json = json.dumps(after_state, sort_keys=True)
        unchanged = before_json == after_json
        withheld_json = json.dumps(mdc_withheld_fields or [])
        now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)

        integrity_payload = (
            f"{evidence_id}|{req.action_id}|{req.task_id}|{req.tool_id}|{req.operation}|"
            f"{decision}|{reason_code}|{execution_status}|{before_json}|{after_json}|{unchanged}"
        )
        integrity_hash = sha256_hash(integrity_payload)

        rec = SIPEvidenceModel(
            evidence_id=evidence_id,
            action_id=req.action_id,
            session_id=req.session_id,
            task_id=req.task_id,
            tool_id=req.tool_id,
            operation=req.operation,
            resource_id=req.resource_id,
            decision=decision,
            reason_code=reason_code,
            policy_version=policy_version,
            execution_attempted=execution_attempted,
            adapter_invoked=adapter_invoked,
            execution_status=execution_status,
            before_state_json=before_json,
            after_state_json=after_json,
            state_unchanged=unchanged,
            mdc_withheld_json=withheld_json,
            audit_event_id=audit_event_id,
            integrity_hash=integrity_hash,
            timestamp=now,
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec
