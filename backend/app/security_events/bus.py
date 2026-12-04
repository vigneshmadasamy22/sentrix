import asyncio
import datetime
import queue
import threading
import uuid
from collections import deque
from typing import Any, Deque, Dict, List, Optional


VALID_EVENT_TYPES = {
    "AI_LISTENING",
    "AI_THINKING",
    "AI_SPEAKING",
    "TOOL_ACTION_REQUESTED",
    "PROMPT_INJECTION_SUSPECTED",
    "TOOL_ACTION_BLOCKED",
    "HUMAN_APPROVAL_REQUIRED",
    "TOOL_ACTION_ALLOWED",
    "TOOL_EXECUTION_SUCCEEDED",
    "TASK_COMPLETED",
    "TASK_FAILED",
}


class SecurityEventBus:
    """
    Trusted backend security event publisher/subscriber.
    Emits strongly-typed security and lifecycle events correlated by request_id,
    action_id, and trace_id so frontend robot shield states respond ONLY to
    verified backend detections and policy decisions.
    """

    def __init__(self, max_history_per_session: int = 200):
        self._lock = threading.Lock()
        self._history: Dict[str, Deque[Dict[str, Any]]] = {}
        self._subscribers: Dict[str, List[queue.Queue]] = {}
        self._max_history = max_history_per_session

    def emit(
        self,
        *,
        session_id: str,
        task_id: str,
        event_type: str,
        message: str,
        request_id: Optional[str] = None,
        severity: str = "INFO",
        source: Optional[str] = None,
        risk_category: Optional[str] = None,
        tool_id: Optional[str] = None,
        operation: Optional[str] = None,
        action_id: Optional[str] = None,
        decision: Optional[str] = None,
        reason_code: Optional[str] = None,
        adapter_invoked: Optional[bool] = None,
        state_unchanged: Optional[bool] = None,
        sip_evidence_id: Optional[str] = None,
        trace_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        etype = event_type if event_type in VALID_EVENT_TYPES else "TASK_FAILED"
        evt = {
            "event_id": f"evt_{uuid.uuid4().hex[:12]}",
            "request_id": request_id or f"req_{uuid.uuid4().hex[:10]}",
            "task_id": task_id,
            "session_id": session_id,
            "event_type": etype,
            "severity": severity,
            "source": source,
            "risk_category": risk_category,
            "tool_id": tool_id,
            "operation": operation,
            "action_id": action_id,
            "decision": decision,
            "reason_code": reason_code,
            "adapter_invoked": adapter_invoked,
            "state_unchanged": state_unchanged,
            "sip_evidence_id": sip_evidence_id,
            "message": message,
            "trace_id": trace_id,
            "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        }

        with self._lock:
            hist = self._history.setdefault(session_id, deque(maxlen=self._max_history))
            hist.append(evt)
            subs = list(self._subscribers.get(session_id, []))

        for sub_q in subs:
            try:
                sub_q.put_nowait(evt)
            except Exception:
                pass

        return evt

    def list_recent(self, session_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        with self._lock:
            hist = list(self._history.get(session_id, []))
        return hist[-max(1, limit):]

    def subscribe(self, session_id: str) -> queue.Queue:
        q: queue.Queue = queue.Queue(maxsize=250)
        with self._lock:
            self._subscribers.setdefault(session_id, []).append(q)
        return q

    def unsubscribe(self, session_id: str, q: queue.Queue) -> None:
        with self._lock:
            subs = self._subscribers.get(session_id)
            if not subs:
                return
            if q in subs:
                subs.remove(q)
            if not subs:
                self._subscribers.pop(session_id, None)

    async def stream_sse(self, session_id: str):
        """
        Async generator yielding SSE formatted backend security events.
        Replays recent alerts/blocks from the last 10s upon subscribe so events
        emitted right before EventSource connects are never lost.
        """
        import json

        q = self.subscribe(session_id)
        try:
            yield ": connected\n\n"
            now_utc = datetime.datetime.now(datetime.timezone.utc)
            for evt in self.list_recent(session_id, limit=10):
                if evt.get("event_type") in {"PROMPT_INJECTION_SUSPECTED", "TOOL_ACTION_BLOCKED", "HUMAN_APPROVAL_REQUIRED"}:
                    try:
                        ts = datetime.datetime.fromisoformat(evt["timestamp"])
                        if (now_utc - ts).total_seconds() <= 10.0:
                            yield f"event: security_event\ndata: {json.dumps(evt)}\n\n"
                    except Exception:
                        pass

            while True:
                try:
                    evt = await asyncio.to_thread(q.get, True, 8.0)
                    yield f"event: security_event\ndata: {json.dumps(evt)}\n\n"
                except queue.Empty:
                    yield ": keepalive\n\n"
        finally:
            self.unsubscribe(session_id, q)


global_security_event_bus = SecurityEventBus()
