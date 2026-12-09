# LIVE SECURITY GUARD

> **"Protect the tool, not just the prompt."**  
> **Problem Statement:** `PS-CYB-02 — Live Security Guard for AI Assistants & Tools`

**LIVE SECURITY GUARD** is an AI-first runtime authorization firewall where a real tool-calling and multimodal language model (local Ollama `gemma4:latest`, Google Gemini API, or OpenAI-compatible endpoints) assists users with tasks, documents, and images while every proposed tool call is independently governed by a fail-closed Python Security Gateway.

> **Core Security Principle:** *AI can propose an action. Only independently authorized actions can execute.*

---

## 1. Problem & Motivation

Modern AI assistants read untrusted emails, PDFs, images, and external tool responses while holding access to business databases, filesystems, and messaging tools. Because language models cannot reliably separate untrusted external data from trusted instructions under indirect prompt injection, relying solely on system prompts leaves connected tools exposed.

**LIVE SECURITY GUARD** solves this at the tool-execution boundary rather than trusting model alignment alone:
1. The AI assistant holds **zero direct database or file credentials** of its own.
2. Every tool invocation must pass deterministic runtime policy checks before receiving a single-use, short-lived HMAC-SHA256 execution ticket (`LSG-TICKET-V2`).
3. Suspicious external content raises trusted backend security alerts and deploys the interactive Armored Robot Shield without granting or modifying permissions.

---

## 2. Actual Application Screenshots

> *Note: The images below are genuine live captures of the running web application (`http://127.0.0.1:8000`) generated during Playwright verification (`frontend/e2e/workspace.spec.ts`), distinct from any UI design concept mockups.*

### Widescreen Desktop Workspace (`1920x1080`)
![LIVE SECURITY GUARD Desktop Workspace](docs/screenshots/workspace-desktop.png)

### Active Prompt Injection Alert & Robot Shield Deployment (`1440x900`)
![LIVE SECURITY GUARD Robot Shield Alert](docs/screenshots/robot-shield-alert.png)

### Responsive Mobile Layout (`390x844`)
![LIVE SECURITY GUARD Mobile Responsive View](docs/screenshots/workspace-mobile.png)

---

## 3. Solution Overview & Architecture

```text
User ──► AI Assistant ──► Tool Proposal ──► Independent Gateway ──► Protected Executor ──► Audit / SIP
 │             │                                     │                       │
 │             └─ Treated as untrusted proposer      ├─ Task Contract        ├─ order_tool (SQLite)
 └─ Control plane isolated from agent tokens         ├─ APE & Action Chain   ├─ email_tool (SENT_SANDBOX)
                                                     ├─ Policy Engine & DLP  ├─ file_tool (realpath jail)
                                                     └─ HMAC Ticket Minting  └─ calendar_tool (SQLite)
```

- **Gateway Enforcement:** `SecurityGatewayService` (`backend/app/gateway/service.py`) evaluates Task Contracts, budgets, expirations, revocations, resource allowlists, destination allowlists, SSRF rules, honeytoken traps, and human approvals.
- **Adaptive APE (`backend/app/persistence/ape.py`):** Persists normalized task-scoped restrictions across retries and blocks equivalent-outcome bypass attempts (for example trying `update_order_status=REFUNDED` after `update_refund_amount` was denied).
- **Minimum Disclosure Compiler (`backend/app/data_minimization/mdc.py`):** Filters structured database fields by confidentiality classification (`ORDER_STATUS`, `CUSTOMER_CONTACT`, `FINANCIAL_DETAILS`, `INTERNAL_NOTES`) and redacts unstructured sensitive patterns before tool outputs return to the AI model.
- **Security Impact Proof (`backend/app/security_evidence/sip.py`):** Records target existence, `before_state`, `adapter_invoked`, `after_state`, `state_unchanged`, and SHA-256 verification verdicts independently of AI claims.
- **Action-Chain Analysis (`backend/app/security/action_chain.py`):** Detects multi-step cross-tool escalation (untrusted ingestion followed by high-risk writes or external egress).
- **Interactive Armored Robot Shield (`frontend/src/components/RobotAssistant.tsx`):** Driven strictly by verified backend SSE events (`PROMPT_INJECTION_SUSPECTED` → `ALERT` shield deployed; `TOOL_ACTION_BLOCKED` → `PROTECTING` impact shield), paired with non-repeating pause-paced Web Speech TTS playback (`useVoiceAssistant.ts`).

See [ARCHITECTURE.md](ARCHITECTURE.md) and [THREAT_MODEL.md](THREAT_MODEL.md) for full details.

---

## 4. Measured Efficiency & Performance Benchmarks

Measured locally on Windows 11 with **Ollama `gemma4:latest`** before and after implementing NDJSON token streaming, HTTP connection pooling, compact tool schemas, SQLite WAL + composite indexes, lazy frontend code splitting, and dependency pruning:

| Metric | Baseline (Before) | Upgraded (After) | Key Optimization |
| :--- | :--- | :--- | :--- |
| **Plain Chat TTFT (Warm / Cold)** | No stream: `3,006 ms` / `13,289 ms` | Stream TTFT: **`379.86 ms`** warm (`17,222 ms` cold load) | Real Ollama NDJSON streaming (`/api/workspace/chat/stream`) + `keep_alive=30m` |
| **Plain Chat Total Time (Warm)** | `3,006.13 ms` | **`807.22 ms`** (-73.1%) | Compact tool schemas (~40% fewer tokens) + pooled `httpx.Client` + `num_ctx=4096` |
| **Authorized Tool Chat (`get_order`)** | `15,964.55 ms` (no incremental feedback) | First trace **`6,833 ms`**, first token **`10,058 ms`**, total `20,802 ms` | Live `tool_trace` + token events streamed as executed |
| **Gateway Evaluation (`p50` / `p95`)** | `12.42 ms` / `167.56 ms` | **`8.24 ms`** / **`55.44 ms`** (-33.7% / -66.9%) | SQLite WAL mode, `busy_timeout=5000`, composite indexes |
| **Authorized Tool Execution (`p50` / `p95`)** | `41.94 ms` / `125.22 ms` | **`29.22 ms`** / **`70.10 ms`** (-30.3% / -44.0%) | WAL transactions in `business.db` & cached token checks |
| **Frontend Initial JS Bundle** | `341.35 kB` (`97.62 kB` gzip) | **`311.02 kB`** (`93.69 kB` gzip) + lazy tabs | Removed 75 unused deps (`reactflow`, `recharts`) + `React.lazy` routes |
| **Deterministic Pytest Suite Runtime** | `20.15s` (`332` warnings) | **`6.33s`** (`0` warnings) | Eliminated `utcnow()`/`dict()` deprecations + SQLite WAL |

> *Hardware Limitation Note:* Local LLM throughput (`~6–20s` for multi-round `gemma4:latest` tool calls and initial model cold-eval spikes) is constrained by local CPU/VRAM speed; streaming ensures users see incremental progress immediately rather than waiting for full turn completion.

---

## 5. Technology Stack & Repository Structure

- **Backend:** Python 3.13, FastAPI, Uvicorn, SQLAlchemy (SQLite WAL), Pydantic v2, PyMuPDF, python-docx, Pillow, httpx, OpenTelemetry API, official `mcp` SDK, Google GenAI SDK (`google-genai`).
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 3, Lucide Icons, Web Speech API.
- **Verification & CI:** Pytest, Ruff, Oxlint, Playwright, `@axe-core/playwright`, GitHub Actions (CI, CodeQL, Gitleaks, `npm audit`), Dependabot.

```text
live-security-guard/
├── .github/
│   ├── workflows/ci.yml & security.yml  # Deterministic CI, Playwright E2E, CodeQL, Gitleaks
│   └── dependabot.yml                   # Automated pip, npm, GitHub Actions updates
├── backend/
│   ├── app/
│   │   ├── agents/                      # Provider pooling/streaming & AgentRuntime
│   │   ├── api/routes.py                # REST, NDJSON stream, SSE events, control-plane guards
│   │   ├── data_minimization/mdc.py     # Intent-aware Minimum Disclosure Compiler
│   │   ├── document_processing/         # Safe TXT/PDF/DOCX/PNG/JPEG extraction & OCR
│   │   ├── gateway/service.py           # Central fail-closed SecurityGatewayService
│   │   ├── integrations/mcp_server.py   # MCP tool integration routed via gateway
│   │   ├── observability/tracing.py     # Secret-safe OpenTelemetry span collector
│   │   ├── persistence/ape.py           # Adaptive Persistence Engine
│   │   ├── security/                    # Policy engine, DLP, SSRF, honeytokens, HMAC tickets
│   │   ├── security_evidence/sip.py     # Security Impact Proof snapshots
│   │   └── worker/                      # ProtectedToolWorker + stdio worker process
│   └── tests/                           # Deterministic & live-LLM verification suites
├── frontend/
│   ├── src/components/                  # Header, Sidebar, SecurityColumn, RobotAssistant
│   ├── src/workspace/                   # AIWorkspace & lazy observability views
│   ├── src/hooks/useVoiceAssistant.ts   # Non-repeating chunked TTS & Web Speech STT
│   └── e2e/workspace.spec.ts            # Playwright E2E + Axe WCAG AA accessibility tests
├── docs/screenshots/                    # Real captured desktop, alert & mobile UI PNGs
├── ARCHITECTURE.md
├── THREAT_MODEL.md
├── TESTING.md
├── DEMO_GUIDE.md
└── SECURITY.md
```

---

## 6. Windows Setup, Ollama & Local Development

### Prerequisites
- Python `3.10+` (verified on `3.13.7`)
- Node.js `18+` (for frontend development / builds)
- **Ollama** with `gemma4:latest` (`ollama pull gemma4:latest`) OR a configured `GEMINI_API_KEY` / `OPENAI_API_KEY`

### 1. Environment Variables
Copy `.env.example` to `.env`:
- `LSG_ENV=development` (set `LSG_ENV=production` + unique `GUARD_HMAC_SECRET` / `GUARD_WORKER_SECRET` for production)
- `ALLOWED_ORIGINS=http://127.0.0.1:8000,http://localhost:8000,http://127.0.0.1:5173,http://localhost:5173`
- `LLM_PROVIDER=auto` (`auto | ollama | gemini | openai_compatible | offline_test`)
- `OLLAMA_MODEL=gemma4:latest`, `OLLAMA_KEEP_ALIVE=30m`, `OLLAMA_NUM_CTX=4096`

### 2. Backend Setup & Startup
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard"
python -m venv .venv
.\.venv\Scripts\pip.exe install -r backend\requirements.txt

cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open **http://127.0.0.1:8000** in your browser. Interactive OpenAPI docs are available at `http://127.0.0.1:8000/docs`.

### 3. Frontend Development & Production Build
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\frontend"
npm install
npm run dev      # Vite dev server (proxies or targets local backend)
npm run build    # TypeScript check + production dist/ served by FastAPI
```

---

## 7. Testing & Demonstration Commands

```powershell
# 1. Fast deterministic backend security & streaming tests (no Ollama needed)
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend"
..\.venv\Scripts\pytest.exe -v -m "not live_llm"

# 2. Full backend suite including live Ollama gemma4:latest vision/PDF tests
..\.venv\Scripts\pytest.exe -v

# 3. Backend Ruff lint + Frontend Oxlint + TypeScript build
..\.venv\Scripts\ruff.exe check app tests --select E9,F,B --ignore B008
cd ..\frontend
npx oxlint src
npm run build

# 4. Playwright E2E + @axe-core/playwright WCAG 2.1 AA checks
npm run test:e2e
```

Walkthrough scripts for judges are documented step by step in [DEMO_GUIDE.md](DEMO_GUIDE.md) and [TESTING.md](TESTING.md).

---

## 8. Known Limitations, Security Considerations & Roadmap

1. **No Live Gmail OAuth / SMTP Sockets:** `email_tool` writes strictly to the local SQLite `SENT_SANDBOX` mailbox; real OAuth token management and live email sending are intentionally out of scope.
2. **In-Process Dev Runtime:** Local dev runs FastAPI, `AgentRuntime`, and `ProtectedToolWorker` in a single Python process (`app/worker/worker_process.py` implements an isolated stdio boundary prototype). Multi-tenant production deployments must isolate the worker in a separate container/process.
3. **Local Operator Control Plane:** Local UI operator actions rely on `X-Agent-Token` denial (`require_control_plane_caller`) plus explicit `ALLOWED_ORIGINS`; multi-user deployments should add SSO / signed operator session authentication.
4. **Hardware Voice & Mic Testing:** Live microphone capture and audible TTS output require an interactive browser session and were not tested in headless CI.
5. **Future Roadmap:** External Gmail/Google Workspace OAuth with per-recipient human sign-off, containerized worker microVMs, and signed hardware operator approvals.
