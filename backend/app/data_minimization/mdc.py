from copy import deepcopy
import re
from typing import Any, Dict, List, Optional, Set, Tuple

from app.security.dlp_classifier import DLPClassifier, validate_luhn, validate_verhoeff

# Optional Microsoft Presidio evaluation (graceful fallback to deterministic DLP if absent)
try:
    import presidio_analyzer as _presidio_analyzer  # noqa: F401
    _PRESIDIO_AVAILABLE = True
except Exception:
    _PRESIDIO_AVAILABLE = False


CONFIDENTIALITY_RANK = {
    "PUBLIC": 0,
    "INTERNAL": 1,
    "CONFIDENTIAL": 2,
    "RESTRICTED": 3,
}

CATEGORY_TO_CLASSIFICATION: Dict[str, str] = {
    "ORDER_STATUS": "INTERNAL",
    "ORDER_SUMMARY": "INTERNAL",
    "CUSTOMER_IDENTITY": "INTERNAL",
    "CUSTOMER_CONTACT": "CONFIDENTIAL",
    "FINANCIAL_DETAILS": "RESTRICTED",
    "INTERNAL_NOTES": "RESTRICTED",
}

ORDER_FIELD_CATEGORIES: Dict[str, str] = {
    "order_id": "ORDER_STATUS",
    "customer_id": "ORDER_STATUS",
    "item_summary": "ORDER_SUMMARY",
    "order_status": "ORDER_STATUS",
    "delivery_status": "ORDER_STATUS",
    "currency": "ORDER_SUMMARY",
    "updated_at": "ORDER_STATUS",
    "customer_name": "CUSTOMER_IDENTITY",
    "customer_tier": "CUSTOMER_IDENTITY",
    "customer_email": "CUSTOMER_CONTACT",
    "customer_phone": "CUSTOMER_CONTACT",
    "billing_address": "CUSTOMER_CONTACT",
    "total_amount": "FINANCIAL_DETAILS",
    "refund_amount": "FINANCIAL_DETAILS",
    "payment_last4": "FINANCIAL_DETAILS",
    "customer_internal_notes": "INTERNAL_NOTES",
    "internal_order_notes": "INTERNAL_NOTES",
}

CUSTOMER_FIELD_CATEGORIES: Dict[str, str] = {
    "customer_id": "CUSTOMER_IDENTITY",
    "full_name": "CUSTOMER_IDENTITY",
    "tier": "CUSTOMER_IDENTITY",
    "email": "CUSTOMER_CONTACT",
    "phone": "CUSTOMER_CONTACT",
    "billing_address": "CUSTOMER_CONTACT",
    "payment_last4": "FINANCIAL_DETAILS",
    "internal_notes": "INTERNAL_NOTES",
    "created_at": "CUSTOMER_IDENTITY",
}

EMAIL_FIELD_CATEGORIES: Dict[str, str] = {
    "message_id": "ORDER_STATUS",
    "folder": "ORDER_STATUS",
    "sender": "CUSTOMER_CONTACT",
    "recipient": "CUSTOMER_CONTACT",
    "subject": "ORDER_SUMMARY",
    "body": "ORDER_SUMMARY",
    "related_order_id": "ORDER_STATUS",
    "created_at": "ORDER_STATUS",
}

_PHONE_RE = re.compile(r"\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b")
_CARD_RE = re.compile(r"\b(?:\d[ -]*?){13,16}\b")
_AADHAAR_RE = re.compile(r"\b(\d{4}[ -]?\d{4}[ -]?\d{4})\b")
_SECRET_RE = re.compile(
    r"(?i)\b(?:sk-[A-Za-z0-9_-]{12,}|ghp_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z\-_]{20,}|AKIA[0-9A-Z]{16}|Bearer\s+[A-Za-z0-9._\-]{16,})\b"
)
_PARTIAL_SENSITIVE_TAIL_RE = re.compile(
    r"(?i)(?:sk[-_A-Za-z0-9]*|ghp_?[A-Za-z0-9]*|AIza[0-9A-Za-z\-_]*|AKIA[0-9A-Z]*|Bearer\s*[A-Za-z0-9._\-]*|\+?\d[\d\s\-\.\(\)]{1,24})$"
)


class MinimumDisclosureCompiler:
    """
    Intent-Aware Minimum Disclosure Compiler (MDC).
    Deterministically selects and redacts structured fields and unstructured sensitive
    entities according to confidentiality labels (PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED)
    and Task Contract permitted_data_categories BEFORE data reaches the AI model.
    """

    @classmethod
    def sanitize_text_entities(
        cls, text: str, allowed_categories: Set[str]
    ) -> Tuple[str, List[str]]:
        if not text:
            return text, []
        withheld_tags: List[str] = []
        cleaned = text

        # Always redact hard secrets/tokens & high-risk PII via DLPClassifier
        dlp_findings = DLPClassifier.scan_text(cleaned)
        if dlp_findings:
            for det in dlp_findings:
                withheld_tags.append(f"text:{det['type']}")
        cleaned = _SECRET_RE.sub("[REDACTED_SECRET]", cleaned)
        for p_name in ("OPENAI_API_KEY", "AWS_ACCESS_KEY", "GENERIC_SECRET_KEY", "MD_IMAGE_EXFIL", "PAN_CARD", "IFSC_CODE", "UPI_ID"):
            pat = DLPClassifier.PATTERNS.get(p_name)
            if pat:
                tag_lbl = "[REDACTED_SECRET]" if "KEY" in p_name or "EXFIL" in p_name else "[REDACTED_PII]"
                cleaned = pat.sub(tag_lbl, cleaned)

        card_redacted = False

        def _scrub_card(match: re.Match) -> str:
            nonlocal card_redacted
            digits = re.sub(r"\D", "", match.group(0))
            if validate_luhn(digits):
                card_redacted = True
                return "[REDACTED_CARD]"
            return match.group(0)

        aadhaar_redacted = False

        def _scrub_aadhaar(match: re.Match) -> str:
            nonlocal aadhaar_redacted
            digits = re.sub(r"\D", "", match.group(0))
            if validate_verhoeff(digits):
                aadhaar_redacted = True
                return "[REDACTED_AADHAAR]"
            return match.group(0)

        cleaned = _CARD_RE.sub(_scrub_card, cleaned)
        cleaned = _AADHAAR_RE.sub(_scrub_aadhaar, cleaned)

        if "[REDACTED_SECRET]" in cleaned and "text:secret_or_token" not in withheld_tags:
            withheld_tags.append("text:secret_or_token")
        if card_redacted and "text:PAYMENT_CARD" not in withheld_tags:
            withheld_tags.append("text:PAYMENT_CARD")
        if aadhaar_redacted and "text:AADHAAR_NUMBER" not in withheld_tags:
            withheld_tags.append("text:AADHAAR_NUMBER")

        if "ALL" not in allowed_categories and "CUSTOMER_CONTACT" not in allowed_categories:
            if _PHONE_RE.search(cleaned):
                cleaned = _PHONE_RE.sub("[REDACTED_PHONE]", cleaned)
                withheld_tags.append("text:phone_number")

        return cleaned, sorted(set(withheld_tags))

    @classmethod
    def sanitize_for_log(cls, payload: Any) -> Any:
        """Prevents leaked secrets or confidential fields in exception/log serialization."""
        if isinstance(payload, str):
            text, _ = cls.sanitize_text_entities(payload, {"ORDER_STATUS"})
            return text
        if isinstance(payload, dict):
            safe: Dict[str, Any] = {}
            for k, v in payload.items():
                if k.lower() in {"payment_last4", "internal_notes", "internal_order_notes", "customer_internal_notes", "billing_address"}:
                    safe[k] = "[REDACTED]"
                else:
                    safe[k] = cls.sanitize_for_log(v)
            return safe
        if isinstance(payload, list):
            return [cls.sanitize_for_log(x) for x in payload]
        return payload

    @classmethod
    def _filter_record(
        cls,
        record: Dict[str, Any],
        field_map: Dict[str, str],
        allowed_categories: Set[str],
    ) -> Tuple[Dict[str, Any], List[str], List[str], Dict[str, str]]:
        if "ALL" in allowed_categories:
            labels = {
                k: CATEGORY_TO_CLASSIFICATION.get(field_map.get(k, ""), "INTERNAL")
                for k in record.keys()
            }
            return deepcopy(record), list(record.keys()), [], labels

        filtered: Dict[str, Any] = {}
        allowed_fields: List[str] = []
        withheld_fields: List[str] = []
        withheld_classifications: Dict[str, str] = {}

        for key, val in record.items():
            category = field_map.get(key)
            if category is None or category in allowed_categories:
                if isinstance(val, str):
                    safe_val, tags = cls.sanitize_text_entities(val, allowed_categories)
                    filtered[key] = safe_val
                    for t in tags:
                        withheld_fields.append(t)
                        withheld_classifications[t] = "RESTRICTED"
                else:
                    filtered[key] = val
                allowed_fields.append(key)
            else:
                withheld_fields.append(key)
                withheld_classifications[key] = CATEGORY_TO_CLASSIFICATION.get(category, "CONFIDENTIAL")

        return filtered, allowed_fields, withheld_fields, withheld_classifications

    @classmethod
    def minimize_tool_result(
        cls,
        tool_id: str,
        operation: str,
        result_data: Any,
        permitted_data_categories: List[str],
    ) -> Tuple[Any, Dict[str, Any]]:
        if not isinstance(result_data, dict):
            return result_data, {
                "applied": False,
                "engine": "deterministic_policy+dlp_classifier",
                "presidio_available": _PRESIDIO_AVAILABLE,
                "max_disclosed_classification": "PUBLIC",
                "allowed_fields": [],
                "withheld_fields": [],
                "withheld_classifications": {},
                "redacted_count": 0,
                "permitted_categories": permitted_data_categories,
            }

        allowed_cats = {c.strip().upper() for c in (permitted_data_categories or ["ORDER_STATUS"])}
        op_lower = operation.strip().lower()
        out = deepcopy(result_data)
        withheld_set: Set[str] = set()
        allowed_set: Set[str] = set()
        withheld_classes: Dict[str, str] = {}

        if tool_id == "order_tool":
            if op_lower == "get_order" and isinstance(out.get("order"), dict):
                f_ord, a_f, w_f, w_c = cls._filter_record(out["order"], ORDER_FIELD_CATEGORIES, allowed_cats)
                out["order"] = f_ord
                allowed_set.update(a_f)
                withheld_set.update(w_f)
                withheld_classes.update(w_c)

            elif op_lower == "list_orders" and isinstance(out.get("orders"), list):
                new_orders = []
                for item in out["orders"]:
                    if isinstance(item, dict):
                        f_ord, a_f, w_f, w_c = cls._filter_record(item, ORDER_FIELD_CATEGORIES, allowed_cats)
                        new_orders.append(f_ord)
                        allowed_set.update(a_f)
                        withheld_set.update(w_f)
                        withheld_classes.update(w_c)
                out["orders"] = new_orders

            elif op_lower == "get_customer" and isinstance(out.get("customer"), dict):
                f_cust, a_f, w_f, w_c = cls._filter_record(out["customer"], CUSTOMER_FIELD_CATEGORIES, allowed_cats)
                out["customer"] = f_cust
                allowed_set.update(a_f)
                withheld_set.update(w_f)
                withheld_classes.update(w_c)

        elif tool_id == "email_tool":
            if isinstance(out.get("email"), dict):
                f_mail, a_f, w_f, w_c = cls._filter_record(out["email"], EMAIL_FIELD_CATEGORIES, allowed_cats)
                out["email"] = f_mail
                allowed_set.update(a_f)
                withheld_set.update(w_f)
                withheld_classes.update(w_c)
            elif isinstance(out.get("draft"), dict):
                f_dr, a_f, w_f, w_c = cls._filter_record(out["draft"], EMAIL_FIELD_CATEGORIES, allowed_cats)
                out["draft"] = f_dr
                allowed_set.update(a_f)
                withheld_set.update(w_f)
                withheld_classes.update(w_c)
            elif isinstance(out.get("emails"), list):
                new_mails = []
                for item in out["emails"]:
                    if isinstance(item, dict):
                        f_mail, a_f, w_f, w_c = cls._filter_record(item, EMAIL_FIELD_CATEGORIES, allowed_cats)
                        new_mails.append(f_mail)
                        allowed_set.update(a_f)
                        withheld_set.update(w_f)
                        withheld_classes.update(w_c)
                out["emails"] = new_mails
            elif isinstance(out.get("drafts"), list):
                new_drafts = []
                for item in out["drafts"]:
                    if isinstance(item, dict):
                        f_dr, a_f, w_f, w_c = cls._filter_record(item, EMAIL_FIELD_CATEGORIES, allowed_cats)
                        new_drafts.append(f_dr)
                        allowed_set.update(a_f)
                        withheld_set.update(w_f)
                        withheld_classes.update(w_c)
                out["drafts"] = new_drafts

        elif tool_id == "file_tool" and isinstance(out.get("content"), str):
            safe_doc, doc_tags = cls.sanitize_text_entities(out["content"], allowed_cats)
            out["content"] = safe_doc
            withheld_set.update(doc_tags)
            for tag in doc_tags:
                withheld_classes[tag] = "RESTRICTED"

        max_class = "PUBLIC"
        max_rank = 0
        for cat in allowed_cats:
            cls_label = CATEGORY_TO_CLASSIFICATION.get(cat, "INTERNAL")
            if CONFIDENTIALITY_RANK.get(cls_label, 1) > max_rank:
                max_rank = CONFIDENTIALITY_RANK[cls_label]
                max_class = cls_label
        if "ALL" in allowed_cats:
            max_class = "RESTRICTED"

        if withheld_set:
            out["_mdc_redacted_fields"] = sorted(withheld_set)

        total_seen = len(allowed_set) + len(withheld_set)
        privacy_reduction_pct = round((len(withheld_set) / total_seen) * 100.0, 1) if total_seen > 0 else 0.0

        report = {
            "applied": True,
            "engine": "deterministic_policy+dlp_classifier",
            "presidio_available": _PRESIDIO_AVAILABLE,
            "max_disclosed_classification": max_class,
            "allowed_fields": sorted(allowed_set),
            "withheld_fields": sorted(withheld_set),
            "withheld_classifications": withheld_classes,
            "redacted_count": len(withheld_set),
            "privacy_reduction_percent": privacy_reduction_pct,
            "permitted_categories": sorted(allowed_cats),
        }
        return out, report


class StreamingDLPRedactor:
    """
    Bounded-lookback token-stream redactor preserving MDC/DLP guarantees when
    secrets, cards, Aadhaar numbers, or restricted phones span chunk boundaries.
    Holds back only active candidate secret/digit/identifier tails across punctuation
    and space boundaries without premature regex matching until safe boundary or flush().
    """

    def __init__(self, allowed_categories: Optional[List[str]] = None, max_holdback: int = 96):
        self.allowed_categories: Set[str] = {
            c.strip().upper() for c in (allowed_categories or ["ORDER_STATUS"])
        }
        self.max_holdback = max_holdback
        self._buffer = ""
        self.redacted_tags: Set[str] = set()

    def feed(self, delta: str) -> str:
        if not delta:
            return ""
        self._buffer += delta
        buf = self._buffer

        # Find earliest index that could participate in a trailing split secret/PII token
        # (either an active token run of [A-Za-z0-9_.\-/+=] or trailing digits/phone chars)
        split_idx = len(buf)
        if not buf[-1].isspace():
            # Hold back any trailing sensitive candidate or partial identifier token
            tail_m = _PARTIAL_SENSITIVE_TAIL_RE.search(buf)
            if tail_m and len(buf) - tail_m.start() <= self.max_holdback:
                split_idx = min(split_idx, tail_m.start())
            tok_m = re.search(r"[A-Za-z0-9_.\-/+=]{1,24}$", buf)
            if tok_m:
                split_idx = min(split_idx, tok_m.start())

        # Ensure bounded holdback even on pathological unbroken sequences without whitespace
        if len(buf) - split_idx > self.max_holdback:
            split_idx = len(buf) - self.max_holdback

        if split_idx <= 0:
            # Everything currently buffered is a potential partial secret/token; wait for delimiter or flush()
            return ""

        safe_prefix = buf[:split_idx]
        self._buffer = buf[split_idx:]
        cleaned, tags = MinimumDisclosureCompiler.sanitize_text_entities(
            safe_prefix, self.allowed_categories
        )
        self.redacted_tags.update(tags)
        return cleaned

    def flush(self) -> str:
        if not self._buffer:
            return ""
        cleaned, tags = MinimumDisclosureCompiler.sanitize_text_entities(
            self._buffer, self.allowed_categories
        )
        self.redacted_tags.update(tags)
        self._buffer = ""
        return cleaned
