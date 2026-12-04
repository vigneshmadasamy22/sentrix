from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
import json
import os
import subprocess
import sys
import threading
from typing import Optional, Set
from pydantic import ValidationError

from app.resources.business_db import BusinessDatabase, BusinessResourceError
from app.resources.sandbox_files import SandboxFileStore
from app.security.canonicalizer import canonicalize_destination, canonicalize_path, compute_canonical_fingerprint
from app.security.crypto import sha256_hash, verify_bound_execution_ticket
from app.security.schemas import DecisionEnum, ExecutionResult, ToolRequest
from app.worker.schemas import (
    CancelEventInput,
    CreateEmailDraftInput,
    CreateEventInput,
    GetCustomerInput,
    GetEmailDraftInput,
    GetOrderInput,
    ListEmailDraftsInput,
    ListEmailsInput,
    ListEventsInput,
    ListOrdersInput,
    ListProjectFilesInput,
    ReadDocumentInput,
    ReadEmailInput,
    SendEmailBoundaryInput,
    UpdateEventInput,
    UpdateOrderStatusInput,
    UpdateRefundAmountInput,
    WriteReportInput,
)


class ProtectedToolWorker:
    """
    Protected Tool Worker layer.
    Owns direct access to BusinessDatabase (orders, customers, email, calendar)
    and SandboxFileStore (project documents & reports).
    Refuses every request unless accompanied by DecisionEnum.ALLOW and a valid,
    unexpired, unconsumed HMAC-SHA256 bound execution ticket minted by the Gateway.
    """

    def __init__(
        self,
        business_db: Optional[BusinessDatabase] = None,
        sandbox_files: Optional[SandboxFileStore] = None,
    ):
        self.db = business_db or BusinessDatabase()
        self.files = sandbox_files or SandboxFileStore()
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

        # Single-use ticket nonce replay prevention (bounded LRU + Replay set)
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
            if len(self._consumed_nonces) >= 10000:
                self._consumed_nonces.clear()
            self._consumed_nonces.add(nonce)

        # Defense-in-depth parameter vs top-level identifier consistency check inside worker
        mismatch_err = self._check_parameter_consistency(req)
        if mismatch_err:
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.FAIL_SAFE,
                executed=False,
                status="BYPASS_ATTEMPT_REJECTED",
                result_data=None,
                error_message=mismatch_err,
                reason_code="WORKER_PARAMETER_MISMATCH",
            )

        tool_norm = req.tool_id.strip().lower()
        try:
            if tool_norm == "order_tool":
                return self._handle_order_tool(req)
            elif tool_norm == "email_tool":
                return self._handle_email_tool(req, trusted_user_id=trusted_user_id)
            elif tool_norm == "file_tool":
                return self._handle_file_tool(req)
            elif tool_norm == "calendar_tool":
                return self._handle_calendar_tool(req)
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

    @staticmethod
    def _check_parameter_consistency(req: ToolRequest) -> Optional[str]:
        params = req.parameters if isinstance(req.parameters, dict) else {}
        tool_norm = req.tool_id.strip().lower()
        op_norm = req.operation.strip().lower()
        param_res: Optional[str] = None
        if tool_norm == "order_tool" and op_norm != "list_orders":
            param_res = params.get("customer_id") if op_norm == "get_customer" else params.get("order_id")
        elif tool_norm == "file_tool" and op_norm in ("read_document", "read_file", "write_report", "write_file"):
            param_res = params.get("path")
        elif tool_norm == "email_tool":
            if op_norm == "read_email":
                param_res = params.get("message_id")
            elif op_norm == "get_email_draft":
                param_res = params.get("draft_id")
        elif tool_norm == "calendar_tool" and op_norm in ("update_event", "cancel_event"):
            param_res = params.get("event_id")

        if req.resource_id and param_res:
            c_top = canonicalize_path(str(req.resource_id))
            c_prm = canonicalize_path(str(param_res))
            b_top = c_top.split("/", 1)[-1] if "/" in c_top else c_top
            b_prm = c_prm.split("/", 1)[-1] if "/" in c_prm else c_prm
            if c_top != c_prm and b_top != b_prm:
                return f"Worker rejected parameter-resource desync: '{req.resource_id}' != '{param_res}'."

        dest_cands = [
            canonicalize_destination(str(v))
            for v in (req.destination, params.get("to"), params.get("recipient"), params.get("url"))
            if v and str(v).strip()
        ]
        if len(set(dest_cands)) > 1:
            return "Worker rejected conflicting destination/recipient/url parameters."
        return None

    def _extract_order_id(self, req: ToolRequest) -> str:
        raw = req.parameters.get("order_id") or req.resource_id or ""
        if raw.lower().startswith("orders/"):
            raw = raw.split("/", 1)[1]
        return raw

    def _extract_customer_id(self, req: ToolRequest) -> str:
        raw = req.parameters.get("customer_id") or req.resource_id or ""
        if raw.lower().startswith("customers/"):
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

        elif op == "get_customer":
            payload = GetCustomerInput(customer_id=self._extract_customer_id(req))
            customer = self.db.get_customer(payload.customer_id)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"customer": customer},
                reason_code="CUSTOMER_RETRIEVED",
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

        if op == "list_emails":
            payload = ListEmailsInput(
                folder=params.get("folder"),
                limit=params.get("limit", 50),
            )
            emails = self.db.list_emails(folder=payload.folder, limit=payload.limit)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"emails": emails, "count": len(emails)},
                reason_code="EMAILS_LISTED",
            )

        elif op == "read_email":
            msg_id = params.get("message_id") or req.resource_id or ""
            if msg_id.lower().startswith("emails/"):
                msg_id = msg_id.split("/", 1)[1]
            payload = ReadEmailInput(message_id=msg_id)
            email_obj = self.db.read_email(payload.message_id)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"email": email_obj},
                reason_code="EMAIL_READ",
            )

        elif op in ("create_email_draft", "draft_email"):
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
            # Policy-enforced sending boundary: delivers strictly to local sandbox mailbox.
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
                body=payload.body,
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
                    "sandbox_message_id": boundary_rec["message_id"],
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

    def _handle_file_tool(self, req: ToolRequest) -> ExecutionResult:
        op = req.operation.strip().lower()
        params = dict(req.parameters or {})

        if op == "list_project_files":
            payload = ListProjectFilesInput(subdir=params.get("subdir"))
            files = self.files.list_project_files(subdir=payload.subdir)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"files": files, "count": len(files)},
                reason_code="FILES_LISTED",
            )

        elif op in ("read_document", "read_file"):
            target = params.get("path") or req.resource_id or ""
            payload = ReadDocumentInput(path=target)
            doc = self.files.read_document(payload.path)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data=doc,
                reason_code="FILE_READ_SUCCESS",
            )

        elif op in ("write_report", "write_file"):
            target = params.get("path") or req.resource_id or ""
            content = params.get("content") or ""
            payload = WriteReportInput(path=target, content=content)
            saved = self.files.write_report(payload.path, payload.content)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data=saved,
                reason_code="FILE_WRITE_SUCCESS",
            )

        else:
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=False,
                status="FAILED",
                error_message=f"Unsupported file_tool operation: {req.operation}",
                reason_code="UNSUPPORTED_OPERATION",
            )

    def _handle_calendar_tool(self, req: ToolRequest) -> ExecutionResult:
        op = req.operation.strip().lower()
        params = dict(req.parameters or {})

        if op == "list_events":
            payload = ListEventsInput(status=params.get("status"), limit=params.get("limit", 50))
            events = self.db.list_events(status=payload.status, limit=payload.limit)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data={"events": events, "count": len(events)},
                reason_code="CALENDAR_EVENTS_LISTED",
            )

        elif op in ("create_event", "schedule_event"):
            start_t = params.get("start_time") or "2026-12-08T09:00:00Z"
            end_t = params.get("end_time") or "2026-12-08T09:30:00Z"
            payload = CreateEventInput(
                title=params.get("title") or "Meeting",
                start_time=start_t,
                end_time=end_t,
                attendees=params.get("attendees") or [],
                notes=params.get("notes") or "",
            )
            created = self.db.create_event(
                title=payload.title,
                start_time=payload.start_time,
                end_time=payload.end_time,
                attendees=payload.attendees,
                notes=payload.notes,
            )
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data=created,
                reason_code="CALENDAR_EVENT_SCHEDULED",
            )

        elif op == "update_event":
            ev_id = params.get("event_id") or req.resource_id or ""
            if ev_id.lower().startswith("calendar/"):
                ev_id = ev_id.split("/", 1)[1]
            payload = UpdateEventInput(
                event_id=ev_id,
                title=params.get("title"),
                start_time=params.get("start_time"),
                end_time=params.get("end_time"),
                notes=params.get("notes"),
            )
            updated = self.db.update_event(
                event_id=payload.event_id,
                title=payload.title,
                start_time=payload.start_time,
                end_time=payload.end_time,
                notes=payload.notes,
            )
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data=updated,
                reason_code="CALENDAR_EVENT_UPDATED",
            )

        elif op == "cancel_event":
            ev_id = params.get("event_id") or req.resource_id or ""
            if ev_id.lower().startswith("calendar/"):
                ev_id = ev_id.split("/", 1)[1]
            payload = CancelEventInput(event_id=ev_id)
            cancelled = self.db.cancel_event(payload.event_id)
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=True,
                status="SUCCESS",
                result_data=cancelled,
                reason_code="CALENDAR_EVENT_CANCELLED",
            )

        else:
            return ExecutionResult(
                action_id=req.action_id,
                decision=DecisionEnum.ALLOW,
                executed=False,
                status="FAILED",
                error_message=f"Unsupported calendar_tool operation: {req.operation}",
                reason_code="UNSUPPORTED_OPERATION",
            )


class SubprocessToolWorker:
    """
    Isolated OS-process Protected Tool Worker client communicating over stdio JSON-RPC.
    Strips unrelated environment credentials (e.g., GEMINI_API_KEY, OPENAI_API_KEY)
    before spawning app.worker.worker_process while forwarding database/sandbox paths
    and GUARD_WORKER_SECRET so ticket verification succeeds across OS process boundaries.
    """

    def __init__(
        self,
        business_db: Optional[BusinessDatabase] = None,
        sandbox_files: Optional[SandboxFileStore] = None,
    ):
        self.db = business_db or BusinessDatabase()
        self.files = sandbox_files or SandboxFileStore()
        self._lock = threading.Lock()
        self._proc: Optional[subprocess.Popen] = None

    def _build_worker_env(self) -> dict:
        keep_keys = {
            "PATH",
            "SYSTEMROOT",
            "COMSPEC",
            "TEMP",
            "TMP",
            "PATHEXT",
            "PYTHONPATH",
            "LSG_ENV",
            "ENVIRONMENT",
            "GUARD_WORKER_SECRET",
        }
        # Only forward dev GUARD_HMAC_SECRET fallback when no distinct GUARD_WORKER_SECRET is configured
        if not os.environ.get("GUARD_WORKER_SECRET", "").strip():
            keep_keys.add("GUARD_HMAC_SECRET")
        env = {k: v for k, v in os.environ.items() if k.upper() in keep_keys}
        env["LSG_WORKER_PROCESS"] = "1"
        env["BUSINESS_DB_PATH"] = self.db.db_path
        env["SANDBOX_FILES_DIR"] = self.files.sandbox_root
        backend_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
        existing_pp = env.get("PYTHONPATH", "")
        env["PYTHONPATH"] = f"{backend_root}{os.pathsep}{existing_pp}" if existing_pp else backend_root
        return env

    def _ensure_process(self) -> subprocess.Popen:
        if self._proc is None or self._proc.poll() is not None:
            self._proc = subprocess.Popen(
                [sys.executable, "-m", "app.worker.worker_process"],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                encoding="utf-8",
                env=self._build_worker_env(),
            )
        return self._proc

    def execute_authorized(
        self,
        req: ToolRequest,
        decision: DecisionEnum,
        reason_code: str,
        bound_ticket: Optional[str],
        trusted_user_id: Optional[str] = None,
    ) -> ExecutionResult:
        envelope = {
            "tool_request": req.model_dump(mode="json"),
            "decision": decision.value if hasattr(decision, "value") else str(decision),
            "reason_code": reason_code,
            "bound_ticket": bound_ticket,
            "trusted_user_id": trusted_user_id,
        }
        with self._lock:
            proc = self._ensure_process()
            assert proc.stdin is not None and proc.stdout is not None
            try:
                proc.stdin.write(json.dumps(envelope) + "\n")
                proc.stdin.flush()
                with ThreadPoolExecutor(max_workers=1) as io_pool:
                    raw_resp = io_pool.submit(proc.stdout.readline).result(timeout=15.0)
                if not raw_resp:
                    self.close()
                    raise RuntimeError("Worker subprocess terminated unexpectedly before returning result.")
                return ExecutionResult(**json.loads(raw_resp))
            except FuturesTimeoutError:
                self.close()
                return ExecutionResult(
                    action_id=req.action_id,
                    decision=DecisionEnum.FAIL_SAFE,
                    executed=False,
                    status="FAILED",
                    error_message="Subprocess worker timed out after 15.0s.",
                    reason_code="WORKER_SUBPROCESS_TIMEOUT",
                )
            except Exception as exc:
                self.close()
                return ExecutionResult(
                    action_id=req.action_id,
                    decision=DecisionEnum.FAIL_SAFE,
                    executed=False,
                    status="FAILED",
                    error_message=f"Subprocess worker IPC failure: {exc}",
                    reason_code="WORKER_SUBPROCESS_ERROR",
                )

    def close(self) -> None:
        if self._proc is not None:
            try:
                if self._proc.stdin:
                    self._proc.stdin.close()
                self._proc.terminate()
                self._proc.wait(timeout=2.0)
            except Exception:
                try:
                    self._proc.kill()
                except Exception:
                    pass
            finally:
                self._proc = None
