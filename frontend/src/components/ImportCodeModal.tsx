import { useState, useRef, useCallback } from 'react'
import { X, Upload, FileCode, Wand2 } from 'lucide-react'
import axios from 'axios'
import { PlotConfig } from '../types/plot'

interface ParseCodeResponse {
  detected_params: string[]
  fig_width?: number
  fig_height?: number
  font_size?: number
  title_size?: number
  label_size?: number
  tick_size?: number
  legend_size?: number
  line_width?: number
  dpi?: number
  grid?: boolean
  spine_width?: number
  tick_length?: number
  tick_width?: number
  font_family?: string
  color_palette?: string
  use_seaborn?: boolean
  style?: string
}

interface ImportCodeModalProps {
  isOpen: boolean
  onClose: () => void
  onApplyConfig: (partial: Partial<PlotConfig>) => void
}

export default function ImportCodeModal({ isOpen, onClose, onApplyConfig }: ImportCodeModalProps) {
  const [code, setCode] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [parsing, setParsing] = useState(false)
  const [result, setResult] = useState<ParseCodeResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      setCode(text)
      setResult(null)
      setError(null)
    }
    reader.readAsText(file)
  }, [])

  const handleParse = useCallback(async () => {
    if (!code.trim()) {
      setError('Please paste or load Python code first.')
      return
    }
    setParsing(true)
    setResult(null)
    setError(null)
    try {
      const resp = await axios.post<ParseCodeResponse>('/api/parse-code', { code })
      setResult(resp.data)
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.detail ?? err.message)
      } else {
        setError('Parse failed')
      }
    } finally {
      setParsing(false)
    }
  }, [code])

  const handleApply = useCallback(() => {
    if (!result) return
    const partial: Partial<PlotConfig> = {}
    if (result.fig_width != null) partial.fig_width = result.fig_width
    if (result.fig_height != null) partial.fig_height = result.fig_height
    if (result.font_size != null) partial.font_size = result.font_size
    if (result.title_size != null) partial.title_size = result.title_size
    if (result.label_size != null) partial.label_size = result.label_size
    if (result.tick_size != null) partial.tick_size = result.tick_size
    if (result.legend_size != null) partial.legend_size = result.legend_size
    if (result.line_width != null) partial.line_width = result.line_width
    if (result.dpi != null) partial.dpi = result.dpi
    if (result.grid != null) partial.grid = result.grid
    if (result.spine_width != null) partial.spine_width = result.spine_width
    if (result.tick_length != null) partial.tick_length = result.tick_length
    if (result.tick_width != null) partial.tick_width = result.tick_width
    if (result.font_family != null) partial.font_family = result.font_family
    if (result.color_palette != null) partial.color_palette = result.color_palette
    if (result.use_seaborn != null) partial.use_seaborn = result.use_seaborn
    if (result.style != null) partial.style = result.style
    onApplyConfig(partial)
    onClose()
  }, [result, onApplyConfig, onClose])

  const formatParamName = (p: string): string => {
    const names: Record<string, string> = {
      figsize: 'figsize',
      fig_width: 'fig_width',
      fig_height: 'fig_height',
      font_size: 'font.size',
      font_family: 'font.family',
      title_size: 'axes.titlesize',
      label_size: 'axes.labelsize',
      tick_size: 'xtick.labelsize',
      legend_size: 'legend.fontsize',
      line_width: 'lines.linewidth',
      dpi: 'figure.dpi',
      grid: 'axes.grid',
      spine_width: 'axes.linewidth',
      tick_length: 'xtick.major.size',
      tick_width: 'xtick.major.width',
      seaborn_style: 'sns.set_style',
      color_palette: 'sns.color_palette',
    }
    return names[p] ?? p
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.75)' }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="relative bg-brand-card border border-brand-border rounded-xl shadow-elevated w-full max-w-2xl mx-4 flex flex-col"
        style={{ maxHeight: '90vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <FileCode size={16} className="text-brand-coral" />
            <span className="text-sm font-semibold text-brand-text">Import Python Code</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md hover:bg-white/10 text-brand-muted hover:text-brand-text transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* File browse */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="btn-ghost flex-shrink-0"
            >
              <Upload size={12} />
              Browse .py file
            </button>
            {fileName && (
              <span className="text-xs text-brand-warm font-mono truncate">{fileName}</span>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".py"
              className="hidden"
              onChange={handleFileSelect}
            />
          </div>

          {/* Textarea */}
          <div>
            <label className="control-label block mb-1.5">
              Paste Python code or load a .py file above
            </label>
            <textarea
              value={code}
              onChange={e => { setCode(e.target.value); setResult(null); setError(null) }}
              placeholder={`import matplotlib.pyplot as plt\nimport numpy as np\n\nplt.rcParams.update({\n    'font.size': 11,\n    'font.family': 'sans-serif',\n    'figure.dpi': 300,\n})\n\nfig, ax = plt.subplots(figsize=(6.5, 4))`}
              className="input-field font-mono text-[11px] leading-relaxed resize-none"
              style={{ height: '220px', whiteSpace: 'pre', overflowX: 'auto' }}
            />
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-900/20 border border-red-800/40 rounded-md px-3 py-2">
              <p className="text-xs text-red-400 font-mono">{error}</p>
            </div>
          )}

          {/* Results */}
          {result && (
            <div className="bg-brand-surface border border-brand-border rounded-md p-3 space-y-2">
              {result.detected_params.length === 0 ? (
                <p className="text-xs text-brand-muted">
                  No recognizable parameters detected. Try including rcParams, figsize, or sns.set_style().
                </p>
              ) : (
                <>
                  <p className="text-xs text-brand-muted mb-2">
                    Detected {result.detected_params.length} parameter{result.detected_params.length !== 1 ? 's' : ''}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {result.detected_params.map(p => (
                      <span
                        key={p}
                        className="text-[10px] font-mono bg-brand-coral/20 text-brand-warm border border-brand-coral/30 px-2 py-0.5 rounded-full"
                      >
                        {formatParamName(p)}
                      </span>
                    ))}
                  </div>
                  {/* Value summary */}
                  <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] font-mono">
                    {result.fig_width != null && (
                      <span className="text-brand-muted">fig_width = <span className="text-brand-text">{result.fig_width}</span></span>
                    )}
                    {result.fig_height != null && (
                      <span className="text-brand-muted">fig_height = <span className="text-brand-text">{result.fig_height}</span></span>
                    )}
                    {result.font_size != null && (
                      <span className="text-brand-muted">font.size = <span className="text-brand-text">{result.font_size}</span></span>
                    )}
                    {result.dpi != null && (
                      <span className="text-brand-muted">dpi = <span className="text-brand-text">{result.dpi}</span></span>
                    )}
                    {result.font_family != null && (
                      <span className="text-brand-muted">font.family = <span className="text-brand-text">"{result.font_family}"</span></span>
                    )}
                    {result.style != null && (
                      <span className="text-brand-muted">style = <span className="text-brand-text">"{result.style}"</span></span>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-brand-border flex-shrink-0">
          <button onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={handleParse}
              disabled={parsing || !code.trim()}
              className="btn-ghost disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {parsing ? 'Parsing...' : 'Parse & Preview'}
            </button>
            <button
              onClick={handleApply}
              disabled={!result || result.detected_params.length === 0}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Wand2 size={12} />
              Apply Config
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
