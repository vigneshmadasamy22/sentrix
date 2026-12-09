# Testing Guide — LIVE SECURITY GUARD

All tests are organized to keep fast deterministic pull-request CI independent of local AI hardware while also supporting full live-model evaluation with Ollama (`gemma4:latest`).

## 1. Deterministic Backend Security & API Suite (CI Default)

Runs in ~6–7s with zero external network or Ollama requirements:

```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend"
..\.venv\Scripts\pytest.exe -v -m "not live_llm"
```

Covers:
- DLP / Verhoeff Aadhaar / Luhn card / SSRF / injection scanner (`test_dlp_and_injection.py`)
- Gateway evaluation, honeytokens, audit hash-chain tamper detection, single-use approvals (`test_gateway_core.py`)
- Action firewall SQLite mutations, ticket replay, agent isolation (`test_phase1_action_firewall.py`)
- Contract revocation/expiry, action budget, kill-switch freeze, path traversal (`test_stage3_security_verification.py`)
- APE, MDC, SIP, Action-Chain risk, PDF white-on-white injection, ASTE rollback (`test_security_upgrade_v3.py`, `test_v2_comprehensive.py`)
- Real NDJSON token streaming, CSP/CORS headers, MIME spoofing rejection, email prompt injection, production secret enforcement (`test_quality_security_and_streaming.py`)

## 2. Live AI Model Integration Tests (`Ollama gemma4:latest`)

Requires Ollama running on `http://127.0.0.1:11434` with `gemma4:latest` pulled:

```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend"
..\.venv\Scripts\pytest.exe -v
```

To run only the live LLM tests:
```powershell
..\.venv\Scripts\pytest.exe -v -m live_llm
```

## 3. Backend Static Analysis (Ruff)

```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend"
..\.venv\Scripts\ruff.exe check app tests --select E9,F,B --ignore B008
```

## 4. Frontend Lint, Typecheck & Build

```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\frontend"
npx oxlint src
npm run build
```

## 5. Playwright End-to-End & WCAG 2.1 AA Accessibility Suite

With backend running at `http://127.0.0.1:8000` (or `CI=true` to auto-start with `LLM_PROVIDER=offline_test`):

```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\frontend"
npm run test:e2e
```

Playwright verifies:
- Absence of model badge in header & functional navigation across all 7 views
- Keyboard skip-link focus & zero `@axe-core/playwright` WCAG 2.1 Level A/AA violations
- Live streamed NDJSON token rendering
- Real uploaded prompt injection triggering backend `PROMPT_INJECTION_SUSPECTED` SSE -> inline banner + Robot `ALERT` shield deployment
- Real blocked gateway action triggering `TOOL_ACTION_BLOCKED` SSE -> Robot `PROTECTING` state
- `390x844` mobile responsiveness and `Escape` dialog dismissal
