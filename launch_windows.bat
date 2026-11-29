@echo off
title LIVE SECURITY GUARD — Workstation Launcher
color 0B
echo ========================================================================
echo   LIVE SECURITY GUARD — Workstation Launcher
echo   Intent-Aware Runtime Security for AI Assistants ^& Tools
echo   Clash of Commit Hackathon ^| Problem Statement PS-CYB-02
echo ========================================================================
echo.

set "ROOT_DIR=%~dp0"
cd /d "%ROOT_DIR%"

set "PYTHON_EXE=%ROOT_DIR%.venv\Scripts\python.exe"

if not exist "%PYTHON_EXE%" (
    echo [*] Python virtual environment not detected. Creating .venv...
    python -m venv "%ROOT_DIR%.venv"
    "%ROOT_DIR%.venv\Scripts\pip.exe" install -r "%ROOT_DIR%backend\requirements.txt"
)

echo [+] Launching FastAPI Security Gateway on http://localhost:8000...
start "Live Security Guard Gateway" "%PYTHON_EXE%" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
timeout /t 3 /nobreak >nul

echo [+] Opening browser to Security Workstation Dashboard...
start http://localhost:8000

echo.
echo ========================================================================
echo [v] LIVE SECURITY GUARD IS ACTIVE
echo     - Dashboard:    http://localhost:8000
echo     - Health API:   http://localhost:8000/health
echo     - Swagger Docs: http://localhost:8000/docs
echo.
echo To run the 3-minute Hackathon Live Demo, open a second terminal and run:
echo     "%PYTHON_EXE%" agent-demo\assistant_runner.py
echo ========================================================================
pause
