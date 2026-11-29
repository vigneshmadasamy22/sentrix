# Contributing to LIVE SECURITY GUARD

Thank you for your interest in contributing to **LIVE SECURITY GUARD**, a defensive runtime security gateway for AI assistants.

## Development Setup

1. **Clone & Virtual Environment:**
   ```powershell
   git clone <repo-url>
   cd live-security-guard
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r backend\requirements.txt
   ```

2. **Frontend Build:**
   ```powershell
   cd frontend
   npm install
   npm run build
   ```

3. **Running Verification Tests:**
   ```powershell
   cd ..\backend
   pytest -v
   ```

## Security Contributions

- All security policies reside in `backend/app/security/policy_engine.py`.
- Tool adapter tickets must be validated using `verify_gateway_execution_ticket` in `backend/app/tools/guarded_tools.py`.
- Any new mock data or test fixtures must use safe, fictional domains (`.invalid`, `.test`, `.internal`) and synthetic decoy credentials.
