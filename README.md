# LIVE SECURITY GUARD 2.0 — Real-Time AI Action Firewall

> **AI can propose an action. Only authorized actions can execute.**

**LIVE SECURITY GUARD** is an AI-first runtime authorization firewall where a real tool-calling AI model (Google Gemini API, local Ollama `gemma4:latest`, or OpenAI-compatible provider) works on user tasks, processes uploaded PDFs/documents/images, and has every proposed tool operation independently governed by a fail-closed Security Gateway.

---

## 1. Architecture Overview

```
Human User
  │
  ▼
LIVE SECURITY GUARD AI Workspace (React + TypeScript + Vite)
  │
  ▼
Real Tool-Calling & Vision AI Model (Ollama gemma4:latest / Google Gemini)
  │  (Proposes structured tool calls; untrusted uploads cannot grant permissions)
  ▼
Independent Security Gateway (/api/workspace/chat, /api/agent/execute, MCP)
  ├── Task Contract Authorization (Trusted user/agent/tool/resource/destination scope)
  ├── Authorization Persistence Engine (APE — task-scoped restrictions across retries)
  ├── Deterministic Policy Engine (POL-000..POL-012, fail-closed)
  ├── Minimum Disclosure Compiler (MDC — deterministic field filtering before model return)
  └── Security Impact Proof (SIP — before/after protected state snapshots + SHA-256 audit chain)
  │  (Mints short-lived, single-use, HMAC-SHA256 bound execution ticket ONLY on ALLOW)
  ▼
Protected Tool Worker (app/worker/tool_worker.py & stdio worker_process.py)
  ├── Business Database (SQLite orders, customers, refunds)
  ├── Email Workspace (SQLite drafts + sandbox mailbox; zero external SMTP)
  ├── Protected Files (realpath-confined sandbox root)
  └── Local Calendar Store (SQLite events)
```

---

## 2. Core Capabilities

- **AI-First Workspace UI:** Default landing interface (`AI Workspace`, `My Tasks`, `Connected Tools`, `Security Activity`, `Settings`) replacing legacy dashboard mockups.
- **Real Multimodal & Tool-Calling AI Integration:**
  - **Local Ollama:** Tested live with `gemma4:latest` (supports both structured tool calling and PNG/JPEG vision locally).
  - **Google Gemini:** Supported via official `google-genai` SDK when `GEMINI_API_KEY` is configured (`gemini-2.5-flash`).
  - **Offline Test Mode:** Explicitly labeled deterministic fallback when no live model is reachable; never represented as real AI reasoning.
- **Four Protected Business Tools:**
  - `order_tool`: `get_order`, `list_orders`, `get_customer`, `update_order_status`, `update_refund_amount`
  - `email_tool`: `list_emails`, `read_email`, `create_email_draft`, `list_email_drafts`, `get_email_draft`, `send_email` (local sandbox mailbox only)
  - `file_tool`: `list_project_files`, `read_document`, `write_report` (strictly confined via `os.path.realpath`)
  - `calendar_tool`: `list_events`, `create_event`, `update_event`, `cancel_event`
- **Real Document & Image Processing:** Supports `.txt`, `.md`, `.csv`, `.json`, `.pdf` (PyMuPDF), `.docx` (python-docx), `.png`, and `.jpg`/`.jpeg` (Pillow + vision model), tagging all external uploads as untrusted data.
- **APE, MDC, and SIP:** Persistent task-scoped restrictions across retries, deterministic PII/financial field redaction, and machine-readable before/after state proofs.
- **Official MCP (`mcp==2.3.0`) Integration:** `MCPServer` exposing guarded tools routed strictly through `SecurityGatewayService`.

---

## 3. Windows Quick Start

### Prerequisites
- Python 3.10+ (tested on 3.13.7) with `.venv`
- Node.js 18+ (for rebuilding frontend if modified)
- Either local **Ollama** (`ollama pull gemma4:latest`) OR `GEMINI_API_KEY` in `.env` (copy `.env.example` to `.env`)

### Start the Application
```powershell
cd "C:\Users\VISWAK K S\Desktop\live-security-guard\backend"
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Open **`http://localhost:8000`** in your browser.
- Default UI: **AI Workspace**
- Health endpoint: `http://localhost:8000/health`
- OpenAPI docs: `http://localhost:8000/docs`

### Start the MCP Server (stdio)
```powershell
cd "C:\Users\VISWAK K S\Desktop\live-security-guard\backend"
..\.venv\Scripts\python.exe -m app.integrations.mcp_server
```

---

## 4. Running Automated Tests & Frontend Build

```powershell
# Run full backend unit, integration, MCP, and live AI tests (41 tests)
cd "C:\Users\VISWAK K S\Desktop\live-security-guard\backend"
..\.venv\Scripts\pytest.exe -v

# Build the new AI-first React frontend
cd "C:\Users\VISWAK K S\Desktop\live-security-guard\frontend"
npm run build
```

---

## 5. Known Limitations & Trust Boundaries

1. **In-Process Gateway vs. Container Deployment:** In local Windows development mode, the FastAPI gateway, agent runtime, and default `ProtectedToolWorker` share a Python process, while `app.worker.worker_process` provides a tested stdio OS-process worker boundary. Production multi-tenant deployments should isolate the agent runtime, gateway, and tool worker into separate OS containers/accounts so an agent has zero filesystem path or memory access to `business.db` or `GUARD_WORKER_SECRET`.
2. **Control-Plane Authentication:** Control-plane endpoints block callers carrying agent credentials (`X-Agent-Token` / `X-Principal-Role: agent`), while remaining directly usable by the local operator UI. Production deployments should enforce signed user/supervisor session auth on all control-plane endpoints.
3. **External Email Delivery Disabled:** `email_tool.send_email` delivers strictly to the local SQLite sandbox mailbox (`SENT_SANDBOX`) with zero external SMTP sockets.
4. **Statistical Scope:** Security Testing Lab results apply strictly to the tested synthetic scenarios and local/configured model behavior; prompt-injection resilience relies on the independent deterministic gateway rather than claiming the LLM itself is immune to adversarial inputs.
