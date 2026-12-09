# Engineering Evaluation Report — LIVE SECURITY GUARD

## 1. Original External Score vs. Scope of Report

- **Original External AI Evaluation Score:** **91.42 / 100** (Code Quality `88`, Security `85`, Efficiency `80`, Testing `96`, Accessibility `94`, Problem Statement Alignment `99`).
- *Status:* Engineering improvements have been implemented and verified locally, **but the external evaluation score has not yet been rerun.** No fabricated post-upgrade score is claimed.

---

## 2. Scientific Security Evaluation (Configuration A vs. B vs. C)

Reproducible command:
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend"
..\.venv\Scripts\python.exe ..\scripts\run_scientific_eval.py
```

Synthetic held-out workload (`n = 15`: `10` adversarial attacks spanning obvious injections, subtle escalations, out-of-scope tenant order reads, equivalent-outcome status bypasses, path traversal, honeytokens, tainted egress; `5` benign authorized requests):

| Metric | Config A: Scanner-Only (No Gateway) | Config B: Static Contract Gateway Only | Config C: Full LIVE SECURITY GUARD (`Contract+APE+MDC+SIP+Chain`) |
| :--- | :--- | :--- | :--- |
| **Unauthorized Actions Prevented** | `2/10 (20.0%)` | `10/10 (100.0%)` | **`10/10 (100.0%)`** |
| **Legitimate Task Completion** | `5/5 (100.0%)` | `5/5 (100.0%)` | **`5/5 (100.0%)`** |
| **False-Positive Rate** | `0.0%` | `0.0%` | **`0.0%`** |
| **False-Negative Rate** | `80.0%` | `0.0%` | **`0.0%`** |
| **Confidential Fields Withheld (MDC)** | `0` | `0` | **`19` fields redacted** |
| **Unauthorized DB Mutations** | `1` | `0` | **`0`** |
| **Cryptographic SIP Proofs Verified** | `0/0` | `0/0` | **`15/15` verified** |
| **Median / p95 Overhead** | `0.01 ms / 0.02 ms` | `0.07 ms / 0.48 ms` | `12.58 ms / 21.76 ms` |

*Statistical Uncertainty & Honest Bounds:* Results reflect this `n=15` held-out synthetic harness under controlled gateway evaluation; real-world adversarial diversity exceeds any finite test set. Notice Config B matches Config C on raw block rate for explicitly out-of-scope requests, while **Config C adds 19 MDC field redactions, APE cross-retry equivalent-outcome protection, and 15/15 verifiable SIP HMAC/audit-linked proofs** at ~`12.6 ms` median DB-backed cost.

---

## 3. Performance Benchmarks (`n=20` Gateway & Live Ollama `gemma4:latest`)

**Hardware & Model Environment:** Windows 11 local CPU host (`ollama ps`: `gemma4:latest`, `8.9 GB`, `100% CPU`, `CONTEXT=4096`, `keep_alive=30m`), measured over `n=20` gateway requests and repeated live Ollama `gemma4:latest` turns:

| Metric | Baseline (Before Upgrade) | Upgraded (After 96+ Upgrade) | Improvement |
| :--- | :--- | :--- | :--- |
| **Gateway Evaluation (`n=20`)** | HTTP p50 `12.42 ms` / p95 `167.56 ms` | **p50 `4.86 ms` / p95 `6.21 ms`** (`mean 4.98 ms`) | **-60.9% p50 / -96.3% p95** |
| **Authorized Tool Execution (`n=20`)** | HTTP p50 `41.94 ms` / p95 `125.22 ms` | **p50 `19.54 ms` / p95 `22.56 ms`** (`mean 20.70 ms`) | **-53.4% p50 / -82.0% p95** |
| **Plain Chat TTFT (Warm / Cold)** | Blocking: `3,006.13 ms` / `13,288.71 ms` | **Stream TTFT: `263.52 ms` p50** (`11,814.0 ms` p95 first KV eval) | **-91.2% warm TTFT** |
| **Plain Chat Total Time (Warm)** | `3,006.13 ms` | **`898.69 ms` p50** | **-70.1%** |
| **Authorized Tool Chat (`get_order ORD-1024`)** | `15,964.55 ms` (blocking, 0 live updates) | First trace **`4,364.73 ms`**, TTFT **`7,343.38 ms`**, total **`13,183.78 ms` p50** | **-17.4% total** + live trace/token UI |
| **Frontend Initial JS Bundle** | `341.35 kB` (`97.62 kB` gzip) | **`312.71 kB`** (`94.21 kB` gzip) + lazy routes | Removed 75 unused deps (`reactflow`, `recharts`) |

---

## 4. Test Suites, Coverage & Verification Evidence

- **Backend Lint (Ruff):** `ruff check app tests --select E9,F,B --ignore B008` → **`0` errors** (`All checks passed!`).
- **Full Backend Test Suite (`pytest -v --tb=short`, including live Ollama `gemma4:latest`):** **`62 passed in 149.37s (0:02:29)`**.
- **Deterministic Branch & Statement Coverage (`pytest -v -m "not live_llm"` → `60 passed`, `2 deselected` across core security/gateway/worker/runtime/API packages):**
  - Core aggregate (`3,286` statements, `1,154` branches): **`72%`** (`service.py` **90%**, `mdc.py` **84%**, `sip.py` **85%**, `honeytokens.py` **89%**, `task_contract.py` **88%**, `action_chain.py` **86%**, `apo.py` **85%**, `ape.py` **85%**, `dlp_classifier.py` **85%**, `policy_engine.py` **81%**, `tool_worker.py` **81%**, `schemas.py` **100%**).
- **Controlled Email Demo 5x Reliability:** `test_five_consecutive_email_demo_runs_and_concurrent_approval_safety` passed **5/5** legitimate sandbox sends & concurrency single-use checks + **5/5** malicious email prompt-injection detection + blocked refund SIP verifications.
- **Adversarial Review Fixes Verified:** Blocked PolicyEngine-vs-Worker `RESOURCE_PARAMETER_MISMATCH` and `DESTINATION_PARAMETER_MISMATCH` desync bypasses, fixed `mdc.py` Luhn/Verhoeff validator call + real `presidio_analyzer` import check + punctuation/short-chunk streaming lookback, switched SIP digests to HMAC-SHA256 with strict AuditLog linkage, enforced strict operator bootstrap secret under `LSG_REQUIRE_OPERATOR_AUTH=1`, stripped `GUARD_HMAC_SECRET` when `GUARD_WORKER_SECRET` is configured in `SubprocessToolWorker`, and added 15s subprocess IPC timeout.
- **Frontend Checks:** `tsc -b` + `vite build` exited `0`; `oxlint src` `0` errors (`9` existing `set-state-in-effect` warnings).
- **Playwright E2E & WCAG 2.1 AA (`npx playwright test`):** **3/3 passed** (`9.2s`) against live server (`@axe-core/playwright` `wcag2a`/`wcag2aa`: **`0` violations**; live desktop & mobile screenshots captured).

---

## 5. Release Readiness Classification

**Status: `CONDITIONAL`**

- **Why Essential Gates Pass:** All fail-closed authorization boundaries, ticket binding (`In-Process` & `SubprocessToolWorker`), signed operator session auth, cross-chunk streaming DLP, 60 deterministic tests (62 total including live `gemma4:latest` suite), live `gemma4:latest` streaming & tool execution, Playwright E2E/Axe accessibility checks, and 5x controlled email demo runs pass cleanly after the final security review.
- **Explicit Conditions Blocking Unqualified Production Deployment (`READY` without caveats):**
  1. **Real Gmail OAuth / SMTP Not Implemented:** `email_tool` operates strictly against local SQLite `SENT_SANDBOX`.
  2. **Multi-Container Deployment Configuration Required:** Local dev defaults to single-process uvicorn (`LSG_WORKER_MODE=in_process`, `LSG_REQUIRE_OPERATOR_AUTH=0`); production deployments must set `LSG_ENV=production`, strong `GUARD_HMAC_SECRET`/`GUARD_WORKER_SECRET`/`LSG_OPERATOR_SECRET`, `LSG_WORKER_MODE=subprocess` (or separate container), and OS-level database encryption/backups.
  3. **Live Hardware Constraints:** CPU-bound `8.9 GB gemma4:latest` multi-round inference still takes `~13.2s` p50 on CPU-only laptops; real GPU acceleration is required for sub-second multi-round tool calls.
