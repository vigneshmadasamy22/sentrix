# LIVE SECURITY GUARD — One-Click Windows Startup Script
# PS-CYB-02: Live Security Guard for AI Assistants & Tools

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  LIVE SECURITY GUARD — Workstation Startup" -ForegroundColor Green
Write-Host "  Intent-Aware Runtime Security for AI Assistants" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Cyan

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BaseDir = Split-Path -Parent $ScriptDir
$BackendDir = Join-Path $BaseDir "backend"
$FrontendDir = Join-Path $BaseDir "frontend"
$VenvPython = Join-Path $BaseDir ".venv\Scripts\python.exe"

if (-not (Test-Path $VenvPython)) {
    Write-Host "[!] Virtual environment not detected at $VenvPython" -ForegroundColor Yellow
    Write-Host "[*] Creating Python virtual environment..." -ForegroundColor Cyan
    python -m venv (Join-Path $BaseDir ".venv")
    & (Join-Path $BaseDir ".venv\Scripts\pip.exe") install -r (Join-Path $BackendDir "requirements.txt")
}

Write-Host "[+] Launching FastAPI Security Gateway on http://localhost:8000..." -ForegroundColor Green
Start-Process -FilePath $VenvPython -ArgumentList "-m uvicorn app.main:app --host 0.0.0.0 --port 8000" -WorkingDirectory $BackendDir

Start-Sleep -Seconds 2
Write-Host "[+] Opening browser to Security Workstation Dashboard..." -ForegroundColor Green
Start-Process "http://localhost:8000"

Write-Host "[✓] Live Security Guard is active and monitoring tool actions." -ForegroundColor Cyan
Write-Host "    Press Ctrl+C in the terminal to stop." -ForegroundColor Gray
