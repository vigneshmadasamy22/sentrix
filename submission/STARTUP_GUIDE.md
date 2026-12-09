# LIVE SECURITY GUARD — Verified Startup & Operator Guide
## Installation, Execution, and Troubleshooting Manual
### Problem Statement: PS-CYB-02 | Clash of Commit

**Operating System:** Windows 10 / Windows 11  
**Prerequisites:** Python 3.10+ (tested on Python 3.13.7) & Node.js 18+ (tested on v24.18.0)  
**External Dependencies:** None (100% Offline-Functional, Zero Paid APIs Required)  

---

## 1. Quick-Start (One-Click Launchers)

### Option 1: Double-Click Launcher (Fastest)
In Windows File Explorer, navigate to `C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard` and **double-click**:
```
launch_windows.bat
```
This launcher:
1. Verifies the Python virtual environment (creates `.venv` if missing).
2. Starts the FastAPI Security Gateway on `http://127.0.0.1:8000`.
3. Opens your default web browser directly to the Security Workstation Dashboard.

### Option 2: PowerShell Startup Script
Open PowerShell in the project directory:
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard"
powershell -ExecutionPolicy Bypass -File .\scripts\run_windows.ps1
```

### Option 3: Manual Terminal Startup
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard"
.\.venv\Scripts\Activate.ps1
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Then visit: **`http://localhost:8000`**

---

## 2. Key Network Endpoints

| Service / Interface | URL | Description |
| :--- | :--- | :--- |
| **Security Workstation UI** | `http://localhost:8000` | Midnight-navy glassmorphism dashboard with all 12 operational sections. |
| **Gateway Health API** | `http://localhost:8000/health` | Live JSON health check (`status: healthy`, `policy_engine: ACTIVE`). |
| **Interactive API Documentation** | `http://localhost:8000/docs` | Swagger UI with OpenAPI specification for all gateway routes. |
| **Alternative ReDoc API Docs** | `http://localhost:8000/redoc` | Full API documentation schema. |

---

## 3. Running Automated Tests & Benchmark Verification

### Running the Backend Pytest Suite (27 Tests)
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend"
..\.venv\Scripts\python.exe -m pytest -v
```
*Expected: 27 passed in ~2.8 seconds.*

### Running the 3-Minute Live Hackathon Demo (CLI Mode)
While the gateway server is running, open a second terminal:
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard"
.\.venv\Scripts\python.exe agent-demo\assistant_runner.py
```
*Expected: 7 scenes execute sequentially with colorized evidence output.*

### Running the Frontend Production Build
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\frontend"
npm run build
```
*Expected: `dist/` bundle created with 0 TypeScript errors.*

---

## 4. Resetting Demonstration State

To reset the database, audit receipts, and contracts to a pristine initial state:
```powershell
# 1. Stop any running server process
Stop-Process -Name python -Force -ErrorAction SilentlyContinue

# 2. Delete the SQLite database file
Remove-Item "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\backend\live_guard.db" -Force
```
When you launch the server again, `app/main.py` automatically initializes fresh tables, registers default tool manifests (`file_tool`, `email_tool`, `db_tool`, `webhook_tool`, `calendar_tool`), and seeds the baseline demonstration contract (`task_demo_q4_summary`).

---

## 5. Troubleshooting Common Issues

### Issue 1: Port 8000 Already in Use (`[Errno 10048]`)
If another background instance of uvicorn is running:
```powershell
# Identify and terminate process using port 8000
Get-NetTCPConnection -LocalPort 8000 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

### Issue 2: PowerShell Execution Policy Restrictions
If `.ps1` scripts are restricted on your Windows system:
```powershell
# Option A: Run with Bypass flag
powershell -ExecutionPolicy Bypass -File .\scripts\run_windows.ps1

# Option B: Use the batch launcher instead
.\launch_windows.bat
```

### Issue 3: Missing Node.js / NPM Packages
If you make modifications to the React frontend:
```powershell
cd "C:\Users\VIGNESH MADASAMY\Desktop\live-security-guard\frontend"
npm install
npm run build
```
*(The production static bundle in `frontend/dist` is already pre-compiled and tracked in Git, so `npm install` is only required if you modify JSX/TypeScript sources).*

---

## 6. Environment Variables Reference

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `sqlite:///./live_guard.db` | SQLAlchemy database connection string. |
| `GATEWAY_SECRET` | `live-guard-default-shared-secret-key-32b` | Secret key used to sign ephemeral execution tickets. |
| `GATEWAY_URL` | `http://localhost:8000/api` | Base API URL used by the demo assistant runner. |
| `ENVIRONMENT` | `development` | Deployment environment flag. |
| `LOG_LEVEL` | `INFO` | Gateway logging verbosity. |
