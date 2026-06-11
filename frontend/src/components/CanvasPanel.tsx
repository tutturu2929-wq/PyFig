import { useRef, useEffect, useState, useCallback } from 'react'
import { Loader2, AlertCircle, ImageOff, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react'
import { PlotConfig } from '../types/plot'

interface CanvasPanelProps {
  imageData: string | null
  widthPx: number
  heightPx: number
  config: PlotConfig
  renderMs: number | null
  loading: boolean
  error: string | null
  onUpdateConfig: (partial: Partial<PlotConfig>) => void
}

export default function CanvasPanel({
  imageData,
  widthPx,
  heightPx,
  config,
  renderMs,
  loading,
  error,
  onUpdateConfig,
}: CanvasPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [fitScale, setFitScale] = useState(1)
  const [zoomMult, setZoomMult] = useState(1)
  const scale = fitScale * zoomMult

  const zoomIn  = useCallback(() => setZoomMult(z => Math.min(+(z * 1.25).toFixed(4), 4)), [])
  const zoomOut = useCallback(() => setZoomMult(z => Math.max(+(z * 0.8).toFixed(4), 0.1)), [])
  const zoomFit = useCallback(() => setZoomMult(1), [])

  // Drag state
  const draggingRef = useRef(false)
  const dragStartRef = useRef({ mx: 0, my: 0, fx: 0, fy: 0 })

  // Compute canvas (page) dimensions in pixels at current scale
  const pagePx = {
    w: config.canvas_width,
    h: config.canvas_height,
  }

  useEffect(() => {
    const computeFit = () => {
      if (!containerRef.current) return
      const { clientWidth, clientHeight } = containerRef.current
      const padding = 80
      const scaleX = (clientWidth - padding) / (pagePx.w * 96)
      const scaleY = (clientHeight - padding) / (pagePx.h * 96)
      setFitScale(Math.min(scaleX, scaleY, 1.2))
    }
    computeFit()
    const ro = new ResizeObserver(computeFit)
    if (containerRef.current) ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [pagePx.w, pagePx.h])

  // Base PPI for display (using 96 as screen reference)
  const PPI = 96 * scale

  // Page dimensions on screen (pixels)
  const pageScreenW = config.canvas_width * PPI
  const pageScreenH = config.canvas_height * PPI

  // Printable area
  const printW = config.canvas_width - config.margin_left - config.margin_right
  const printH = config.canvas_height - config.margin_top - config.margin_bottom
  const printScreenW = printW * PPI
  const printScreenH = printH * PPI
  const printScreenX = config.margin_left * PPI
  const printScreenY = config.margin_top * PPI

  // Figure on screen
  const figScreenW = config.fig_width * PPI
  const figScreenH = config.fig_height * PPI

  // Figure position (clamped to printable area)
  const maxFigX = Math.max(0, printW - config.fig_width)
  const maxFigY = Math.max(0, printH - config.fig_height)
  const clampedFigX = Math.min(Math.max(config.fig_x, 0), maxFigX)
  const clampedFigY = Math.min(Math.max(config.fig_y, 0), maxFigY)
  const figScreenLeft = clampedFigX * PPI
  const figScreenTop = clampedFigY * PPI

  // Drag handlers
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    draggingRef.current = true
    dragStartRef.current = {
      mx: e.clientX,
      my: e.clientY,
      fx: clampedFigX,
      fy: clampedFigY,
    }
    const onMove = (ev: MouseEvent) => {
      if (!draggingRef.current) return
      const dx = (ev.clientX - dragStartRef.current.mx) / PPI
      const dy = (ev.clientY - dragStartRef.current.my) / PPI
      const newX = Math.min(Math.max(dragStartRef.current.fx + dx, 0), maxFigX)
      const newY = Math.min(Math.max(dragStartRef.current.fy + dy, 0), maxFigY)
      onUpdateConfig({ fig_x: Math.round(newX * 100) / 100, fig_y: Math.round(newY * 100) / 100 })
    }
    const onUp = () => {
      draggingRef.current = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [clampedFigX, clampedFigY, PPI, maxFigX, maxFigY, onUpdateConfig])

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0]
    draggingRef.current = true
    dragStartRef.current = {
      mx: touch.clientX,
      my: touch.clientY,
      fx: clampedFigX,
      fy: clampedFigY,
    }
    const onMove = (ev: TouchEvent) => {
      if (!draggingRef.current) return
      const t = ev.touches[0]
      const dx = (t.clientX - dragStartRef.current.mx) / PPI
      const dy = (t.clientY - dragStartRef.current.my) / PPI
      const newX = Math.min(Math.max(dragStartRef.current.fx + dx, 0), maxFigX)
      const newY = Math.min(Math.max(dragStartRef.current.fy + dy, 0), maxFigY)
      onUpdateConfig({ fig_x: Math.round(newX * 100) / 100, fig_y: Math.round(newY * 100) / 100 })
    }
    const onEnd = () => {
      draggingRef.current = false
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
    }
    window.addEventListener('touchmove', onMove)
    window.addEventListener('touchend', onEnd)
  }, [clampedFigX, clampedFigY, PPI, maxFigX, maxFigY, onUpdateConfig])

  const dpi = config.dpi
  const figW = config.fig_width
  const figH = config.fig_height

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar strip */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-brand-border bg-brand-sidebar flex-shrink-0">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-brand-muted font-mono">
            Page: {config.canvas_width}&Prime; × {config.canvas_height}&Prime;
          </span>
          <span className="text-brand-border text-xs">·</span>
          <span className="text-xs text-brand-muted font-mono">
            Fig: {figW}&Prime; × {figH}&Prime;
          </span>
          <span className="text-brand-border text-xs">·</span>
          <span className="text-xs text-brand-muted font-mono">{dpi} DPI</span>
          <span className="text-brand-border text-xs">·</span>
          <span className="text-xs text-brand-muted font-mono">
            {widthPx} × {heightPx} px
          </span>
          {scale < 1 && (
            <>
              <span className="text-brand-border text-xs">·</span>
              <span className="text-xs text-brand-muted font-mono">
                {Math.round(scale * 100)}%
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {renderMs !== null && !loading && (
            <span className="text-xs text-brand-muted font-mono">{renderMs} ms</span>
          )}
          {loading && (
            <span className="flex items-center gap-1 text-xs text-brand-warm">
              <Loader2 size={11} className="animate-spin" />
              Rendering…
            </span>
          )}
          {/* Zoom controls */}
          <div className="flex items-center gap-1 ml-2 border-l border-brand-border pl-2">
            <button
              onClick={zoomOut}
              className="p-1 rounded hover:bg-white/10 text-brand-muted hover:text-brand-text transition-colors"
              title="Zoom out"
            >
              <ZoomOut size={13} />
            </button>
            <button
              onClick={zoomFit}
              className="px-1.5 py-0.5 rounded text-[10px] font-mono hover:bg-white/10 text-brand-muted hover:text-brand-text transition-colors min-w-[42px] text-center"
              title="Fit to window"
            >
              {Math.round(scale * 100)}%
            </button>
            <button
              onClick={zoomIn}
              className="p-1 rounded hover:bg-white/10 text-brand-muted hover:text-brand-text transition-colors"
              title="Zoom in"
            >
              <ZoomIn size={13} />
            </button>
            <button
              onClick={zoomFit}
              className="p-1 rounded hover:bg-white/10 text-brand-muted hover:text-brand-text transition-colors"
              title="Fit to window"
            >
              <Maximize2 size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Canvas viewport — overflow-auto so zoomed pages are scrollable */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-auto"
        style={{ background: 'radial-gradient(ellipse at center, #1e1e1e 0%, #0e0e0e 100%)' }}
      >
        {error ? (
          <div className="flex flex-col items-center gap-3 max-w-sm text-center p-6">
            <AlertCircle size={32} className="text-red-400" />
            <p className="text-sm text-brand-muted">Backend render error</p>
            <p className="text-xs text-red-400 font-mono bg-red-900/20 px-3 py-2 rounded-md border border-red-800/40 w-full text-left">
              {error}
            </p>
            <p className="text-xs text-brand-muted mt-1">
              Make sure the backend is running on port 8000.
            </p>
          </div>
        ) : !imageData && !loading ? (
          <div className="flex flex-col items-center gap-3 text-brand-muted">
            <ImageOff size={32} />
            <p className="text-sm">No render available</p>
          </div>
        ) : (
          /* Page with figure */
          <div
            className="relative flex-shrink-0"
            style={{
              width: pageScreenW,
              height: pageScreenH,
              background: '#ffffff',
              borderRadius: 2,
              boxShadow: '0 8px 40px rgba(0,0,0,0.7), 0 2px 8px rgba(0,0,0,0.5)',
            }}
          >
            {/* Subtle paper grid */}
            <div
              className="absolute inset-0 opacity-5 pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, #999 0, #999 1px, transparent 1px, transparent 8px), repeating-linear-gradient(90deg, #999 0, #999 1px, transparent 1px, transparent 8px)',
              }}
            />

            {/* Margin guides */}
            <div
              className="absolute pointer-events-none"
              style={{
                left: printScreenX,
                top: printScreenY,
                width: printScreenW,
                height: printScreenH,
                border: '1px dashed rgba(201, 100, 66, 0.35)',
                borderRadius: 1,
              }}
            />

            {/* Printable area with figure */}
            <div
              className="absolute overflow-hidden"
              style={{
                left: printScreenX,
                top: printScreenY,
                width: printScreenW,
                height: printScreenH,
              }}
            >
              {/* Figure */}
              <div
                className="absolute select-none"
                style={{
                  left: figScreenLeft,
                  top: figScreenTop,
                  width: figScreenW,
                  height: figScreenH,
                  cursor: 'grab',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.15)',
                  outline: '1px solid rgba(201, 100, 66, 0.3)',
                }}
                onMouseDown={onMouseDown}
                onTouchStart={onTouchStart}
              >
                {imageData && (
                  <img
                    src={`data:image/png;base64,${imageData}`}
                    alt="Rendered figure"
                    style={{ width: figScreenW, height: figScreenH, display: 'block' }}
                    draggable={false}
                  />
                )}

                {/* Loading overlay on figure */}
                {loading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                    <Loader2 size={20} className="animate-spin text-brand-coral" />
                  </div>
                )}

                {/* Figure dimension label */}
                <div
                  className="absolute pointer-events-none"
                  style={{ bottom: -18, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}
                >
                  <span className="text-[9px] font-mono text-brand-coral opacity-70 bg-white/80 px-1 rounded">
                    {figW}&Prime; × {figH}&Prime;
                  </span>
                </div>
              </div>
            </div>

            {/* Page dimension labels */}
            <div
              className="absolute pointer-events-none"
              style={{ bottom: -20, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}
            >
              <span className="text-[10px] font-mono text-brand-muted opacity-60">
                {config.canvas_width}&Prime;
              </span>
            </div>
            <div
              className="absolute pointer-events-none"
              style={{ right: -24, top: 0, bottom: 0, display: 'flex', alignItems: 'center', writingMode: 'vertical-rl' as const }}
            >
              <span className="text-[10px] font-mono text-brand-muted opacity-60">
                {config.canvas_height}&Prime;
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
