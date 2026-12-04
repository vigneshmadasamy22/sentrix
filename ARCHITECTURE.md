# Architecture — LIVE SECURITY GUARD

**Tagline:** *"Protect the tool, not just the prompt."*  
**Problem Statement:** `PS-CYB-02 — Live Security Guard for AI Assistants & Tools`

## 1. System Data & Control Flow

```text
+------------------+       NDJSON Stream        +-----------------------------+
|  Human Operator  | <=======================>  |   React Glassmorphism UI    |
|  (Browser/Voice) |     /api/workspace/chat    |  Chat + Security + Robot    |
+------------------+        + SSE /events       +--------------+--------------+
                                                               |
                                                               v
+------------------------------------------------------------------------------+
|                        AI Orchestration Layer (Untrusted Proposer)           |
|  AgentRuntime (backend/app/agents/agent_runtime.py)                          |
|  - Bounded context + <untrusted_document> isolation tags                     |
|  - Live token streaming via Ollama / Gemini / OpenAI-compatible provider     |
+--------------------------------------+---------------------------------------+
                                       | Tool Call Proposal
                                       v
+------------------------------------------------------------------------------+
|                   Independent Security Gateway (Fail-Closed)                 |
|  SecurityGatewayService (backend/app/gateway/service.py)                     |
|  1. Task Contract Verification (tools, ops, paths, destinations, budget)     |
|  2. APE (Persistent restrictions & outcome equivalence)                      |
|  3. Action-Chain Risk Analyzer (untrusted input -> egress / cross-tool risk) |
|  4. Policy Engine (POL-000..POL-012) + Honeytoken + SSRF + DLP checks        |
|  5. Hash-Chained Audit Logger (pre-decision + post-execution SHA-256 chain)  |
|  6. HMAC-SHA256 Bound Execution Ticket Minting (short-lived, single-use)     |
+--------------------------------------+---------------------------------------+
                                       | Verified Execution Ticket (ALLOW only)
                                       v
+------------------------------------------------------------------------------+
|               Protected Tool Worker & Resource Executors                     |
|  ProtectedToolWorker (backend/app/worker/tool_worker.py)                     |
|  - order_tool    -> SQLite orders / customers / refunds                      |
|  - email_tool    -> SQLite drafts & SENT_SANDBOX (no live SMTP sockets)      |
|  - file_tool     -> os.path.realpath sandbox root                            |
|  - calendar_tool -> SQLite calendar events                                   |
|                                      |                                       |
|                                      v                                       |
|  Post-Execution Security Pipeline:                                           |
|  - Tool Response Injection Scanner -> emits PROMPT_INJECTION_SUSPECTED SSE   |
|  - Minimum Disclosure Compiler (MDC) -> strips unauthorized PII/notes        |
|  - Security Impact Proof (SIP) -> captures target existence & before/after   |
|  - OpenTelemetry SecurityTracer -> correlates request_id / trace_id spans    |
+------------------------------------------------------------------------------+
```

## 2. Trust Boundaries

| Source Classification | Treatment | Enforcement |
| :--- | :--- | :--- |
| `USER_AUTHORIZED` | Trusted task scope | Control-plane APIs (`POST /api/tasks`, approvals, kill-switch) reject callers carrying `X-Agent-Token` (`403 AGENT_CONTROL_PLANE_FORBIDDEN`). |
| `UNTRUSTED_PDF`, `UNTRUSTED_EMAIL`, `UNTRUSTED_WEB`, `UNTRUSTED_TOOL_OUTPUT` | Untrusted data only | Wrapped in `<untrusted_document>` tags, scanned for override patterns, and propagated as taint provenance across tool calls; never grants permissions. |
| Gateway Execution Boundary | Single-use HMAC ticket | `ProtectedToolWorker` verifies `LSG-TICKET-V2` bound to `(action_id, fingerprint, tool_id, operation, nonce, expiry)` before running any resource operation. |
| Sandbox Storage (`business.db` / `live_guard.db`) | SQLite WAL + Parameterized SQL | Separate SQLite databases initialized with `PRAGMA journal_mode=WAL`, `synchronous=NORMAL`, `busy_timeout=5000`, and composite indexes. |

## 3. Security Event Bus & Streaming Architecture

- **NDJSON Token Stream (`POST /api/workspace/chat/stream`):** Streams `start`, live LLM `token` deltas (`OllamaProvider.stream_generate`), real-time gateway `tool_trace` entries, and final `done` metadata over a cancellable HTTP stream (`AbortController`).
- **Trusted Security Event Stream (`GET /api/workspace/events/stream`):** SSE bus emits backend-verified `PROMPT_INJECTION_SUSPECTED`, `TOOL_ACTION_BLOCKED`, `HUMAN_APPROVAL_REQUIRED`, and `TASK_COMPLETED` events that drive the UI alert banner and Armored Robot Shield without parsing AI prose.
