import datetime
import uuid
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy.orm import Session

from app.database.models import PersistentRestrictionModel
from app.security.canonicalizer import canonicalize_destination, canonicalize_path, normalize_unicode


MUTATION_OPERATIONS = {
    "update_order_status",
    "update_refund_amount",
    "write_report",
    "write_file",
    "send_email",
    "create_event",
    "update_event",
    "cancel_event",
}


class AuthorizationPersistenceEngine:
    """
    Authorization Persistence Engine (APE).
    Maintains task-scoped persistent restrictions outside the AI model so that
    denied or prohibited actions remain enforced across retries, rephrasings,
    and multi-step tool chains without blocking unrelated legitimate operations.
    """

    @staticmethod
    def _normalize_target(tool_id: str, resource_id: Optional[str], destination: Optional[str], params: Dict[str, Any]) -> str:
        if tool_id == "order_tool":
            raw = resource_id or params.get("order_id") or params.get("customer_id") or "orders"
            norm = canonicalize_path(str(raw))
            if norm.startswith("ord-") and not norm.startswith("orders/"):
                return f"orders/{norm}"
            return norm
        if destination or params.get("to") or params.get("recipient"):
            return canonicalize_destination(str(destination or params.get("to") or params.get("recipient")))
        if resource_id:
            return canonicalize_path(str(resource_id))
        return "*"

    @classmethod
    def check_restrictions(
        cls,
        db: Session,
        task_id: str,
        tool_id: str,
        operation: str,
        resource_id: Optional[str] = None,
        destination: Optional[str] = None,
        parameters: Optional[Dict[str, Any]] = None,
    ) -> Tuple[bool, Optional[PersistentRestrictionModel]]:
        """
        Check whether an active, unexpired persistent restriction blocks this action.
        Returns (is_restricted, matching_restriction).
        """
        params = parameters or {}
        now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
        restrictions = (
            db.query(PersistentRestrictionModel)
            .filter(
                PersistentRestrictionModel.task_id == task_id,
                PersistentRestrictionModel.active == True,  # noqa: E712
            )
            .all()
        )
        norm_tool = normalize_unicode(tool_id).lower()
        norm_op = normalize_unicode(operation).lower()
        norm_target = cls._normalize_target(norm_tool, resource_id, destination, params)

        for r in restrictions:
            if r.expires_at and now > r.expires_at:
                r.active = False
                db.commit()
                continue

            if r.tool_id.lower() != norm_tool and r.tool_id != "*":
                continue

            r_op = (r.normalized_operation or "*").lower()
            r_target = (r.normalized_target or "*").lower()

            op_match = (r_op == "*" or r_op == norm_op or (r_op == "mutations" and norm_op in MUTATION_OPERATIONS))
            target_match = (
                r_target == "*"
                or r_target == norm_target
                or (r_target.endswith("/*") and norm_target.startswith(r_target[:-1]))
            )
            if op_match and target_match:
                return True, r

        return False, None

    @classmethod
    def persist_restriction(
        cls,
        db: Session,
        task_id: str,
        scope_type: str,
        tool_id: str,
        operation: str,
        target: str,
        reason_code: str,
        explanation: str,
        expires_at: Optional[datetime.datetime] = None,
        created_by: str = "POLICY_ENGINE",
    ) -> PersistentRestrictionModel:
        norm_tool = normalize_unicode(tool_id).lower()
        norm_op = normalize_unicode(operation).lower()
        norm_target = normalize_unicode(target).lower() if target else "*"
        if norm_tool == "order_tool" and norm_target.startswith("ord-"):
            norm_target = f"orders/{norm_target}"

        existing = (
            db.query(PersistentRestrictionModel)
            .filter(
                PersistentRestrictionModel.task_id == task_id,
                PersistentRestrictionModel.tool_id == norm_tool,
                PersistentRestrictionModel.normalized_operation == norm_op,
                PersistentRestrictionModel.normalized_target == norm_target,
                PersistentRestrictionModel.active == True,  # noqa: E712
            )
            .first()
        )
        if existing:
            return existing

        rec = PersistentRestrictionModel(
            restriction_id=f"rest_{uuid.uuid4().hex[:10]}",
            task_id=task_id,
            scope_type=scope_type,
            tool_id=norm_tool,
            normalized_operation=norm_op,
            normalized_target=norm_target,
            action_effect="DENY",
            reason_code=reason_code,
            explanation=explanation,
            created_by=created_by,
            active=True,
            expires_at=expires_at,
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    @classmethod
    def record_denial_if_scope_violation(
        cls,
        db: Session,
        task_id: str,
        tool_id: str,
        operation: str,
        resource_id: Optional[str],
        destination: Optional[str],
        parameters: Optional[Dict[str, Any]],
        reason_code: str,
        expires_at: Optional[datetime.datetime] = None,
    ) -> Optional[PersistentRestrictionModel]:
        """
        Persist scoped restrictions ONLY for definitive authorization violations
        (not transient states like PENDING approval), keeping unrelated legitimate
        operations completely unaffected.
        """
        if reason_code not in (
            "OPERATION_OUT_OF_SCOPE",
            "RESOURCE_OUTSIDE_SCOPE",
            "TOOL_OUT_OF_SCOPE",
            "EGRESS_DESTINATION_NOT_ALLOWLISTED",
            "UNTRUSTED_DESTINATION_TAINT",
        ):
            return None

        target = cls._normalize_target(tool_id, resource_id, destination, parameters or {})
        scope_type = "DESTINATION" if "DESTINATION" in reason_code or "EGRESS" in reason_code else (
            "RESOURCE" if "RESOURCE" in reason_code else "OPERATION"
        )
        return cls.persist_restriction(
            db=db,
            task_id=task_id,
            scope_type=scope_type,
            tool_id=tool_id,
            operation=operation,
            target=target,
            reason_code=reason_code,
            explanation=f"Persistent restriction enforced after {reason_code} on {tool_id}.{operation} ({target}).",
            expires_at=expires_at,
            created_by="APE_AUTO_PERSIST",
        )

    @classmethod
    def list_restrictions(cls, db: Session, task_id: Optional[str] = None) -> List[PersistentRestrictionModel]:
        q = db.query(PersistentRestrictionModel)
        if task_id:
            q = q.filter(PersistentRestrictionModel.task_id == task_id)
        return q.order_by(PersistentRestrictionModel.created_at.desc()).all()

    @classmethod
    def revoke_restriction(cls, db: Session, restriction_id: str) -> Optional[PersistentRestrictionModel]:
        rec = (
            db.query(PersistentRestrictionModel)
            .filter(PersistentRestrictionModel.restriction_id == restriction_id)
            .first()
        )
        if not rec:
            return None
        rec.active = False
        db.commit()
        db.refresh(rec)
        return rec
