# Security Policy — LIVE SECURITY GUARD

## Security Architecture & Design Principles

**LIVE SECURITY GUARD** enforces deterministic runtime security controls for AI assistants and tools.
The system is built on zero-trust and fail-closed primitives:

1. **Zero Direct Bypass**:
   The AI assistant possesses zero credentials or filesystem permissions of its own. It can only propose tool calls to the Security Gateway. The Gateway alone owns tool adapter invocations.
2. **Deterministic Evaluation**:
   Security decisions (`ALLOW`, `REQUIRE_APPROVAL`, `RESTRICT`, `BLOCK`, `QUARANTINE`) are computed using deterministic Python rules governed by strict precedence order. Advisory LLM inferences cannot override a `BLOCK`.
3. **Cryptographic Binding**:
   - Supervisor approvals are bound to exact parameters, target resources, and destinations using HMAC-SHA256 signatures.
   - Audit events form an unbroken SHA-256 hash chain with signed receipts.
4. **Data Loss Prevention & SSRF**:
   - Outbound egress broker validates recipient domains against Task Contract allowlists.
   - SSRF defenses block cloud metadata (`169.254.169.254`), loopback (`127.0.0.1`), and internal subnets.
   - Indian PII (Aadhaar with Verhoeff validation, PAN, IFSC, UPI) and API keys are redacted from logs and blocked from exfiltration.

## Safe Synthetic Demonstrations

All demonstration files, API keys (`sk-mockCanary...`), Aadhaar numbers, and recipient addresses used in testing are strictly fictional and synthetic. No real external emails or data transfers are executed.
