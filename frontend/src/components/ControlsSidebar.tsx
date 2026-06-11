import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { PlotConfig, PALETTE_COLORS, PlotType } from '../types/plot'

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

// ── Dimension presets ────────────────────────────────────────────────────────
const DIMENSION_PRESETS = [
  { label: 'Single\n3.5″', w: 3.5, h: 3.5 },
  { label: '1.5 Col\n5.0″', w: 5.0, h: 3.75 },
  { label: 'Double\n7.16″', w: 7.16, h: 4.5 },
  { label: 'Full\nPage', w: 6.5, h: 9.0 },
] as const

// ── Font families ─────────────────────────────────────────────────────────────
const FONT_FAMILIES = [
  { value: 'serif',             label: 'DejaVu Serif' },
  { value: 'sans-serif',        label: 'DejaVu Sans' },
  { value: 'Times New Roman',   label: 'Times New Roman' },
  { value: 'Arial',             label: 'Arial' },
  { value: 'Helvetica',         label: 'Helvetica' },
  { value: 'STIXGeneral',       label: 'STIX (LaTeX-like)' },
]

const DPI_OPTIONS = [72, 96, 150, 300, 600]
const SEABORN_STYLES = ['white', 'whitegrid', 'dark', 'darkgrid', 'ticks']

export default function ControlsSidebar({ config, update, updateMany }: ControlsSidebarProps) {
  return (
    <div className="h-full overflow-y-auto">
      {/* ── Canvas & Dimensions ── */}
      <Section title="Canvas & Dimensions" defaultOpen>
        {/* Presets */}
        <div className="grid grid-cols-4 gap-1 mb-4">
          {DIMENSION_PRESETS.map(p => {
            const active =
              Math.abs(config.width_inches - p.w) < 0.01 &&
              Math.abs(config.height_inches - p.h) < 0.01
            return (
              <button
                key={p.label}
                onClick={() => updateMany({ width_inches: p.w, height_inches: p.h })}
                className={`text-[10px] leading-tight rounded-md py-2 px-1 border transition-all duration-150 text-center whitespace-pre ${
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

        <Slider label="Width" value={config.width_inches} min={1.0} max={12.0} step={0.1} unit="″"
          onChange={v => update('width_inches', v)} />
        <Slider label="Height" value={config.height_inches} min={1.0} max={12.0} step={0.1} unit="″"
          onChange={v => update('height_inches', v)} />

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

      {/* ── Typography ── */}
      <Section title="Typography">
        {/* Font family */}
        <div className="mb-3">
          <span className="control-label block mb-1.5">Font Family</span>
          <select
            value={config.font_family}
            onChange={e => update('font_family', e.target.value)}
            className="input-field"
          >
            {FONT_FAMILIES.map(f => (
              <option key={f.value} value={f.value}>{f.label}</option>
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

      {/* ── Lines & Ticks ── */}
      <Section title="Lines & Ticks">
        <Slider label="Line Width" value={config.line_width} min={0.25} max={5.0} step={0.25} unit="pt"
          onChange={v => update('line_width', v)} />
        <Slider label="Tick Length" value={config.tick_length} min={1.0} max={12.0} step={0.5} unit="pt"
          onChange={v => update('tick_length', v)} />
        <Slider label="Tick Width" value={config.tick_width} min={0.25} max={3.0} step={0.25} unit="pt"
          onChange={v => update('tick_width', v)} />
        <Slider label="Spine Width" value={config.spine_width} min={0.25} max={3.0} step={0.25} unit="pt"
          onChange={v => update('spine_width', v)} />

        {/* Grid toggle */}
        <div className="flex items-center justify-between mb-2 mt-1">
          <span className="control-label">Grid Lines</span>
          <button
            onClick={() => update('grid', !config.grid)}
            className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${
              config.grid ? 'bg-brand-coral' : 'bg-brand-border'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
                config.grid ? 'translate-x-4' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {config.grid && (
          <Slider label="Grid Opacity" value={config.grid_alpha} min={0.05} max={1.0} step={0.05}
            onChange={v => update('grid_alpha', v)} />
        )}
      </Section>

      {/* ── Style & Color ── */}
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

        {/* Seaborn style */}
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

        {/* Color palettes */}
        <span className="control-label block mb-2">Color Palette</span>
        <div className="space-y-1">
          {Object.entries(PALETTE_COLORS).map(([name, colors]) => (
            <button
              key={name}
              onClick={() => update('color_palette', name)}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md border transition-all text-left ${
                config.color_palette === name
                  ? 'bg-brand-coral/10 border-brand-coral/50'
                  : 'border-transparent hover:bg-white/3'
              }`}
            >
              {/* Swatches */}
              <div className="flex gap-0.5 flex-shrink-0">
                {colors.slice(0, 6).map((c, i) => (
                  <div
                    key={i}
                    className="w-3 h-3 rounded-sm"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <span className={`text-xs font-mono ${
                config.color_palette === name ? 'text-brand-warm' : 'text-brand-muted'
              }`}>
                {name}
              </span>
            </button>
          ))}
        </div>
      </Section>

      {/* ── Sample Plot ── */}
      <Section title="Sample Plot" defaultOpen>
        <div className="flex gap-1">
          {(['line', 'bar', 'scatter'] as PlotType[]).map(t => (
            <button
              key={t}
              onClick={() => update('sample_plot_type', t)}
              className={`flex-1 text-xs py-1.5 rounded-md border capitalize transition-all ${
                config.sample_plot_type === t
                  ? 'bg-brand-coral/20 border-brand-coral text-brand-warm'
                  : 'border-brand-border text-brand-muted hover:border-brand-muted'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </Section>
    </div>
  )
}
