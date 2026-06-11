import { useRef, useEffect, useState } from 'react'
import { Loader2, AlertCircle, ImageOff } from 'lucide-react'

interface CanvasPanelProps {
  imageData: string | null
  widthPx: number
  heightPx: number
  widthIn: number
  heightIn: number
  dpi: number
  renderMs: number | null
  loading: boolean
  error: string | null
}

export default function CanvasPanel({
  imageData,
  widthPx,
  heightPx,
  widthIn,
  heightIn,
  dpi,
  renderMs,
  loading,
  error,
}: CanvasPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const update = () => {
      if (!containerRef.current) return
      const { clientWidth, clientHeight } = containerRef.current
      const padding = 64
      const scaleX = (clientWidth - padding) / widthPx
      const scaleY = (clientHeight - padding) / heightPx
      setScale(Math.min(scaleX, scaleY, 1))
    }
    update()
    const ro = new ResizeObserver(update)
    if (containerRef.current) ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [widthPx, heightPx])

  const displayW = Math.round(widthPx * scale)
  const displayH = Math.round(heightPx * scale)

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar strip */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-brand-border bg-brand-sidebar flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-xs text-brand-muted font-mono">
            {widthIn}&Prime; × {heightIn}&Prime;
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
            <span className="text-xs text-brand-muted font-mono">
              {renderMs} ms
            </span>
          )}
          {loading && (
            <span className="flex items-center gap-1 text-xs text-brand-warm">
              <Loader2 size={11} className="animate-spin" />
              Rendering…
            </span>
          )}
        </div>
      </div>

      {/* Canvas viewport */}
      <div
        ref={containerRef}
        className="flex-1 flex items-center justify-center overflow-hidden"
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
          /* Page + figure */
          <div
            className="relative flex items-center justify-center"
            style={{
              width: displayW + 32,
              height: displayH + 32,
              background: '#ffffff',
              borderRadius: 2,
              boxShadow: '0 8px 40px rgba(0,0,0,0.7), 0 2px 8px rgba(0,0,0,0.5)',
            }}
          >
            {/* Paper grid lines (subtle) */}
            <div
              className="absolute inset-0 opacity-5"
              style={{
                backgroundImage: 'repeating-linear-gradient(0deg, #999 0, #999 1px, transparent 1px, transparent 8px), repeating-linear-gradient(90deg, #999 0, #999 1px, transparent 1px, transparent 8px)',
              }}
            />

            {/* Rendered figure */}
            {imageData && (
              <img
                src={`data:image/png;base64,${imageData}`}
                alt="Rendered figure"
                style={{ width: displayW, height: displayH, display: 'block', position: 'relative' }}
                draggable={false}
              />
            )}

            {/* Loading overlay */}
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/60 rounded-sm">
                <Loader2 size={24} className="animate-spin text-brand-coral" />
              </div>
            )}

            {/* Dimension rulers */}
            <div className="absolute -bottom-6 left-0 right-0 flex justify-center">
              <span className="text-xs font-mono text-brand-muted opacity-60">
                {widthIn}&Prime;
              </span>
            </div>
            <div
              className="absolute -right-7 flex items-center justify-center"
              style={{ top: 0, bottom: 0, writingMode: 'vertical-rl' }}
            >
              <span className="text-xs font-mono text-brand-muted opacity-60">
                {heightIn}&Prime;
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
