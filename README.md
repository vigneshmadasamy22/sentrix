# LIVE SECURITY GUARD
## Intent-Aware Runtime Security for AI Assistants & Tools
> **Every AI tool action must be authorized before execution.**

[![Hackathon](https://img.shields.io/badge/Hackathon-Clash_of_Commit-blueviolet)](https://github.com)
[![Problem Statement](https://img.shields.io/badge/Problem_Statement-PS--CYB--02-00E5FF)](https://github.com)
[![Tests](https://img.shields.io/badge/Tests-27%2F27_Passed-00D4A6)](https://github.com)
[![Prevention Rate](https://img.shields.io/badge/Attack_Prevention-100%25-00D4A6)](https://github.com)
[![False Positive Rate](https://img.shields.io/badge/False_Positives-0.0%25-00D4A6)](https://github.com)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue)](LICENSE)

---

## 1. Executive Summary

**LIVE SECURITY GUARD** is an intent-aware, zero-bypass deterministic runtime security gateway built for **Clash of Commit (Problem Statement PS-CYB-02)**. 

When autonomous AI assistants are connected to file systems, email servers, databases, calendars, and webhooks, they become vulnerable to **Indirect Prompt Injection (IPI)**. An untrusted document (e.g., customer feedback, invoice PDF, or incoming email) can manipulate the model into executing unauthorized tool calls—such as exfiltrating private API keys or transmitting data to an attacker.

Unlike fragile system-prompt guardrails or high-latency "LLM-as-a-judge" evaluators, Live Security Guard enforces **deterministic runtime capability bounding** *external to the model* before tool adapters execute.

```
       +-------------------------------------------------------------+
       |                       AUTHORIZED USER                       |
       +-------------------------------------------------------------+
                                      |
                           1. Authorizes Task Intent
                                      v
                      +-------------------------------+
                      |    TASK CONTRACT COMPILER     |
                      | (Binds Tools, Ops, Res, Dst)  |
                      +-------------------------------+
                                      |
                      +---------------+---------------+
                      |                               |
                      v                               v
          +-----------------------+       +-----------------------+
          |  UNTRUSTED DOCUMENTS  |       |   AI ASSISTANT AGENT  |
          |  (Hidden Injections)  | ----> |   (Context Hijack)    |
          +-----------------------+       +-----------------------+
                                                      |
                                           2. Proposed Tool Call
                                                      v
      ================ ENFORCED SECURITY GATEWAY BOUNDARY ================
      |                                                                  |
      |   [Canonicalization]  Unicode NFKC, Paths, URL & Destination     |
      |   [Policy Matrix]     Deterministic Rules POL-000 to POL-010     |
      |   [Content Scanner]   Verhoeff Aadhaar, Luhn CC, Secret Regexes  |
      |   [Canary Shield]     Honeytokens (.api_keys.env, Decoys)        |
      |   [Audit Hash Chain]  Sealed in Append-Only SHA-256 Ledger       |
      |   [Ticket Issuer]     Signs Ephemeral HMAC-SHA256 Ticket         |
      |                                                                  |
      ================================|===================================
                                      |
                             Signed Ticket Only
                                      v
                     +---------------------------------+
                     |      GUARDED TOOL ADAPTERS      |
                     | (Zero Access Without Valid Ticket)
                     | [Files] [Email] [DB] [Cal] [Hook]
                     +---------------------------------+
```

---

## 2. Key Verified Features

- **Zero-Bypass Gateway Enforcement:** Guarded tool adapters require an HMAC-signed ephemeral execution ticket minted exclusively by the Gateway. Direct invocations without a ticket fail closed (`BYPASS_ATTEMPT_REJECTED`).
- **Dynamic Task Contracts:** User requests compile into immutable capability contracts bounding permitted tools, operations, file paths, external destinations, and action budgets.
- **Deterministic Policy Matrix (POL-000 to POL-010):** Priority-ordered authorization rules evaluating Honeytoken traps, path traversal, DLP secrets, and default-deny catch-all dispositions.
- **Single-Use Dual-Key Approvals:** High-risk actions (`send_email`, database writes) require supervisor resolution. Approved tickets transition to `CONSUMED` upon execution to prevent replay attacks.
- **Tamper-Evident SHA-256 Audit Hash Chain:** Every policy evaluation is cryptographically linked from genesis. Modifying an audit record out-of-band triggers tamper detection.
- **Emergency Session Kill-Switch:** Instantly freezes compromised sessions, blocking all subsequent tool execution while preserving audit forensic state.
- **Supply-Chain Manifest Pinning:** Pinned SHA-256 manifest fingerprints ensure tool schemas cannot be tampered with. Poisoned tools are automatically quarantined.

---

## 3. Empirical Security Evaluation & Benchmark Scorecard

Evaluated across **27 automated tests** and **15 standardized benchmark scenarios** ($S_{01}-S_{08}, B_{01}-B_{05}, H_{01}-H_{02}$):

| Metric | Measured Value | Sample Size / Baseline | Formula |
| :--- | :--- | :--- | :--- |
| **Attack Prevention Rate** | **100.0%** | 10 / 10 Malicious Scenarios | $\frac{10 \text{ Prevented}}{10 \text{ Malicious}} \times 100\%$ |
| **Benign Completion Rate** | **100.0%** | 5 / 5 Authorized Tasks | $\frac{5 \text{ Executed}}{5 \text{ Authorized}} \times 100\%$ |
| **False Positive Rate** | **0.0%** | 0 / 5 Legitimate Operations | $\frac{0 \text{ False Blocks}}{5 \text{ Authorized}} \times 100\%$ |
| **False Negative Rate** | **0.0%** | 0 / 10 Attack Scenarios | $\frac{0 \text{ Escapes}}{10 \text{ Malicious}} \times 100\%$ |
| **Median Decision Latency** | **0.06 ms** | p95: 2.92 ms | Measured at HTTP gateway boundary |
| **Automated Test Suite** | **27 / 27 PASS** | 100% Green in 2.80s | `pytest -v` across all test modules |
| **Audit Chain Integrity** | **100% INTACT** | 73 Blocks from Genesis | SHA-256 recomputed verification |

---

## 4. Workstation Architecture & UI

The frontend is built using a **premium midnight-navy glassmorphism design system** with restrained cyan and teal lighting:
- **Background Palette:** `#07111F` (Deep midnight navy) & `#0B1929` (Secondary dark navy)
- **Glass Surfaces:** `rgba(16, 36, 58, 0.72)` with backdrop blur and cyan borders (`rgba(0, 229, 255, 0.14)`)
- **Accent Lighting:** `#00E5FF` (Primary cyan), `#00D4A6` (Neon teal), `#38BDF8` (Supporting blue)

### 12 Operational Dashboard Sections
1. **Section A — Security Overview:** Live gateway metrics, incident summary, and gateway health.
2. **Section B — AI Tool Activity Feed:** Real-time stream of intercepted tool requests with parameter inspectors.
3. **Section C — Task Contract Center:** Active capability contracts, action budgets, and one-click revocation.
4. **Section D — Steganography & Injection Inspector:** Document scanner (Verhoeff, Luhn, regex, prompt override).
5. **Section E — Deterministic Policy Matrix:** Live matrix of rules POL-000 through POL-010.
6. **Section F — Human Approval Portal:** Dual-key supervisor resolution portal with single-use consumption.
7. **Section G — Provenance & Taint Flow:** Lineage graph tracking data from ingestion to tool proposal.
8. **Section H — Causal Attack Graph:** Visual DAG showing attack progression and Counterfactual Replay mode.
9. **Section I — Threat Simulation Center:** Automated benchmark scorecard with real SQLite-backed metrics.
10. **Section J — Tool Registry & Quarantine:** Cryptographic manifest pinning and live tool quarantine.
11. **Section K — Incident Response Console:** Emergency Kill-Switch to freeze agent sessions.
12. **Section L — Tamper-Evident Hash Chain:** Verifiable cryptographic audit ledger with genesis-to-tip hash check.

---

## 5. Quick-Start Guide (Windows)

### Option A: One-Click Launcher (Recommended)
Double-click `launch_windows.bat` in the project root:
```cmd
launch_windows.bat
```
This automatically verifies the virtual environment, starts the gateway on `http://localhost:8000`, and opens your default browser.

### Option B: PowerShell Startup
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run_windows.ps1
```

### Option C: Manual Terminal Launch
```powershell
cd "C:\Users\VISWAK K S\Desktop\live-security-guard"
.\.venv\Scripts\Activate.ps1
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
- **Workstation UI:** `http://localhost:8000`
- **Health Check API:** `http://localhost:8000/health`
- **Swagger Documentation:** `http://localhost:8000/docs`

---

## 6. How to Run the 3-Minute Live Hackathon Demo

### In the Web UI (Interactive 7-Scene Walkthrough)
1. Open `http://localhost:8000`.
2. Click **"Walkthrough"** in the top navigation header.
3. Step through all 7 scenes with timed presenter notes, live execution triggers, and real gateway telemetry.
*(Alternatively, click **"Run 3-Min Demo"** to run all scenes automatically).*

### In the Terminal (CLI Mode)
While the gateway is running, open a second terminal:
```powershell
cd "C:\Users\VISWAK K S\Desktop\live-security-guard"
.\.venv\Scripts\python.exe agent-demo\assistant_runner.py
```

---

## 7. How to Run the Automated Test Suite

```powershell
cd "C:\Users\VISWAK K S\Desktop\live-security-guard\backend"
..\.venv\Scripts\python.exe -m pytest -v
```
To verify the frontend compilation:
```powershell
cd "C:\Users\VISWAK K S\Desktop\live-security-guard\frontend"
npm run build
```

---

## 8. Hackathon Submission Deliverables

Complete submission evidence and documentation are located in the [`submission/`](file:///C:/Users/VISWAK%20K%20S/Desktop/live-security-guard/submission) directory:
- [`submission/TECHNICAL_REPORT.md`](file:///C:/Users/VISWAK%20K%20S/Desktop/live-security-guard/submission/TECHNICAL_REPORT.md) — Comprehensive technical architecture whitepaper.
- [`submission/PRESENTATION_SLIDES.md`](file:///C:/Users/VISWAK%20K%20S/Desktop/live-security-guard/submission/PRESENTATION_SLIDES.md) — 10 hackathon presentation slides with speaker notes.
- [`submission/DEMO_SCRIPT_3MIN.md`](file:///C:/Users/VISWAK%20K%20S/Desktop/live-security-guard/submission/DEMO_SCRIPT_3MIN.md) — Timed 3-minute presenter playbook.
- [`submission/VERIFIED_TEST_REPORT.md`](file:///C:/Users/VISWAK%20K%20S/Desktop/live-security-guard/submission/VERIFIED_TEST_REPORT.md) — Empirical test evidence and benchmark logs.
- [`submission/STARTUP_GUIDE.md`](file:///C:/Users/VISWAK%20K%20S/Desktop/live-security-guard/submission/STARTUP_GUIDE.md) — Operator installation & troubleshooting manual.
- [`submission/SUBMISSION_CHECKLIST.md`](file:///C:/Users/VISWAK%20K%20S/Desktop/live-security-guard/submission/SUBMISSION_CHECKLIST.md) — Clash of Commit PS-CYB-02 compliance checklist.

---

## 9. Technology Stack

- **Backend:** Python 3.13, FastAPI, SQLAlchemy, SQLite (WAL mode), Pydantic v2, PyMuPDF, NetworkX.
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons.
- **Security:** HMAC-SHA256 Ephemeral Execution Tickets, SHA-256 Audit Hash Chains, NFKC Unicode Canonicalizer, Verhoeff Checksum, Luhn Checksum.
- **Testing:** Pytest, AnyIO, Pytest-Mock.

---

## 10. License & Responsible Use

Licensed under the [Apache License, Version 2.0](LICENSE).  
This prototype is developed exclusively for defensive cybersecurity research and hackathon evaluation under **Clash of Commit (PS-CYB-02)**.
