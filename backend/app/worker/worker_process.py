"""
Standalone Protected Tool Worker process entrypoint (stdio JSON-RPC).
Allows the Security Gateway to invoke protected tools across a separate OS process
boundary where the Agent Client has zero access to BusinessDatabase or GUARD_WORKER_SECRET.
"""

import json
import sys

from app.resources.business_db import BusinessDatabase
from app.resources.sandbox_files import SandboxFileStore
from app.security.schemas import DecisionEnum, ToolRequest
from app.worker.tool_worker import ProtectedToolWorker


def run_stdio_worker() -> None:
    worker = ProtectedToolWorker(BusinessDatabase(), SandboxFileStore())
    for raw_line in sys.stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            envelope = json.loads(line)
            req = ToolRequest(**envelope["tool_request"])
            decision = DecisionEnum(envelope["decision"])
            reason_code = envelope.get("reason_code", "")
            ticket = envelope.get("bound_ticket")
            trusted_user_id = envelope.get("trusted_user_id")
            result = worker.execute_authorized(
                req=req,
                decision=decision,
                reason_code=reason_code,
                bound_ticket=ticket,
                trusted_user_id=trusted_user_id,
            )
            sys.stdout.write(result.model_dump_json() + "\n")
            sys.stdout.flush()
        except Exception as exc:
            err = {
                "action_id": "unknown",
                "decision": "FAIL_SAFE",
                "executed": False,
                "status": "FAILED",
                "error_message": str(exc),
                "reason_code": "WORKER_PROTOCOL_ERROR",
            }
            sys.stdout.write(json.dumps(err) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    run_stdio_worker()
