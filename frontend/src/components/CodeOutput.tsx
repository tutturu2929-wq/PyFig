import { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import { PlotConfig } from '../types/plot'

interface CodeOutputProps {
  config: PlotConfig
}

function generateCode(c: PlotConfig): string {
  const seabornImport = c.use_seaborn ? 'import seaborn as sns\n' : ''
  const seabornStyle = c.use_seaborn
    ? `sns.set_style("${c.style}")\n`
    : ''

  const rcLines = [
    `    'font.family': '${c.font_family}',`,
    `    'font.size': ${c.font_size},`,
    `    'axes.titlesize': ${c.title_size},`,
    `    'axes.labelsize': ${c.label_size},`,
    `    'xtick.labelsize': ${c.tick_size},`,
    `    'ytick.labelsize': ${c.tick_size},`,
    `    'legend.fontsize': ${c.legend_fontsize},`,
    `    'lines.linewidth': ${c.line_width},`,
    `    'xtick.major.size': ${c.tick_length},`,
    `    'ytick.major.size': ${c.tick_length},`,
    `    'xtick.major.width': ${c.tick_width},`,
    `    'ytick.major.width': ${c.tick_width},`,
    `    'axes.linewidth': ${c.spine_width},`,
    `    'axes.grid': ${c.grid ? 'True' : 'False'},`,
    c.grid ? `    'grid.alpha': ${c.grid_alpha},` : null,
    `    'figure.dpi': ${c.dpi},`,
  ]
    .filter(Boolean)
    .join('\n')

  // Colors
  const baseColors = getPaletteColors(c.color_palette)
  const effectiveColors: string[] = c.custom_colors
    ? baseColors.map((col, i) => (c.custom_colors && c.custom_colors[i] ? c.custom_colors[i] : col))
    : [...baseColors]
  const paletteCode = `colors = ${JSON.stringify(effectiveColors.slice(0, 6), null, 4).replace(/"/g, "'")}`

  // Marker kwargs
  let markerCode = ''
  if (c.marker_style !== 'none') {
    const mfc = c.marker_fill ? '' : ', markerfacecolor="none"'
    markerCode = `\nmarker_kw = dict(marker='${c.marker_style}', markersize=${c.marker_size}, markeredgewidth=${c.marker_edge_width}${mfc})`
  }

  // Legend code
  let legendCode = ''
  if (c.legend_show) {
    const loc = c.legend_location
    const titleArg = c.legend_title ? `, title="${c.legend_title}"` : ''
    if (loc === 'outside right') {
      legendCode = `ax.legend(loc='upper left', bbox_to_anchor=(1.02, 1), borderaxespad=0,\n         ncol=${c.legend_ncol}, frameon=${c.legend_frameon ? 'True' : 'False'},\n         framealpha=${c.legend_framealpha}, fontsize=${c.legend_fontsize},\n         markerscale=${c.legend_markerscale}${titleArg})`
    } else if (loc === 'outside bottom') {
      legendCode = `ax.legend(loc='upper center', bbox_to_anchor=(0.5, -0.15),\n         ncol=${c.legend_ncol}, frameon=${c.legend_frameon ? 'True' : 'False'},\n         framealpha=${c.legend_framealpha}, fontsize=${c.legend_fontsize},\n         markerscale=${c.legend_markerscale}${titleArg})`
    } else {
      legendCode = `ax.legend(loc='${loc}', ncol=${c.legend_ncol}, frameon=${c.legend_frameon ? 'True' : 'False'},\n         framealpha=${c.legend_framealpha}, fontsize=${c.legend_fontsize},\n         markerscale=${c.legend_markerscale}${titleArg})`
    }
  }

  // Canvas info as comments
  const printW = c.canvas_width - c.margin_left - c.margin_right
  const printH = c.canvas_height - c.margin_top - c.margin_bottom
  const canvasComment = `# Canvas: ${c.canvas_width}" × ${c.canvas_height}" (${c.canvas_preset})
# Margins: top=${c.margin_top}", bottom=${c.margin_bottom}", left=${c.margin_left}", right=${c.margin_right}"
# Printable area: ${printW.toFixed(2)}" × ${printH.toFixed(2)}"
# Figure offset: (${c.fig_x}", ${c.fig_y}") from printable area origin`

  return `import matplotlib.pyplot as plt
import matplotlib as mpl
import numpy as np
${seabornImport}
# ── Page layout ───────────────────────────────────────────────────────────────
${canvasComment}

# ── Figure style configuration ────────────────────────────────────────────────
mpl.rcParams.update({
${rcLines}
})

${seabornStyle}${paletteCode}
${markerCode}

# ── Create figure ─────────────────────────────────────────────────────────────
fig, ax = plt.subplots(figsize=(${c.fig_width}, ${c.fig_height}))

# ── Your plotting code ────────────────────────────────────────────────────────
# Example:
# ax.plot(x, y, color=colors[0], label='Series 1'${c.marker_style !== 'none' ? ', **marker_kw' : ''})
# ax.set_xlabel("X Axis")
# ax.set_ylabel("Y Axis")
# ax.set_title("Figure Title")
${legendCode ? `${legendCode}` : '# ax.legend()'}

plt.tight_layout()
plt.savefig('figure.pdf', dpi=${c.dpi}, bbox_inches='tight')
plt.savefig('figure.png', dpi=${c.dpi}, bbox_inches='tight')
plt.show()`
}

// Hardcoded palette colors matching the backend
const PALETTES: Record<string, string[]> = {
  tab10:      ['#1f77b4','#ff7f0e','#2ca02c','#d62728','#9467bd','#8c564b','#e377c2','#7f7f7f','#bcbd22','#17becf'],
  tab20:      ['#1f77b4','#aec7e8','#ff7f0e','#ffbb78','#2ca02c','#98df8a','#d62728','#ff9896','#9467bd','#c5b0d5'],
  Set1:       ['#e41a1c','#377eb8','#4daf4a','#984ea3','#ff7f00','#ffff33','#a65628','#f781bf','#999999'],
  Set2:       ['#66c2a5','#fc8d62','#8da0cb','#e78ac3','#a6d854','#ffd92f','#e5c494','#b3b3b3'],
  Set3:       ['#8dd3c7','#ffffb3','#bebada','#fb8072','#80b1d3','#fdb462','#b3de69','#fccde5'],
  Paired:     ['#a6cee3','#1f78b4','#b2df8a','#33a02c','#fb9a99','#e31a1c','#fdbf6f','#ff7f00'],
  viridis:    ['#440154','#3b528b','#21918c','#5ec962','#fde725'],
  plasma:     ['#0d0887','#7e03a8','#cc4778','#f89441','#f0f921'],
  coolwarm:   ['#3b4cc0','#6788ee','#b0c4de','#f7b89c','#b40426'],
  husl:       ['#f77189','#bb9832','#50b131','#36ada4','#3ba3ec','#bb80e9'],
  colorblind: ['#0173b2','#de8f05','#029e73','#d55e00','#cc78bc','#ca9161'],
}

function getPaletteColors(name: string): string[] {
  return PALETTES[name] ?? PALETTES['tab10']
}

// Simple syntax-highlight helper (returns HTML)
function highlight(code: string): string {
  return code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    // strings
    .replace(/('(?:[^'\\]|\\.)*')/g, '<span class="text-green-400">$1</span>')
    // numbers
    .replace(/\b(\d+\.?\d*)\b/g, '<span class="text-amber-300">$1</span>')
    // keywords
    .replace(/\b(import|from|as|def|class|return|if|else|for|in|True|False|None)\b/g,
      '<span class="text-purple-400">$1</span>')
    // comments
    .replace(/(#[^\n]*)/g, '<span class="text-brand-muted italic">$1</span>')
    // functions/methods
    .replace(/\b(plt|mpl|sns|fig|ax|np|rcParams|update|subplots|set_style|tight_layout|savefig|show|legend)\b/g,
      '<span class="text-blue-300">$1</span>')
}

export default function CodeOutput({ config }: CodeOutputProps) {
  const [copied, setCopied] = useState(false)
  const code = generateCode(config)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      const el = document.createElement('textarea')
      el.value = code
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-brand-border flex-shrink-0">
        <div>
          <span className="text-xs font-semibold text-brand-text">Python Code</span>
          <p className="text-[10px] text-brand-muted mt-0.5">Copy-paste ready configuration</p>
        </div>
        <button
          onClick={handleCopy}
          className={`btn-primary transition-all ${copied ? 'bg-green-700 hover:bg-green-700' : ''}`}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>

      {/* Code area */}
      <div className="flex-1 overflow-auto">
        <pre
          className="text-[11px] leading-relaxed font-mono p-4 text-brand-text min-h-full"
          dangerouslySetInnerHTML={{ __html: highlight(code) }}
        />
      </div>

      {/* Footer hint */}
      <div className="px-4 py-2 border-t border-brand-border flex-shrink-0">
        <p className="text-[10px] text-brand-muted">
          Save as PDF for publication-quality vector output. Use 300+ DPI for raster exports.
        </p>
      </div>
    </div>
  )
}
