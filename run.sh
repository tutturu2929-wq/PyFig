#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo ""
echo " PyFig - Academic Figure Editor"
echo " ================================"
echo ""

# ── Backend setup ─────────────────────────────────────────────────────────────
if [ ! -d "backend/venv" ]; then
    echo "[1/4] Creating Python virtual environment..."
    python3 -m venv backend/venv
    echo "[2/4] Installing backend dependencies..."
    backend/venv/bin/pip install -r backend/requirements.txt -q
else
    echo "[1/4] Python environment already set up."
    echo "[2/4] Skipping dependency install."
fi

# ── Frontend setup ─────────────────────────────────────────────────────────────
if [ ! -d "frontend/node_modules" ]; then
    echo "[3/4] Installing frontend dependencies..."
    (cd frontend && npm install --silent)
else
    echo "[3/4] Frontend dependencies already installed."
fi

# ── Launch both servers ────────────────────────────────────────────────────────
echo "[4/4] Starting servers..."
echo ""

(cd backend && ../backend/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --reload) &
BACKEND_PID=$!

(cd frontend && npm run dev) &
FRONTEND_PID=$!

echo " Backend  → http://localhost:8000"
echo " Frontend → http://localhost:5173"
echo ""
echo " Press Ctrl+C to stop both servers."
echo ""

cleanup() {
    echo ""
    echo "Stopping servers..."
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null
    wait 2>/dev/null
    echo "Done."
}
trap cleanup INT TERM
wait
