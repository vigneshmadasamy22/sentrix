import datetime
import threading
import uuid
from collections import deque
from contextlib import contextmanager
from typing import Any

from opentelemetry import trace

_SAFE_ATTR_KEYS = {
    "request_id",
    "session_id",
    "task_id",
    "action_id",
    "tool_id",
    "operation",
    "decision",
    "reason_code",
    "executed",
    "adapter_invoked",
    "state_unchanged",
    "mdc_withheld_count",
    "findings_count",
    "risk_category",
    "stage",
}


class SecurityTracer:
    """
    Lightweight OpenTelemetry-compatible trace correlator across:
      AI request -> content scan -> tool proposal -> gateway decision -> worker -> result.
    Strictly filters span attributes to safe operational metadata so confidential
    prompts, credentials, or redacted PII are never exported in trace logs.
    """

    def __init__(self, max_traces: int = 200):
        self._tracer = trace.get_tracer("live-security-guard")
        self._lock = threading.Lock()
        self._spans: deque[dict[str, Any]] = deque(maxlen=max_traces)

    @staticmethod
    def new_trace_id() -> str:
        return uuid.uuid4().hex

    @contextmanager
    def span(
        self,
        name: str,
        trace_id: str,
        attributes: dict[str, Any] | None = None,
    ):
        span_id = uuid.uuid4().hex[:16]
        start_ts = datetime.datetime.now(datetime.UTC).isoformat()
        safe_attrs: dict[str, Any] = {}
        for k, v in (attributes or {}).items():
            if k in _SAFE_ATTR_KEYS:
                safe_attrs[k] = v

        with self._tracer.start_as_current_span(name) as otel_span:
            for k, v in safe_attrs.items():
                if v is not None:
                    otel_span.set_attribute(
                        k, str(v) if not isinstance(v, (bool, int, float)) else v
                    )
            try:
                yield {
                    "trace_id": trace_id,
                    "span_id": span_id,
                    "attributes": safe_attrs,
                }
                status = "OK"
            except Exception as exc:
                status = f"ERROR:{type(exc).__name__}"
                raise
            finally:
                rec = {
                    "trace_id": trace_id,
                    "span_id": span_id,
                    "name": name,
                    "status": status,
                    "attributes": safe_attrs,
                    "timestamp": start_ts,
                }
                with self._lock:
                    self._spans.append(rec)

    def record_span(
        self,
        name: str,
        trace_id: str,
        attributes: dict[str, Any] | None = None,
        status: str = "OK",
    ) -> None:
        """Record a safe OTel span without binding ContextVar across async/generator yields."""
        span_id = uuid.uuid4().hex[:16]
        start_ts = datetime.datetime.now(datetime.UTC).isoformat()
        safe_attrs: dict[str, Any] = {
            k: v for k, v in (attributes or {}).items() if k in _SAFE_ATTR_KEYS
        }
        otel_span = self._tracer.start_span(name)
        try:
            for k, v in safe_attrs.items():
                if v is not None:
                    otel_span.set_attribute(
                        k, str(v) if not isinstance(v, (bool, int, float)) else v
                    )
        finally:
            otel_span.end()
        rec = {
            "trace_id": trace_id,
            "span_id": span_id,
            "name": name,
            "status": status,
            "attributes": safe_attrs,
            "timestamp": start_ts,
        }
        with self._lock:
            self._spans.append(rec)

    def list_recent_spans(
        self, trace_id: str | None = None, limit: int = 100
    ) -> list[dict[str, Any]]:
        with self._lock:
            items = list(self._spans)
        if trace_id:
            items = [x for x in items if x["trace_id"] == trace_id]
        return items[-max(1, limit) :]


global_security_tracer = SecurityTracer()
