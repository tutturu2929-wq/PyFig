import { useState, useRef } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { PlotConfig, PALETTE_COLORS, PlotType, CANVAS_PRESETS, CanvasPreset } from '../types/plot'

interface ControlsSidebarProps {
  config: PlotConfig
  update: <K extends keyof PlotConfig>(key: K, value: PlotConfig[K]) => void
  updateMany: (partial: Partial<PlotConfig>) => void
}

// ── Slider ──────────────────────────────────────────────────────────────────
interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  onChange: (v: number) => void
}

function Slider({ label, value, min, max, step, unit = '', onChange }: SliderProps) {
  return (
    <div className="mb-3">
      <div className="flex justify-between items-center mb-1">
        <span className="control-label">{label}</span>
        <span className="control-value">{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
        style={{
          background: `linear-gradient(to right, #C96442 0%, #C96442 ${((value - min) / (max - min)) * 100}%, #2E2E2E ${((value - min) / (max - min)) * 100}%, #2E2E2E 100%)`,
          outline: 'none',
        }}
      />
      <div className="flex justify-between mt-0.5">
        <span className="text-[10px] text-brand-border">{min}{unit}</span>
        <span className="text-[10px] text-brand-border">{max}{unit}</span>
      </div>
    </div>
  )
}

// ── Toggle ────────────────────────────────────────────────────────────────────
interface ToggleProps {
  label: string
  value: boolean
  onChange: (v: boolean) => void
}

function Toggle({ label, value, onChange }: ToggleProps) {
  return (
    <div className="flex items-center justify-between mb-2 mt-1">
      <span className="control-label">{label}</span>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${
          value ? 'bg-brand-coral' : 'bg-brand-border'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
            value ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}

// ── Section ──────────────────────────────────────────────────────────────────
interface SectionProps {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}

function Section({ title, children, defaultOpen = true }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-brand-border last:border-b-0">
      <button
        className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/3 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <span className="text-xs font-semibold uppercase tracking-widest text-brand-muted">{title}</span>
        {open
          ? <ChevronDown size={12} className="text-brand-border" />
          : <ChevronRight size={12} className="text-brand-border" />
        }
      </button>
      {open && <div className="px-4 pb-4 pt-1">{children}</div>}
    </div>
  )
}

// ── Canvas presets ────────────────────────────────────────────────────────────
const CANVAS_PRESET_LIST: CanvasPreset[] = ['A4', 'letter', 'A5', 'legal', 'custom']

// ── Figure presets ────────────────────────────────────────────────────────────
const FIGURE_PRESETS = [
  { label: 'Single\n3.5″', w: 3.5, h: 3.5 },
  { label: '1.5 Col\n5.0″', w: 5.0, h: 3.75 },
  { label: 'Double\n7.16″', w: 7.16, h: 4.5 },
  { label: 'Full\nPage', w: 6.5, h: 9.0 },
] as const

const DPI_OPTIONS = [72, 96, 150, 300, 600]
const SEABORN_STYLES = ['white', 'whitegrid', 'dark', 'darkgrid', 'ticks']

// ── Font families (grouped) ────────────────────────────────────────────────────
const FONT_GROUPS = [
  {
    group: 'Serif',
    fonts: [
      { value: 'serif',           label: 'DejaVu Serif' },
      { value: 'Times New Roman', label: 'Times New Roman' },
      { value: 'Georgia',         label: 'Georgia' },
      { value: 'Palatino',        label: 'Palatino' },
      { value: 'STIXGeneral',     label: 'STIXGeneral' },
    ],
  },
  {
    group: 'Sans-Serif',
    fonts: [
      { value: 'sans-serif', label: 'DejaVu Sans' },
      { value: 'Arial',      label: 'Arial' },
      { value: 'Helvetica',  label: 'Helvetica' },
      { value: 'Verdana',    label: 'Verdana' },
      { value: 'Tahoma',     label: 'Tahoma' },
      { value: 'Calibri',    label: 'Calibri' },
    ],
  },
  {
    group: 'Monospace',
    fonts: [
      { value: 'monospace',      label: 'Courier New' },
      { value: 'Courier',        label: 'Courier' },
      { value: 'Lucida Console', label: 'Lucida Console' },
      { value: 'Monaco',         label: 'Monaco' },
      { value: 'Consolas',       label: 'Consolas' },
    ],
  },
  {
    group: 'LaTeX',
    fonts: [
      { value: 'cmr10',         label: 'Computer Modern' },
      { value: 'STIX Two Text', label: 'STIX Two Text' },
    ],
  },
]

// ── Plot types ──────────────────────────────────────────────────────────────
const PLOT_TYPES: { type: PlotType; label: string }[] = [
  { type: 'line',      label: 'Line' },
  { type: 'bar',       label: 'Bar' },
  { type: 'scatter',   label: 'Scatter' },
  { type: 'histogram', label: 'Histogram' },
  { type: 'boxplot',   label: 'Box Plot' },
  { type: 'violin',    label: 'Violin' },
  { type: 'heatmap',   label: 'Heatmap' },
  { type: 'pie',       label: 'Pie' },
  { type: 'errorbar',  label: 'Error Bar' },
  { type: 'area',      label: 'Area' },
  { type: 'step',      label: 'Step' },
]

// ── Marker styles ──────────────────────────────────────────────────────────
const MARKER_STYLES = [
  { value: 'none', glyph: '—' },
  { value: 'o',    glyph: '●' },
  { value: 's',    glyph: '■' },
  { value: '^',    glyph: '▲' },
  { value: 'D',    glyph: '◆' },
  { value: '*',    glyph: '★' },
  { value: '+',    glyph: '+' },
  { value: 'x',    glyph: '✕' },
  { value: 'v',    glyph: '▼' },
  { value: 'p',    glyph: '⬠' },
  { value: 'h',    glyph: '⬡' },
]

const LEGEND_LOCATIONS = [
  'best', 'upper right', 'upper left', 'lower right', 'lower left',
  'center', 'outside right', 'outside bottom',
]

// ── ColorDot ─────────────────────────────────────────────────────────────────
interface ColorDotProps {
  color: string
  index: number
  onColorChange: (index: number, color: string) => void
}

function ColorDot({ color, index, onColorChange }: ColorDotProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <div
      className="relative cursor-pointer group"
      title={`Click to edit color ${index + 1}`}
      onClick={() => inputRef.current?.click()}
    >
      <div
        className="w-4 h-4 rounded-sm border border-white/10 group-hover:border-brand-coral transition-all"
        style={{ backgroundColor: color }}
      />
      <input
        ref={inputRef}
        type="color"
        value={color}
        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
        onChange={e => onColorChange(index, e.target.value)}
        onClick={e => e.stopPropagation()}
      />
    </div>
  )
}

export default function ControlsSidebar({ config, update, updateMany }: ControlsSidebarProps) {
  // Compute effective colors for current palette
  const baseColors = PALETTE_COLORS[config.color_palette] ?? PALETTE_COLORS['tab10']
  const effectiveColors: string[] = config.custom_colors
    ? baseColors.map((c, i) => (config.custom_colors && config.custom_colors[i] ? config.custom_colors[i] : c))
    : [...baseColors]

  const handleColorChange = (index: number, newColor: string) => {
    const merged = [...effectiveColors]
    merged[index] = newColor
    update('custom_colors', merged)
  }

  const handleResetPalette = () => {
    update('custom_colors', null)
  }

  return (
    <div className="h-full overflow-y-auto">

      {/* ── 1. Canvas (Page) ── */}
      <Section title="Canvas (Page)" defaultOpen>
        <div className="grid grid-cols-3 gap-1 mb-3">
          {CANVAS_PRESET_LIST.filter(p => p !== 'custom').map(preset => {
            const info = CANVAS_PRESETS[preset]
            const active = config.canvas_preset === preset
            return (
              <button
                key={preset}
                onClick={() => updateMany({
                  canvas_preset: preset,
                  canvas_width: info.w,
                  canvas_height: info.h,
                })}
                className={`text-[10px] leading-tight rounded-md py-1.5 px-1 border transition-all text-center ${
                  active
                    ? 'bg-brand-coral/20 border-brand-coral text-brand-warm'
                    : 'bg-transparent border-brand-border text-brand-muted hover:border-brand-muted'
                }`}
              >
                {info.label}
              </button>
            )
          })}
          <button
            onClick={() => update('canvas_preset', 'custom')}
            className={`text-[10px] leading-tight rounded-md py-1.5 px-1 border transition-all text-center ${
              config.canvas_preset === 'custom'
                ? 'bg-brand-coral/20 border-brand-coral text-brand-warm'
                : 'bg-transparent border-brand-border text-brand-muted hover:border-brand-muted'
            }`}
          >
            Custom
          </button>
        </div>

        {config.canvas_preset === 'custom' && (
          <>
            <Slider label="Page Width" value={config.canvas_width} min={3.0} max={30.0} step={0.1} unit="″"
              onChange={v => update('canvas_width', v)} />
            <Slider label="Page Height" value={config.canvas_height} min={3.0} max={30.0} step={0.1} unit="″"
              onChange={v => update('canvas_height', v)} />
          </>
        )}

        <div className="mt-3">
          <span className="control-label block mb-2">Margins (inches)</span>
          <div className="grid grid-cols-2 gap-x-3">
            <Slider label="Top" value={config.margin_top} min={0} max={3.0} step={0.1} unit="″"
              onChange={v => update('margin_top', v)} />
            <Slider label="Bottom" value={config.margin_bottom} min={0} max={3.0} step={0.1} unit="″"
              onChange={v => update('margin_bottom', v)} />
            <Slider label="Left" value={config.margin_left} min={0} max={3.0} step={0.1} unit="″"
              onChange={v => update('margin_left', v)} />
            <Slider label="Right" value={config.margin_right} min={0} max={3.0} step={0.1} unit="″"
              onChange={v => update('margin_right', v)} />
          </div>
        </div>
      </Section>

      {/* ── 2. Figure ── */}
      <Section title="Figure" defaultOpen>
        <div className="grid grid-cols-4 gap-1 mb-4">
          {FIGURE_PRESETS.map(p => {
            const active =
              Math.abs(config.fig_width - p.w) < 0.01 &&
              Math.abs(config.fig_height - p.h) < 0.01
            return (
              <button
                key={p.label}
                onClick={() => updateMany({ fig_width: p.w, fig_height: p.h })}
                className={`text-[10px] leading-tight rounded-md py-2 px-1 border transition-all text-center whitespace-pre ${
                  active
                    ? 'bg-brand-coral/20 border-brand-coral text-brand-warm'
                    : 'bg-transparent border-brand-border text-brand-muted hover:border-brand-muted'
                }`}
              >
                {p.label}
              </button>
            )
          })}
        </div>

        <Slider label="Figure Width" value={config.fig_width} min={1.0} max={12.0} step={0.1} unit="″"
          onChange={v => update('fig_width', v)} />
        <Slider label="Figure Height" value={config.fig_height} min={1.0} max={12.0} step={0.1} unit="″"
          onChange={v => update('fig_height', v)} />

        <div className="text-[10px] text-brand-muted mt-1 mb-2">
          Drag figure in canvas to reposition. Position: ({config.fig_x.toFixed(2)}″, {config.fig_y.toFixed(2)}″)
        </div>

        {/* DPI */}
        <div className="mb-3">
          <span className="control-label block mb-1.5">DPI</span>
          <div className="flex gap-1 flex-wrap">
            {DPI_OPTIONS.map(d => (
              <button
                key={d}
                onClick={() => update('dpi', d)}
                className={`text-xs px-2.5 py-1 rounded-md border transition-all ${
                  config.dpi === d
                    ? 'bg-brand-coral/20 border-brand-coral text-brand-warm'
                    : 'border-brand-border text-brand-muted hover:border-brand-muted'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* ── 3. Typography ── */}
      <Section title="Typography">
        <div className="mb-3">
          <span className="control-label block mb-1.5">Font Family</span>
          <select
            value={config.font_family}
            onChange={e => update('font_family', e.target.value)}
            className="input-field"
          >
            {FONT_GROUPS.map(group => (
              <optgroup key={group.group} label={group.group}>
                {group.fonts.map(f => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <Slider label="Base Font Size" value={config.font_size} min={6} max={18} step={0.5} unit="pt"
          onChange={v => update('font_size', v)} />
        <Slider label="Title Size" value={config.title_size} min={6} max={24} step={0.5} unit="pt"
          onChange={v => update('title_size', v)} />
        <Slider label="Axis Label Size" value={config.label_size} min={6} max={20} step={0.5} unit="pt"
          onChange={v => update('label_size', v)} />
        <Slider label="Tick Label Size" value={config.tick_size} min={4} max={18} step={0.5} unit="pt"
          onChange={v => update('tick_size', v)} />
        <Slider label="Legend Size" value={config.legend_size} min={4} max={18} step={0.5} unit="pt"
          onChange={v => update('legend_size', v)} />
      </Section>

      {/* ── 4. Lines & Ticks ── */}
      <Section title="Lines & Ticks">
        <Slider label="Line Width" value={config.line_width} min={0.25} max={5.0} step={0.25} unit="pt"
          onChange={v => update('line_width', v)} />
        <Slider label="Tick Length" value={config.tick_length} min={1.0} max={12.0} step={0.5} unit="pt"
          onChange={v => update('tick_length', v)} />
        <Slider label="Tick Width" value={config.tick_width} min={0.25} max={3.0} step={0.25} unit="pt"
          onChange={v => update('tick_width', v)} />
        <Slider label="Spine Width" value={config.spine_width} min={0.25} max={3.0} step={0.25} unit="pt"
          onChange={v => update('spine_width', v)} />

        <Toggle label="Grid Lines" value={config.grid} onChange={v => update('grid', v)} />

        {config.grid && (
          <Slider label="Grid Opacity" value={config.grid_alpha} min={0.05} max={1.0} step={0.05}
            onChange={v => update('grid_alpha', v)} />
        )}
      </Section>

      {/* ── 5. Markers ── */}
      <Section title="Markers" defaultOpen={false}>
        <div className="mb-3">
          <span className="control-label block mb-1.5">Marker Style</span>
          <div className="grid grid-cols-6 gap-1">
            {MARKER_STYLES.map(m => (
              <button
                key={m.value}
                onClick={() => update('marker_style', m.value)}
                className={`text-sm py-1.5 rounded-md border transition-all ${
                  config.marker_style === m.value
                    ? 'bg-brand-coral/20 border-brand-coral text-brand-warm'
                    : 'border-brand-border text-brand-muted hover:border-brand-muted'
                }`}
                title={m.value === 'none' ? 'None' : `"${m.value}"`}
              >
                {m.glyph}
              </button>
            ))}
          </div>
        </div>

        <Slider label="Marker Size" value={config.marker_size} min={4} max={20} step={1}
          onChange={v => update('marker_size', v)} />
        <Slider label="Edge Width" value={config.marker_edge_width} min={0} max={3} step={0.25} unit="pt"
          onChange={v => update('marker_edge_width', v)} />
        <Toggle label="Filled Markers" value={config.marker_fill} onChange={v => update('marker_fill', v)} />
      </Section>

      {/* ── 6. Style & Color ── */}
      <Section title="Style & Color">
        {/* Library toggle */}
        <div className="mb-4">
          <span className="control-label block mb-1.5">Rendering Library</span>
          <div className="flex gap-1">
            <button
              onClick={() => update('use_seaborn', false)}
              className={config.use_seaborn ? 'btn-toggle-inactive' : 'btn-toggle-active'}
            >
              Matplotlib
            </button>
            <button
              onClick={() => update('use_seaborn', true)}
              className={config.use_seaborn ? 'btn-toggle-active' : 'btn-toggle-inactive'}
            >
              Seaborn
            </button>
          </div>
        </div>

        {config.use_seaborn && (
          <div className="mb-4">
            <span className="control-label block mb-1.5">Seaborn Style</span>
            <div className="flex flex-wrap gap-1">
              {SEABORN_STYLES.map(s => (
                <button
                  key={s}
                  onClick={() => update('style', s)}
                  className={`text-xs px-2.5 py-1 rounded-md border transition-all ${
                    config.style === s
                      ? 'bg-brand-coral/20 border-brand-coral text-brand-warm'
                      : 'border-brand-border text-brand-muted hover:border-brand-muted'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Color palettes with editable dots */}
        <div className="flex items-center justify-between mb-2">
          <span className="control-label">Color Palette</span>
          {config.custom_colors && (
            <button
              onClick={handleResetPalette}
              className="text-[10px] text-brand-muted hover:text-brand-warm underline transition-colors"
            >
              Reset Palette
            </button>
          )}
        </div>
        <div className="space-y-1">
          {Object.entries(PALETTE_COLORS).map(([name, colors]) => {
            const isSelected = config.color_palette === name
            const displayColors = isSelected && config.custom_colors
              ? effectiveColors
              : colors
            return (
              <div key={name}>
                <button
                  onClick={() => {
                    if (config.color_palette !== name) {
                      updateMany({ color_palette: name, custom_colors: null })
                    }
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md border transition-all text-left ${
                    isSelected
                      ? 'bg-brand-coral/10 border-brand-coral/50'
                      : 'border-transparent hover:bg-white/3'
                  }`}
                >
                  <div className="flex gap-0.5 flex-shrink-0">
                    {displayColors.slice(0, 6).map((c, i) => (
                      <div
                        key={i}
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <span className={`text-xs font-mono ${isSelected ? 'text-brand-warm' : 'text-brand-muted'}`}>
                    {name}
                  </span>
                </button>

                {/* Editable color dots when selected */}
                {isSelected && (
                  <div className="flex gap-1 px-2 pb-1.5 flex-wrap">
                    {displayColors.slice(0, 10).map((c, i) => (
                      <ColorDot key={i} color={c} index={i} onColorChange={handleColorChange} />
                    ))}
                    <span className="text-[9px] text-brand-muted self-center ml-1">Click to edit</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Section>

      {/* ── 7. Legend ── */}
      <Section title="Legend" defaultOpen={false}>
        <Toggle label="Show Legend" value={config.legend_show} onChange={v => update('legend_show', v)} />

        {config.legend_show && (
          <>
            <div className="mb-3">
              <span className="control-label block mb-1.5">Location</span>
              <select
                value={config.legend_location}
                onChange={e => update('legend_location', e.target.value)}
                className="input-field"
              >
                {LEGEND_LOCATIONS.map(loc => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>

            <div className="mb-3">
              <span className="control-label block mb-1.5">Columns</span>
              <input
                type="number"
                min={1}
                max={6}
                value={config.legend_ncol}
                onChange={e => update('legend_ncol', Math.max(1, Math.min(6, parseInt(e.target.value) || 1)))}
                className="input-field w-20"
              />
            </div>

            <div className="mb-3">
              <span className="control-label block mb-1.5">Title (optional)</span>
              <input
                type="text"
                value={config.legend_title}
                onChange={e => update('legend_title', e.target.value)}
                placeholder="Legend title"
                className="input-field"
              />
            </div>

            <Toggle label="Frame" value={config.legend_frameon} onChange={v => update('legend_frameon', v)} />
            {config.legend_frameon && (
              <Slider label="Frame Alpha" value={config.legend_framealpha} min={0} max={1} step={0.05}
                onChange={v => update('legend_framealpha', v)} />
            )}
            <Slider label="Font Size" value={config.legend_fontsize} min={6} max={18} step={0.5} unit="pt"
              onChange={v => update('legend_fontsize', v)} />
            <Slider label="Marker Scale" value={config.legend_markerscale} min={0.5} max={3.0} step={0.1}
              onChange={v => update('legend_markerscale', v)} />
          </>
        )}
      </Section>

      {/* ── 8. Sample Plot ── */}
      <Section title="Sample Plot" defaultOpen>
        <div className="grid grid-cols-3 gap-1">
          {PLOT_TYPES.map(({ type, label }) => (
            <button
              key={type}
              onClick={() => update('sample_plot_type', type)}
              className={`text-xs py-1.5 rounded-md border capitalize transition-all ${
                config.sample_plot_type === type
                  ? 'bg-brand-coral/20 border-brand-coral text-brand-warm'
                  : 'border-brand-border text-brand-muted hover:border-brand-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}
