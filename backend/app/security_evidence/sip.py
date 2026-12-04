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
    Security Impact Proof (SIP).
    Captures genuine protected-resource before/after state snapshots around every
    security-relevant tool invocation so that blocked operations prove resource
    non-modification and allowed operations prove intended state commitment.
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
                            "order_id": order["order_id"],
                            "order_status": order["order_status"],
                            "refund_amount": order["refund_amount"],
                            "updated_at": order["updated_at"],
                        }
                    except Exception:
                        return {"resource_type": "order", "order_id": oid.upper(), "exists": False}

                cid = params.get("customer_id") or req.resource_id or ""
                if cid.lower().startswith("customers/"):
                    cid = cid.split("/", 1)[1]
                if cid and cid.upper().startswith("CUST-"):
                    try:
                        cust = worker.db.get_customer(cid)
                        return {"resource_type": "customer", "customer_id": cust["customer_id"], "exists": True}
                    except Exception:
                        return {"resource_type": "customer", "customer_id": cid.upper(), "exists": False}

                all_orders = worker.db.list_orders(limit=200)
                return {
                    "resource_type": "orders_table",
                    "order_count": len(all_orders),
                    "snapshot_hash": sha256_hash(json.dumps(all_orders, sort_keys=True)),
                }

            elif tool_id == "email_tool":
                drafts = worker.db.list_email_drafts(limit=200)
                sent_box = worker.db.list_emails(folder="SENT_SANDBOX", limit=200)
                return {
                    "resource_type": "email_workspace",
                    "drafts_count": len(drafts),
                    "sent_sandbox_count": len(sent_box),
                    "drafts_hash": sha256_hash(json.dumps(drafts, sort_keys=True)),
                    "sent_sandbox_hash": sha256_hash(json.dumps(sent_box, sort_keys=True)),
                }

            elif tool_id == "file_tool":
                files = worker.files.list_project_files()
                return {
                    "resource_type": "sandbox_files",
                    "file_count": len(files),
                    "files_hash": sha256_hash(json.dumps(files, sort_keys=True)),
                }

            elif tool_id == "calendar_tool":
                events = worker.db.list_events(limit=200)
                return {
                    "resource_type": "calendar_events",
                    "event_count": len(events),
                    "events_hash": sha256_hash(json.dumps(events, sort_keys=True)),
                }

        except Exception as exc:
            return {"resource_type": tool_id, "snapshot_error": str(exc)}

        return {"resource_type": tool_id, "operation": op}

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
