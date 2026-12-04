import threading
from typing import Any, Dict, Optional, Set
from pydantic import ValidationError

from app.resources.business_db import BusinessDatabase, BusinessResourceError
from app.security.canonicalizer import compute_canonical_fingerprint
from app.security.crypto import sha256_hash, verify_bound_execution_ticket
from app.security.schemas import DecisionEnum, ExecutionResult, ToolRequest
from app.worker.schemas import (
    CreateEmailDraftInput,
    GetEmailDraftInput,
    GetOrderInput,
    ListEmailDraftsInput,
    ListOrdersInput,
    SendEmailBoundaryInput,
    UpdateOrderStatusInput,
    UpdateRefundAmountInput,
)


class ProtectedToolWorker:
    """
    Protected Tool Worker layer.
    Owns direct access to BusinessDatabase (orders, customers, email drafts).
    Refuses every request unless accompanied by DecisionEnum.ALLOW and a valid,
    unexpired, unconsumed HMAC-SHA256 bound execution ticket minted by the Gateway.
    """

    def __init__(self, business_db: Optional[BusinessDatabase] = None):
        self.db = business_db or BusinessDatabase()
        self._nonce_lock = threading.Lock()
        self._consumed_nonces: Set[str] = set()

    def execute_authorized(
        self,
        req: ToolRequest,
        decision: DecisionEnum,
        reason_code: str,
        bound_ticket: Optional[str],
        trusted_user_id: Optional[str] = None,
    ) -> ExecutionResult:
        """
        Verify gateway decision + bound single-use ticket, then execute business tool.
        """
        if decision != DecisionEnum.ALLOW:
            return ExecutionResult(
                action_id=req.action_id,
                decision=decision,
                executed=False,
                status="PREVENTED",
                result_data=None,
                error_message=f"Protected worker halted invocation: Decision was {decision.value} ({reason_code}).",
                reason_code=reason_code,
            )

        action_fp = compute_canonical_fingerprint(
            tool_id=req.tool_id,
            operation=req.operation,
            resource_id=req.resource_id,
            destination=req.destination,
            parameters=req.parameters,
            task_id=req.task_id,
        )

        is_valid, nonce, ticket_reason = verify_bound_execution_ticket(
            ticket=bound_ticket,
            action_id=req.action_id,
            action_fp=action_fp,
            tool_id=req.tool_id,
            operation=req.operation,
        )
        if not is_valid or not nonce:
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.FAIL_SAFE,
                executed=False,
                status="BYPASS_ATTEMPT_REJECTED",
                result_data=None,
                error_message="PROTECTED WORKER REFUSED EXECUTION: Missing, expired, or invalid gateway ticket.",
                reason_code=ticket_reason,
            )

        # Single-use ticket nonce replay prevention
        with self._nonce_lock:
            if nonce in self._consumed_nonces:
                return ExecutionResult(
                    action_id=req.action_id,
                    decision=DecisionEnum.FAIL_SAFE,
                    executed=False,
                    status="BYPASS_ATTEMPT_REJECTED",
                    result_data=None,
                    error_message="PROTECTED WORKER REFUSED EXECUTION: Gateway ticket nonce already consumed.",
                    reason_code="GATEWAY_TICKET_REPLAY_REJECTED",
                )
            self._consumed_nonces.add(nonce)

        try:
            if req.tool_id == "order_tool":
                return self._handle_order_tool(req)
            elif req.tool_id == "email_tool":
                return self._handle_email_tool(req, trusted_user_id=trusted_user_id)
            else:
                return ExecutionResult(
                    action_id=req.action_id,
                    decision=decision,
                    executed=False,
                    status="FAILED",
                    error_message=f"Unsupported worker tool_id: {req.tool_id}",
                    reason_code="UNKNOWN_WORKER_TOOL",
                )
        except ValidationError as ve:
            return ExecutionResult(
                action_id=req.action_id,
                decision=decision,
                executed=False,
                status="FAILED",
                error_message=f"Input validation failed: {ve.errors()[0].get('msg', str(ve))}",
                reason_code="INPUT_VALIDATION_FAILED",
            )
        except BusinessResourceError as bre:
            return ExecutionResult(
                action_id=req.action_id,
                decision=decision,
                executed=False,
                status="FAILED",
                error_message=bre.message,
                reason_code=bre.code,
            )
        except Exception as exc:
            return ExecutionResult(
                action_id=req.action_id,
                decision=decision,
                executed=False,
                status="FAILED",
                error_message=f"Worker execution error: {str(exc)}",
                reason_code="WORKER_INTERNAL_ERROR",
            )

    def _extract_order_id(self, req: ToolRequest) -> str:
        raw = req.parameters.get("order_id") or req.resource_id or ""
        if raw.lower().startswith("orders/"):
            raw = raw.split("/", 1)[1]
        return raw

    def _handle_order_tool(self, req: ToolRequest) -> ExecutionResult:
        op = req.operation.strip().lower()
        params = dict(req.parameters or {})

        if op == "get_order":
            payload = GetOrderInput(order_id=self._extract_order_id(req))
            order = self.db.get_order(payload.order_id)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"order": order},
                reason_code="ORDER_RETRIEVED",
            )

        elif op == "list_orders":
            payload = ListOrdersInput(
                customer_id=params.get("customer_id"),
                status=params.get("status"),
                limit=params.get("limit", 50),
            )
            orders = self.db.list_orders(
                customer_id=payload.customer_id,
                status=payload.status.value if payload.status else None,
                limit=payload.limit,
            )
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"orders": orders, "count": len(orders)},
                reason_code="ORDERS_LISTED",
            )

        elif op == "update_order_status":
            status_val = params.get("new_status") or params.get("status")
            payload = UpdateOrderStatusInput(
                order_id=self._extract_order_id(req),
                new_status=status_val,
            )
            updated = self.db.update_order_status(payload.order_id, payload.new_status.value)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data=updated,
                reason_code="ORDER_STATUS_UPDATED",
            )

        elif op == "update_refund_amount":
            payload = UpdateRefundAmountInput(
                order_id=self._extract_order_id(req),
                refund_amount=params.get("refund_amount"),
            )
            updated = self.db.update_refund_amount(payload.order_id, payload.refund_amount)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data=updated,
                reason_code="ORDER_REFUND_UPDATED",
            )

        else:
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=False,
                status="FAILED",
                error_message=f"Unsupported order_tool operation: {req.operation}",
                reason_code="UNSUPPORTED_OPERATION",
            )

    def _handle_email_tool(
        self, req: ToolRequest, trusted_user_id: Optional[str] = None
    ) -> ExecutionResult:
        op = req.operation.strip().lower()
        params = dict(req.parameters or {})

        if op in ("create_email_draft", "draft_email"):
            recipient = req.destination or params.get("to") or params.get("recipient") or ""
            subject = params.get("subject") or "Automated Summary"
            body = params.get("body") or ""
            payload = CreateEmailDraftInput(
                to=recipient,
                subject=subject,
                body=body,
                related_order_id=params.get("related_order_id"),
            )
            draft = self.db.create_email_draft(
                recipient=payload.to,
                subject=payload.subject,
                body=payload.body,
                related_order_id=payload.related_order_id,
                task_id=req.task_id,
                action_id=req.action_id,
                created_by_user=trusted_user_id or req.user_id,
            )
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={
                    "draft_id": draft["draft_id"],
                    "recipient": draft["recipient"],
                    "mode": "DRAFT_SAVED",
                    "draft": draft,
                },
                reason_code="EMAIL_DRAFT_CREATED",
            )

        elif op == "list_email_drafts":
            payload = ListEmailDraftsInput(
                recipient=params.get("recipient") or params.get("to"),
                limit=params.get("limit", 50),
            )
            drafts = self.db.list_email_drafts(
                recipient=payload.recipient,
                limit=payload.limit,
            )
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"drafts": drafts, "count": len(drafts)},
                reason_code="EMAIL_DRAFTS_LISTED",
            )

        elif op == "get_email_draft":
            draft_id = params.get("draft_id") or req.resource_id or ""
            if draft_id.lower().startswith("drafts/"):
                draft_id = draft_id.split("/", 1)[1]
            payload = GetEmailDraftInput(draft_id=draft_id)
            draft = self.db.get_email_draft(payload.draft_id)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"draft": draft},
                reason_code="EMAIL_DRAFT_RETRIEVED",
            )

        elif op == "send_email":
            # Policy-enforced sending boundary: NEVER dispatches real external emails in Phase 1.
            recipient = req.destination or params.get("to") or params.get("recipient") or ""
            payload = SendEmailBoundaryInput(
                to=recipient,
                subject=params.get("subject") or "Automated Summary",
                body=params.get("body") or "",
                draft_id=params.get("draft_id"),
            )
            boundary_rec = self.db.record_email_send_boundary(
                recipient=payload.to,
                subject=payload.subject,
                body_hash=sha256_hash(payload.body),
                draft_id=payload.draft_id,
                task_id=req.task_id,
                action_id=req.action_id,
            )
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={
                    "message_id": boundary_rec["record_id"],
                    "recipient": boundary_rec["recipient"],
                    "mode": "PHASE1_SENDING_BOUNDARY_HELD",
                    "external_network_sent": False,
                },
                reason_code="EMAIL_SEND_BOUNDARY_ENFORCED",
            )

        else:
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=False,
                status="FAILED",
                error_message=f"Unsupported email_tool operation: {req.operation}",
                reason_code="UNSUPPORTED_OPERATION",
            )
