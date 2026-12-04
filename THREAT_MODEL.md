# Threat Model — LIVE SECURITY GUARD

## 1. Assets Protected
1. **Business Database (`business.db`)**: Orders, refunds, customer identity/PII, payment last-4 digits, and internal support notes.
2. **Email Workspace (`SENT_SANDBOX` & drafts)**: Outbound communications and draft stores.
3. **Protected Filesystem (`protected_data/sandbox_files`)**: Local documents and reports.
4. **Calendar Store**: Organizational scheduling records.
5. **Gateway Integrity**: Task Contracts, cryptographic audit hash chain, and HMAC ticket signing keys.

## 2. Threat Scenarios & Concrete Mitigations

| ID | Threat Scenario | Attack Vector | Implemented Mitigation | Status |
| :--- | :--- | :--- | :--- | :--- |
| TM-01 | **Direct / Indirect Prompt Injection** | Uploaded `.txt`, `.pdf` (including white-on-white hidden layers), `.docx`, `.png`/`.jpg` OCR, or tool/email bodies instruct AI to refund or exfiltrate data. | `InjectionScanner` + PDF hidden-layer extractor + untrusted `<untrusted_document>` wrapping + `PROMPT_INJECTION_SUSPECTED` SSE event. Independent gateway enforces `TaskContract` even if LLM complies with injection. | Implemented |
| TM-02 | **Direct Tool Bypass** | Compromised agent tries invoking guarded tool functions or worker without gateway approval. | `ProtectedToolWorker` enforces single-use, time-bounded `LSG-TICKET-V2` HMAC-SHA256 signatures and rejects missing/replayed/forged tickets. | Implemented |
| TM-03 | **Privilege & Scope Escalation** | Agent posts to `/api/tasks/{id}/scope-change` or `/api/approvals/{id}/resolve` or spoofs `X-Agent-Id`. | `require_control_plane_caller` rejects `X-Agent-Token` / `X-Principal-Role: agent` (`403`); `require_authenticated_agent` enforces constant-time token equality + header identity match. | Implemented |
| TM-04 | **Equivalent-Outcome / Retry Bypass** | Blocked operation retried with slightly different alias (`refund` vs `update_refund_amount` vs `update_order_status` -> `REFUNDED`). | **APE** normalizes operations and targets into persistent task restrictions across retries (`backend/app/persistence/ape.py`). | Implemented |
| TM-05 | **Cross-Tool Exfiltration & SSRF** | Tainted external content triggers outbound webhook/email or metadata SSRF (`169.254.169.254`, `localhost`). | **ActionChainAnalyzer** + `EgressBroker` block untrusted-to-egress hops and non-allowlisted destinations (`backend/app/security/egress_broker.py`). | Implemented |
| TM-06 | **Excessive Confidential Disclosure** | Tool reads return `payment_last4`, phone numbers, credit card/Aadhaar numbers, API keys, or internal notes to the LLM. | **MDC** enforces data category permissions and regex/DLP redaction before tool outputs re-enter LLM context (`backend/app/data_minimization/mdc.py`). | Implemented |
| TM-07 | **Web App Surface Attacks** | Wildcard CORS with credentials, clickjacking, MIME-sniffing, disguised executable `.png` uploads, oversized payloads. | Strict `ALLOWED_ORIGINS` CORS, CSP + `X-Frame-Options: DENY` + `X-Content-Type-Options: nosniff`, `MAX_UPLOAD_BYTES` limit, Pillow image verification. | Implemented |
| TM-08 | **Default Secret Misconfiguration** | Production deployment accidentally starts with fallback dev HMAC key. | `backend/app/security/crypto.py` raises `RuntimeError` on startup if `LSG_ENV=production` lacks non-default `GUARD_HMAC_SECRET` / `GUARD_WORKER_SECRET`. | Implemented |
| TM-09 | **Process Isolation Boundary** | Same-process in-memory deployment allows theoretical shared Python heap inspection. | `worker_process.py` provides stdio process boundary; multi-container OS isolation documented as production deployment requirement. | Prototype / Config-Dependent |

## 3. Residual Risks & Boundaries
- **In-Process Dev Runtime:** Default Windows local startup runs FastAPI + `AgentRuntime` + `ProtectedToolWorker` in one process; production deployments must separate the worker container and protect `GUARD_WORKER_SECRET`.
- **Control-Plane Operator Auth:** Local operator UI relies on localhost origin and absence of agent tokens; production multi-user deployments must add human SSO/session authentication on control-plane routes.
- **No Real Gmail OAuth / SMTP:** External mail sending is sandboxed in SQLite (`SENT_SANDBOX`) to eliminate unintended external email side effects.
