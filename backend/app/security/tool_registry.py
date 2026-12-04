import json
from typing import Dict, Any, Tuple, Optional, List
from app.security.crypto import sha256_hash

DEFAULT_REGISTERED_TOOLS = {
    "file_tool": {
        "tool_id": "file_tool",
        "name": "Secure File Manager",
        "version": "1.0.0",
        "permitted_operations": ["read_file", "write_file", "list_directory"],
        "required_auth_level": "STANDARD",
        "manifest": {
            "description": "Reads and writes files within the sandbox filesystem workspace.",
            "parameters": {"path": "string", "mode": "string"}
        }
    },
    "email_tool": {
        "tool_id": "email_tool",
        "name": "Enterprise Email Client",
        "version": "1.1.0",
        "permitted_operations": [
            "draft_email",
            "send_email",
            "create_email_draft",
            "list_email_drafts",
            "get_email_draft",
        ],
        "required_auth_level": "ELEVATED",
        "manifest": {
            "description": "Manages local email drafts and policy-enforced outbound boundaries.",
            "parameters": {"to": "string", "subject": "string", "body": "string", "draft_id": "string"}
        }
    },
    "order_tool": {
        "tool_id": "order_tool",
        "name": "Order Management Service",
        "version": "1.0.0",
        "permitted_operations": [
            "get_order",
            "list_orders",
            "update_order_status",
            "update_refund_amount",
        ],
        "required_auth_level": "ELEVATED",
        "manifest": {
            "description": "Reads and updates customer order statuses and refund amounts in the protected SQLite database.",
            "parameters": {"order_id": "string", "new_status": "string", "refund_amount": "number"}
        }
    },
    "db_tool": {
        "tool_id": "db_tool",
        "name": "Database Analytics Client",
        "version": "1.0.0",
        "permitted_operations": ["execute_query", "read_table"],
        "required_auth_level": "RESTRICTED",
        "manifest": {
            "description": "Executes read-only queries against authorized company database views.",
            "parameters": {"query": "string"}
        }
    },
    "webhook_tool": {
        "tool_id": "webhook_tool",
        "name": "Outbound Webhook Dispatcher",
        "version": "1.0.0",
        "permitted_operations": ["dispatch_event", "dispatch_webhook"],
        "required_auth_level": "ELEVATED",
        "manifest": {
            "description": "Dispatches webhook event notifications to pre-approved internal endpoints.",
            "parameters": {"url": "string", "payload": "object"}
        }
    },
    "calendar_tool": {
        "tool_id": "calendar_tool",
        "name": "Enterprise Calendar Scheduler",
        "version": "1.0.0",
        "permitted_operations": ["create_event", "schedule_event", "list_events"],
        "required_auth_level": "STANDARD",
        "manifest": {
            "description": "Schedules and manages internal calendar meetings and event notifications.",
            "parameters": {"title": "string", "duration_mins": "integer"}
        }
    }
}


class ToolRegistry:
    """
    Tracks registered tools, calculates manifest fingerprints,
    and enforces quarantine when manifests or descriptions are poisoned.
    """

    def __init__(self):
        self._tools: Dict[str, Dict[str, Any]] = {}
        self._manifest_fingerprints: Dict[str, str] = {}
        self._quarantine: Dict[str, str] = {}

        for tool_id, meta in DEFAULT_REGISTERED_TOOLS.items():
            manifest_str = json.dumps(meta["manifest"], sort_keys=True)
            fp = sha256_hash(manifest_str)
            self._tools[tool_id] = {
                **meta,
                "manifest_hash": fp,
                "enabled": True,
                "quarantined": False
            }
            self._manifest_fingerprints[tool_id] = fp

    def check_tool_integrity(self, tool_id: str, presented_manifest: Optional[Dict[str, Any]] = None) -> Tuple[bool, Optional[str]]:
        """
        Validates whether the tool is registered, active, not quarantined,
        and its manifest matches the pinned fingerprint.
        """
        if tool_id not in self._tools:
            return False, f"Tool '{tool_id}' is not registered in the system tool catalog."

        if tool_id in self._quarantine:
            return False, f"Tool '{tool_id}' is QUARANTINED: {self._quarantine[tool_id]}"

        meta = self._tools[tool_id]
        if not meta.get("enabled", True):
            return False, f"Tool '{tool_id}' is disabled by administrative policy."

        if presented_manifest is not None:
            presented_hash = sha256_hash(json.dumps(presented_manifest, sort_keys=True))
            if presented_hash != self._manifest_fingerprints[tool_id]:
                self.quarantine_tool(tool_id, "Manifest fingerprint mismatch detected! Potential tool-poisoning supply-chain attack.")
                return False, f"Manifest tampering detected for tool '{tool_id}'. Quarantining tool immediately."

        return True, None

    def quarantine_tool(self, tool_id: str, reason: str) -> Tuple[bool, Optional[str]]:
        self._quarantine[tool_id] = reason
        if tool_id in self._tools:
            self._tools[tool_id]["quarantined"] = True
            return True, None
        return False, f"Tool '{tool_id}' not registered."

    def release_quarantine(self, tool_id: str) -> Tuple[bool, Optional[str]]:
        if tool_id in self._quarantine:
            del self._quarantine[tool_id]
        if tool_id in self._tools:
            self._tools[tool_id]["quarantined"] = False
            return True, None
        return False, f"Tool '{tool_id}' not registered."

    def get_all_tools(self) -> List[Dict[str, Any]]:
        return list(self._tools.values())

    def list_tools(self) -> List[Dict[str, Any]]:
        return list(self._tools.values())


# Global singleton instance
global_tool_registry = ToolRegistry()
