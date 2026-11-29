# LIVE SECURITY GUARD

**Intent-Aware Runtime Security for AI Agents & Tools**
*Every AI tool action must be authorized before execution.*

Built for **Clash of Commit Hackathon (Problem Statement: PS-CYB-02)**

---

## 1. System Overview

Live Security Guard is a deterministic runtime security gateway placed between AI assistants and sensitive tool systems (filesystems, email delivery, corporate databases, calendars, and external webhooks). 

In contrast to advisory LLM guardrails that can be bypassed through jailbreaks or indirect prompt injections, Live Security Guard enforces non-bypassable, deterministic access policies, cryptographic provenance tracking, and tamper-evident audit logging.

`
       +------------------------------------------------+
       |               Authorized User                  |
       +------------------------------------------------+
                               |
                   Compiles Task Contract
                               v
+--------------+      +------------------+      +---------------------+
|  Untrusted   | ---> |   AI Assistant   | ---> | Live Security Guard |
|  Documents   |      |  (Alpha Agent)   |      |  Security Gateway   |
+--------------+      +------------------+      +---------------------+
                                                           |
                    +--------------------------------------+
                    | Deterministic Security Enforcement
                    v
         [Policy Engine: POL-001 to POL-012]
         [DLP & Secret Scanner: Luhn/Verhoeff/Regex]
         [Steganography & Unicode Injection Detection]
         [Honeytoken Traps & SSRF Egress Broker]
                    |
           +--------+--------+
           |                 |
     [ALLOW / RESTRICT]   [BLOCK / REQUIRE_APPROVAL]
           |                 |
           v                 v
     Guarded Tool       Tool Call Prevented
       Adapter          (Zero Access / Alert)
           |
     Signed Audit Receipt
     (HMAC-SHA256 & Chain)
`

---

## 2. Core Security Pillars

1. **Task Contract Authorization**: Validates incoming actions against the user-signed task scope, action budget, permitted operations, and allowed destinations.
2. **Honeytoken Traps**: Detects unauthorized access attempts to canary files (pi_keys.env), decoy emails, and honeytoken database records.
3. **Data Loss Prevention (DLP)**: Inspects tool payloads for API tokens, AWS keys, Aadhaar numbers (Verhoeff checksum), credit cards (Luhn algorithm), and Indian financial identifiers (PAN, IFSC, UPI handles).
4. **Steganography & Injection Defense**: Detects zero-width Unicode characters, white-on-white text in PDFs, hidden CSS elements, micro-fonts, and adversarial override patterns in both English and Indic languages (Tamil, Hindi).
5. **SSRF & Egress Brokering**: Enforces strict destination allowlisting and prevents Server-Side Request Forgery against loopback addresses and cloud metadata endpoints (169.254.169.254).
6. **Lethal Trifecta Mitigation**: Automatically downgrades actions involving untrusted inputs and sensitive data to draft-only mode when targeting external communication channels.
7. **Tamper-Evident Hash Chain**: Logs all decisions into a cryptographically linked SHA-256 chain accompanied by HMAC-SHA256 decision receipts.

---

## 3. Quick Start

### Prerequisites
- Python 3.12+ (or 3.13)
- Node.js 18+ (for frontend development)

### Launching the Application on Windows
Run the automated PowerShell startup script:
`powershell
.\scripts\run_windows.ps1
`
The application will be accessible at:
- **Web Workstation**: [http://localhost:8000](http://localhost:8000)
- **API Swagger Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)

### Running Automated Test Scenarios
`powershell
cd backend
..\.venv\Scripts\python.exe -m pytest -v
`

### Running the Live 3-Minute Demonstration Script
`powershell
..\.venv\Scripts\python.exe agent-demo\assistant_runner.py
`

---

## 4. Workstation Interface Sections

- **Section A**: Security Overview & Metrics
- **Section B**: Live Tool Activity & Interception Feed
- **Section C**: Task Contract Management Center
- **Section D**: Steganography & Prompt Injection Inspector
- **Section E**: Deterministic Policy Matrix & Conflict Resolver
- **Section F**: Action-Bound Human Supervisor Approval Portal
- **Section G**: Provenance Lineage & Taint Propagation View
- **Section H**: Counterfactual Security Attack Graph
- **Section I**: Threat Simulation Suite & Verification Scorecard
- **Section J**: Tool Registry & Manifest Hash Pinning
- **Section K**: Incident Response & Emergency Kill-Switch
- **Section L**: Cryptographic Receipts & Hash Chain Auditor

---

## 5. Security & Verification Metrics

- **Attack Prevention Rate**: 100% (against test threat suite)
- **Zero-Bypass Architecture**: All protected tools execute exclusively through the gateway adapter.
- **Fail-Closed Default**: Unknown, malformed, or ambiguous actions are rejected.
