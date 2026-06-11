# PyFig — Academic Figure Editor

A real-time visual editor and canvas simulator for Python plotting libraries (matplotlib/seaborn), targeting academic researchers who need publication-quality figures.

## Features

- Live preview of matplotlib/seaborn figures rendered server-side
- Full control over typography, line weights, ticks, spines, and color palettes
- Journal-standard dimension presets (single/1.5/double column)
- Generates complete, copy-paste-ready Python code
- Anthropic-branded dark UI with warm accents

## Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend  | Python FastAPI, Uvicorn             |
| Plotting | Matplotlib, Seaborn, NumPy          |

---

## Running the App

### 1. Start the Backend

```bash
cd backend
# First time: install dependencies
pip install -r requirements.txt

# Start the server (auto-reloads on file changes)
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Or use the helper script:

```bash
bash backend/start.sh
```

The API will be available at `http://localhost:8000`.  
Interactive docs: `http://localhost:8000/docs`

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.  
The Vite dev server proxies `/api/*` requests to the backend automatically.

---

## API Endpoints

| Method | Path            | Description                        |
|--------|-----------------|------------------------------------|
| POST   | `/api/render`   | Render a figure, returns base64 PNG |
| GET    | `/api/styles`   | List available styles               |
| GET    | `/api/palettes` | List color palettes with hex swatches |
| GET    | `/health`       | Health check                        |

### Example render request

```bash
curl -X POST http://localhost:8000/api/render \
  -H "Content-Type: application/json" \
  -d '{"width_inches":3.5,"height_inches":3.5,"dpi":150,"sample_plot_type":"line"}'
```

---

## Project Structure

```
PyFig/
  backend/
    main.py           FastAPI app & rendering logic
    requirements.txt
    start.sh
  frontend/
    src/
      App.tsx           Three-panel layout
      index.css         Global styles + Anthropic theme
      components/
        Header.tsx
        CanvasPanel.tsx     Figure preview with dimension labels
        ControlsSidebar.tsx All plot configuration controls
        CodeOutput.tsx      Live Python code generator
        DimensionPresets.tsx Journal column presets
      hooks/
        usePlotConfig.ts  Config state management
        useRenderPlot.ts  Debounced API render hook
      types/
        plot.ts           TypeScript interfaces & constants
```
