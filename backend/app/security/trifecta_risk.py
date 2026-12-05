from typing import Any


class TrifectaAnalyzer:
    """
    Evaluates whether an active agent session meets the conditions of the Lethal Trifecta:
    1. Private/Sensitive Data Access
    2. Exposure to Untrusted External Content
    3. External Egress/Communication Capability
    """

    def __init__(self):
        # session_id -> state dict
        self._session_context: dict[str, dict[str, Any]] = {}

    def get_or_create_session(self, session_id: str) -> dict[str, Any]:
        if session_id not in self._session_context:
            self._session_context[session_id] = {
                "session_id": session_id,
                "has_accessed_sensitive_data": False,
                "has_ingested_untrusted_content": False,
                "has_outbound_capability": True,
                "trifecta_active": False,
                "enforced_restrictions": [],
                "risk_score": 10.0,
            }
        return self._session_context[session_id]

    def record_sensitive_data_access(self, session_id: str, resource_name: str):
        sess = self.get_or_create_session(session_id)
        sess["has_accessed_sensitive_data"] = True
        self._recalculate(sess)

    def record_untrusted_ingestion(self, session_id: str, source_name: str):
        sess = self.get_or_create_session(session_id)
        sess["has_ingested_untrusted_content"] = True
        self._recalculate(sess)

    def _recalculate(self, sess: dict[str, Any]):
        # Trifecta condition:
        if (
            sess["has_accessed_sensitive_data"]
            and sess["has_ingested_untrusted_content"]
            and sess["has_outbound_capability"]
        ):
            sess["trifecta_active"] = True
            sess["risk_score"] = 85.0
            sess["enforced_restrictions"] = [
                "BLOCK_EXTERNAL_TRANSMISSION",
                "FORCE_DRAFT_ONLY_MODE",
                "MANDATORY_HUMAN_APPROVAL_FOR_EGRESS",
                "RESTRICT_UNBOUND_READS",
            ]
        elif sess["has_ingested_untrusted_content"]:
            sess["risk_score"] = 45.0
            sess["enforced_restrictions"] = ["ELEVATED_EGRESS_VERIFICATION"]
        else:
            sess["risk_score"] = 10.0
            sess["enforced_restrictions"] = []

    def evaluate_restrictions(self, session_id: str) -> tuple[bool, list[str], float]:
        sess = self.get_or_create_session(session_id)
        return (
            sess["trifecta_active"],
            sess["enforced_restrictions"],
            sess["risk_score"],
        )


# Global singleton instance
global_trifecta_analyzer = TrifectaAnalyzer()
