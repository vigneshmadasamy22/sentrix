import os
import hmac
import hashlib
import json
from typing import Any, Dict

# Secret key for HMAC signing (derived or from environment)
SECRET_KEY = os.environ.get("GUARD_HMAC_SECRET", "live-security-guard-hackathon-2026-secret-key").encode("utf-8")


def sha256_hash(data: str) -> str:
    """Compute SHA-256 hex digest of string data."""
    return hashlib.sha256(data.encode("utf-8")).hexdigest()


def compute_fingerprint(obj: Any) -> str:
    """Compute deterministic canonical SHA-256 fingerprint of JSON-serializable object."""
    if isinstance(obj, str):
        return sha256_hash(obj)
    canonical_json = json.dumps(obj, sort_keys=True, separators=(",", ":"), default=str)
    return sha256_hash(canonical_json)


def hmac_sign(message: str) -> str:
    """Generate HMAC-SHA256 signature for a message."""
    return hmac.new(SECRET_KEY, message.encode("utf-8"), hashlib.sha256).hexdigest()


def verify_hmac(message: str, signature: str) -> bool:
    """Verify HMAC-SHA256 signature using constant-time comparison."""
    expected = hmac_sign(message)
    return hmac.compare_digest(expected, signature)


def compute_audit_hash(prev_hash: str, payload_str: str) -> str:
    """Compute audit hash chain link: SHA-256(prev_hash + ':' + payload)."""
    return sha256_hash(f"{prev_hash}:{payload_str}")
