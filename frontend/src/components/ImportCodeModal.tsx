import { useState, useRef, useCallback } from 'react'
import { X, Upload, FileCode, Wand2, Play, Loader2, FolderOpen } from 'lucide-react'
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

interface ExecuteCodeResponse {
  success: boolean
  image?: string
  dpi?: number
  size_inches?: number[]
  stdout?: string
  stderr?: string
  error?: string
  install_log?: Array<{ module: string; package?: string; status: string; error?: string }>
}

interface ImportCodeModalProps {
  isOpen: boolean
  onClose: () => void
  onApplyConfig: (partial: Partial<PlotConfig>) => void
}

// ── New-tab HTML generator ────────────────────────────────────────────────────

function buildResultPage(
  resp: ExecuteCodeResponse,
  fileName: string | null,
  workingDir: string,
  code: string,
): string {
  const imageUrl = resp.image ? `data:image/png;base64,${resp.image}` : null
  const sizeLabel = resp.size_inches?.length === 2
    ? `${resp.size_inches[0].toFixed(2)}&Prime; &times; ${resp.size_inches[1].toFixed(2)}&Prime;`
    : ''
  const dpiLabel = resp.dpi ? `${Math.round(resp.dpi)} DPI` : ''

  const installRows = (resp.install_log ?? [])
    .filter(e => e.status !== 'already_installed')
    .map(e => {
      const color = e.status === 'installed' ? '#4ade80' : '#f87171'
      return `<tr>
        <td style="padding:4px 12px 4px 0;font-family:monospace;color:#e0e0e0">${e.module}</td>
        <td style="padding:4px 12px 4px 0;font-family:monospace;color:#94a3b8">${e.package ?? e.module}</td>
        <td style="padding:4px 0;color:${color}">${e.status}${e.error ? ` — ${e.error}` : ''}</td>
      </tr>`
    }).join('')

  const installSection = installRows ? `
    <details open style="margin-top:24px">
      <summary style="cursor:pointer;font-size:13px;font-weight:600;color:#94a3b8;margin-bottom:10px;list-style:none">
        ▸ Package Installation Log
      </summary>
      <table style="border-collapse:collapse;font-size:12px;width:100%">${installRows}</table>
    </details>` : ''

  const stdoutSection = resp.stdout ? `
    <details style="margin-top:16px">
      <summary style="cursor:pointer;font-size:13px;font-weight:600;color:#94a3b8;margin-bottom:10px;list-style:none">
        ▸ stdout
      </summary>
      <pre style="background:#111;border:1px solid #2a2a2a;border-radius:6px;padding:12px;font-size:11px;color:#a0a0a0;overflow:auto;white-space:pre-wrap">${escapeHtml(resp.stdout)}</pre>
    </details>` : ''

  const stderrSection = resp.stderr ? `
    <details style="margin-top:16px">
      <summary style="cursor:pointer;font-size:13px;font-weight:600;color:#f87171;margin-bottom:10px;list-style:none">
        ▸ stderr / warnings
      </summary>
      <pre style="background:#1a0a0a;border:1px solid #4a1a1a;border-radius:6px;padding:12px;font-size:11px;color:#f87171;overflow:auto;white-space:pre-wrap">${escapeHtml(resp.stderr)}</pre>
    </details>` : ''

  const errorSection = !resp.success && resp.error ? `
    <div style="background:#1a0505;border:1px solid #7f1d1d;border-radius:8px;padding:16px;margin-bottom:24px">
      <p style="margin:0 0 6px;font-size:12px;font-weight:600;color:#f87171">Execution Error</p>
      <pre style="margin:0;font-size:11px;color:#fca5a5;white-space:pre-wrap">${escapeHtml(resp.error)}</pre>
    </div>` : ''

  const figureSection = imageUrl ? `
    <div style="text-align:center;margin-bottom:24px">
      <div style="display:inline-block;background:#fff;border-radius:6px;padding:12px;
                  box-shadow:0 8px 40px rgba(0,0,0,0.6)">
        <img src="${imageUrl}" alt="Rendered figure"
             style="display:block;max-width:100%;height:auto" />
      </div>
      <p style="margin:10px 0 0;font-size:11px;color:#64748b;font-family:monospace">
        ${[sizeLabel, dpiLabel].filter(Boolean).join(' &nbsp;·&nbsp; ')}
      </p>
    </div>` : ''

  const codeSection = `
    <details style="margin-top:16px">
      <summary style="cursor:pointer;font-size:13px;font-weight:600;color:#94a3b8;margin-bottom:10px;list-style:none">
        ▸ Executed Code
      </summary>
      <pre style="background:#111;border:1px solid #2a2a2a;border-radius:6px;padding:12px;
                  font-size:11px;color:#a0a0a0;overflow:auto;white-space:pre;max-height:400px">${escapeHtml(code)}</pre>
    </details>`

  const downloadBtn = imageUrl
    ? `<a href="${imageUrl}" download="pyfig_result.png"
          style="display:inline-flex;align-items:center;gap:6px;padding:6px 14px;
                 background:#c96442;color:#fff;border-radius:6px;font-size:12px;
                 font-weight:600;text-decoration:none">
         ↓ Download PNG
       </a>`
    : ''

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PyFig — Execution Result${fileName ? ` · ${fileName}` : ''}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box }
    body { margin: 0; background: #0a0a0a; color: #e0e0e0;
           font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif; }
    .wrap { max-width: 860px; margin: 0 auto; padding: 32px 24px 64px }
    .header { display: flex; align-items: flex-start; justify-content: space-between;
               margin-bottom: 28px; gap: 12px }
    .brand { font-size: 11px; font-weight: 700; letter-spacing: .12em;
              text-transform: uppercase; color: #c96442 }
    .title { font-size: 18px; font-weight: 600; color: #f0f0f0; margin: 4px 0 0 }
    .meta  { font-size: 11px; color: #64748b; font-family: monospace; margin-top: 6px }
    details > summary { outline: none }
    details[open] > summary::first-letter { content: '▾' }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <div>
        <div class="brand">PyFig</div>
        <div class="title">Execution Result</div>
        <div class="meta">
          ${fileName ? `<span>${escapeHtml(fileName)}</span>` : ''}
          ${workingDir ? `&nbsp;·&nbsp;<span>${escapeHtml(workingDir)}</span>` : ''}
        </div>
      </div>
      <div style="flex-shrink:0">${downloadBtn}</div>
    </div>

    ${errorSection}
    ${figureSection}
    ${installSection}
    ${stdoutSection}
    ${stderrSection}
    ${codeSection}
  </div>
</body>
</html>`
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function openInNewTab(html: string) {
  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const w = window.open(url, '_blank')
  // Revoke after the tab has loaded
  if (w) {
    w.addEventListener('load', () => URL.revokeObjectURL(url), { once: true })
  } else {
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
}

// ── Component ─────────────────────────────────────────────────────────────────

const PARAM_LABELS: Record<string, string> = {
  figsize: 'figsize', fig_width: 'fig_width', fig_height: 'fig_height',
  font_size: 'font.size', font_family: 'font.family',
  title_size: 'axes.titlesize', label_size: 'axes.labelsize',
  tick_size: 'xtick.labelsize', legend_size: 'legend.fontsize',
  line_width: 'lines.linewidth', dpi: 'figure.dpi', grid: 'axes.grid',
  spine_width: 'axes.linewidth', tick_length: 'xtick.major.size',
  tick_width: 'xtick.major.width', seaborn_style: 'sns.set_style',
  color_palette: 'sns.color_palette',
}

export default function ImportCodeModal({ isOpen, onClose, onApplyConfig }: ImportCodeModalProps) {
  const [code, setCode]           = useState('')
  const [fileName, setFileName]   = useState<string | null>(null)
  const [workingDir, setWorkingDir] = useState('')

  const [parsing, setParsing]     = useState(false)
  const [parseResult, setParseResult] = useState<ParseCodeResponse | null>(null)
  const [parseError, setParseError]   = useState<string | null>(null)

  const [executing, setExecuting] = useState(false)
  const [execStatus, setExecStatus] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const resetState = () => {
    setParseResult(null)
    setParseError(null)
    setExecStatus(null)
  }

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = ev => {
      setCode(ev.target?.result as string)
      resetState()
    }
    reader.readAsText(file)
  }, [])

  const handleParse = useCallback(async () => {
    if (!code.trim()) { setParseError('Paste or load Python code first.'); return }
    setParsing(true)
    resetState()
    try {
      const { data } = await axios.post<ParseCodeResponse>('/api/parse-code', { code })
      setParseResult(data)
    } catch (err) {
      setParseError(axios.isAxiosError(err) ? (err.response?.data?.detail ?? err.message) : 'Parse failed')
    } finally {
      setParsing(false)
    }
  }, [code])

  const handleApply = useCallback(() => {
    if (!parseResult) return
    const partial: Partial<PlotConfig> = {}
    const r = parseResult
    if (r.fig_width   != null) partial.fig_width   = r.fig_width
    if (r.fig_height  != null) partial.fig_height  = r.fig_height
    if (r.font_size   != null) partial.font_size   = r.font_size
    if (r.title_size  != null) partial.title_size  = r.title_size
    if (r.label_size  != null) partial.label_size  = r.label_size
    if (r.tick_size   != null) partial.tick_size   = r.tick_size
    if (r.legend_size != null) partial.legend_size = r.legend_size
    if (r.line_width  != null) partial.line_width  = r.line_width
    if (r.dpi         != null) partial.dpi         = r.dpi
    if (r.grid        != null) partial.grid        = r.grid
    if (r.spine_width != null) partial.spine_width = r.spine_width
    if (r.tick_length != null) partial.tick_length = r.tick_length
    if (r.tick_width  != null) partial.tick_width  = r.tick_width
    if (r.font_family != null) partial.font_family = r.font_family
    if (r.color_palette != null) partial.color_palette = r.color_palette
    if (r.use_seaborn != null) partial.use_seaborn = r.use_seaborn
    if (r.style       != null) partial.style       = r.style
    onApplyConfig(partial)
    onClose()
  }, [parseResult, onApplyConfig, onClose])

  const handleExecute = useCallback(async () => {
    if (!code.trim()) { setParseError('Paste or load Python code first.'); return }
    setExecuting(true)
    setExecStatus('Scanning imports…')
    try {
      setExecStatus('Installing missing packages (may take a moment)…')
      const { data } = await axios.post<ExecuteCodeResponse>('/api/execute-code', {
        code,
        working_dir: workingDir.trim() || undefined,
      })
      const newInstalls = (data.install_log ?? []).filter(e => e.status === 'installed')
      if (newInstalls.length) {
        setExecStatus(`Installed: ${newInstalls.map(e => e.package ?? e.module).join(', ')} — opening tab…`)
      } else {
        setExecStatus('Opening result tab…')
      }
      const html = buildResultPage(data, fileName, workingDir.trim(), code)
      openInNewTab(html)
      setExecStatus(data.success ? '✓ Done — check the new tab' : `✗ ${data.error ?? 'Error'}`)
    } catch (err) {
      setExecStatus('✗ ' + (axios.isAxiosError(err) ? (err.response?.data?.detail ?? err.message) : 'Execution failed'))
    } finally {
      setExecuting(false)
    }
  }, [code, workingDir, fileName])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.78)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        className="relative bg-brand-card border border-brand-border rounded-xl shadow-elevated w-full max-w-2xl mx-4 flex flex-col"
        style={{ maxHeight: '92vh' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-brand-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <FileCode size={15} className="text-brand-coral" />
            <span className="text-sm font-semibold text-brand-text">Import Python Code</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-md hover:bg-white/10 text-brand-muted hover:text-brand-text transition-colors">
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">

          {/* File + working dir row */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <button onClick={() => fileInputRef.current?.click()} className="btn-ghost flex-shrink-0">
                <Upload size={12} />
                Browse .py file
              </button>
              {fileName && (
                <span className="text-xs text-brand-warm font-mono truncate">{fileName}</span>
              )}
              <input ref={fileInputRef} type="file" accept=".py" className="hidden" onChange={handleFileSelect} />
            </div>
            <div className="flex items-center gap-2">
              <FolderOpen size={12} className="text-brand-muted flex-shrink-0" />
              <input
                type="text"
                value={workingDir}
                onChange={e => setWorkingDir(e.target.value)}
                placeholder="Working directory (optional, e.g. C:\Users\you\project)"
                className="input-field text-xs font-mono flex-1"
              />
            </div>
            <p className="text-[10px] text-brand-muted pl-5">
              Set working directory so data files referenced in your script are found correctly.
            </p>
          </div>

          {/* Code textarea */}
          <div>
            <label className="control-label block mb-1.5">
              Paste Python code or load a .py file above
            </label>
            <textarea
              value={code}
              onChange={e => { setCode(e.target.value); resetState() }}
              placeholder={`import matplotlib.pyplot as plt\nimport numpy as np\n\nplt.rcParams.update({\n    'font.size': 11,\n    'font.family': 'sans-serif',\n    'figure.dpi': 300,\n})\n\nfig, ax = plt.subplots(figsize=(6.5, 4))\nax.plot(np.linspace(0, 10, 100), np.sin(np.linspace(0, 10, 100)))\nplt.tight_layout()\nplt.show()`}
              className="input-field font-mono text-[11px] leading-relaxed resize-none"
              style={{ height: '200px', whiteSpace: 'pre', overflowX: 'auto' }}
            />
          </div>

          {/* Error */}
          {parseError && (
            <div className="bg-red-900/20 border border-red-800/40 rounded-md px-3 py-2">
              <p className="text-xs text-red-400 font-mono">{parseError}</p>
            </div>
          )}

          {/* Parse results */}
          {parseResult && (
            <div className="bg-brand-surface border border-brand-border rounded-md p-3 space-y-2">
              {parseResult.detected_params.length === 0 ? (
                <p className="text-xs text-brand-muted">
                  No recognizable parameters detected. Try code with rcParams, figsize, or sns.set_style().
                </p>
              ) : (
                <>
                  <p className="text-xs text-brand-muted mb-2">
                    Detected {parseResult.detected_params.length} parameter{parseResult.detected_params.length !== 1 ? 's' : ''}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {parseResult.detected_params.map(p => (
                      <span key={p} className="text-[10px] font-mono bg-brand-coral/20 text-brand-warm border border-brand-coral/30 px-2 py-0.5 rounded-full">
                        {PARAM_LABELS[p] ?? p}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] font-mono">
                    {parseResult.fig_width  != null && <span className="text-brand-muted">fig_width  = <span className="text-brand-text">{parseResult.fig_width}</span></span>}
                    {parseResult.fig_height != null && <span className="text-brand-muted">fig_height = <span className="text-brand-text">{parseResult.fig_height}</span></span>}
                    {parseResult.font_size  != null && <span className="text-brand-muted">font.size  = <span className="text-brand-text">{parseResult.font_size}</span></span>}
                    {parseResult.dpi        != null && <span className="text-brand-muted">dpi        = <span className="text-brand-text">{parseResult.dpi}</span></span>}
                    {parseResult.font_family != null && <span className="text-brand-muted">font.family = <span className="text-brand-text">"{parseResult.font_family}"</span></span>}
                    {parseResult.style      != null && <span className="text-brand-muted">style      = <span className="text-brand-text">"{parseResult.style}"</span></span>}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Execute status */}
          {execStatus && (
            <div className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-mono
              ${execStatus.startsWith('✓')
                ? 'bg-green-900/20 border border-green-800/40 text-green-400'
                : execStatus.startsWith('✗')
                  ? 'bg-red-900/20 border border-red-800/40 text-red-400'
                  : 'bg-brand-surface border border-brand-border text-brand-muted'}`}>
              {executing && <Loader2 size={11} className="animate-spin flex-shrink-0" />}
              {execStatus}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-brand-border flex-shrink-0">
          <button onClick={onClose} className="btn-ghost">Cancel</button>
          <div className="flex items-center gap-2">
            <button
              onClick={handleParse}
              disabled={parsing || !code.trim()}
              className="btn-ghost disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {parsing ? <><Loader2 size={11} className="animate-spin" /> Parsing…</> : 'Parse & Preview'}
            </button>
            <button
              onClick={handleApply}
              disabled={!parseResult || parseResult.detected_params.length === 0}
              className="btn-ghost disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Wand2 size={12} />
              Apply Config
            </button>
            <button
              onClick={handleExecute}
              disabled={executing || !code.trim()}
              className="btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {executing
                ? <><Loader2 size={12} className="animate-spin" /> Running…</>
                : <><Play size={12} /> Run &amp; Open Tab</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
