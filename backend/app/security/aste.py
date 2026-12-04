import copy
import datetime
import uuid
from typing import Any, Dict, List, Optional

from app.persistence.ape import AuthorizationPersistenceEngine


class StagedTransactionEngine:
    """
    Limited-scope Atomic Staged Transaction Engine (ASTE) prototype.
    Supports staging and previewing local reversible mutations (SQLite order updates,
    local sandbox file writes, and local email drafts) against Task Contract rules,
    committing only after validation and rolling back unauthorized partial batches.
    Never claims irreversible external email delivery can be rolled back after sending.
    """

    SUPPORTED_SCOPES = {
        ("order_tool", "update_order_status"),
        ("order_tool", "update_refund_amount"),
        ("file_tool", "write_report"),
        ("file_tool", "write_file"),
        ("email_tool", "create_email_draft"),
    }

    def __init__(self):
        self._staged_batches: Dict[str, List[Dict[str, Any]]] = {}

    def stage_operation(
        self,
        task_id: str,
        tool_id: str,
        operation: str,
        parameters: Dict[str, Any],
        before_snapshot: Dict[str, Any],
    ) -> Dict[str, Any]:
        key = (tool_id.lower(), operation.lower())
        if key not in self.SUPPORTED_SCOPES:
            raise ValueError(
                f"Operation '{tool_id}.{operation}' is outside supported reversible ASTE scope "
                "(e.g., external email delivery cannot be staged for rollback)."
            )

        stage_id = f"stg_{uuid.uuid4().hex[:10]}"
        intended_outcome = AuthorizationPersistenceEngine.infer_outcome_class(
            tool_id, operation, parameters
        )
        preview = {
            "stage_id": stage_id,
            "task_id": task_id,
            "tool_id": tool_id,
            "operation": operation,
            "parameters": copy.deepcopy(parameters),
            "before_snapshot": copy.deepcopy(before_snapshot),
            "intended_outcome": intended_outcome,
            "status": "STAGED",
            "staged_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        }
        self._staged_batches.setdefault(task_id, []).append(preview)
        return preview

    def preview_batch(self, task_id: str) -> List[Dict[str, Any]]:
        return list(self._staged_batches.get(task_id, []))

    def rollback_batch(self, task_id: str) -> Dict[str, Any]:
        items = self._staged_batches.pop(task_id, [])
        for item in items:
            item["status"] = "ROLLED_BACK"
        return {
            "task_id": task_id,
            "rolled_back_count": len(items),
            "rolled_back_stages": [i["stage_id"] for i in items],
        }

    def mark_committed(self, task_id: str, stage_id: str) -> Optional[Dict[str, Any]]:
        for item in self._staged_batches.get(task_id, []):
            if item["stage_id"] == stage_id:
                item["status"] = "COMMITTED"
                return item
        return None


global_staged_tx_engine = StagedTransactionEngine()
