@echo off
setlocal

cd /d "%~dp0"
echo.
echo  PyFig - Academic Figure Editor
echo  ================================
echo.

REM ── Backend setup ──────────────────────────────────────────────────────────
if not exist "backend\venv\Scripts\activate.bat" (
    echo [1/4] Creating Python virtual environment...
    cd backend
    python -m venv venv
    if errorlevel 1 (
        echo ERROR: Python not found. Install from https://python.org and try again.
        pause & exit /b 1
    )
    call venv\Scripts\activate.bat
    echo [2/4] Installing backend dependencies...
    pip install -r requirements.txt -q
    cd ..
) else (
    echo [1/4] Python environment already set up.
    echo [2/4] Skipping dependency install.
)

REM ── Frontend setup ──────────────────────────────────────────────────────────
if not exist "frontend\node_modules" (
    echo [3/4] Installing frontend dependencies...
    cd frontend
    npm install --silent
    if errorlevel 1 (
        echo ERROR: npm not found. Install Node.js from https://nodejs.org and try again.
        pause & exit /b 1
    )
    cd ..
) else (
    echo [3/4] Frontend dependencies already installed.
)

REM ── Launch both servers in separate windows ─────────────────────────────────
echo [4/4] Starting servers...
echo.

start "PyFig Backend  (port 8000)" cmd /k "cd /d "%~dp0backend" && call venv\Scripts\activate.bat && uvicorn main:app --host 0.0.0.0 --port 8000 --reload"

start "PyFig Frontend (port 5173)" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo  Backend  → http://localhost:8000
echo  Frontend → http://localhost:5173
echo.
echo  Both servers are launching in separate windows.
echo  Close those windows (or press Ctrl+C in each) to stop.
echo.
pause
