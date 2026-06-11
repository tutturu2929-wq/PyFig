import { PlotConfig } from '../types/plot'

interface Preset {
  label: string
  shortLabel: string
  width: number
  height: number
}

const PRESETS: Preset[] = [
  { label: 'Single Column (3.5")', shortLabel: '1-Col', width: 3.5, height: 3.5 },
  { label: '1.5 Column (5.0")',    shortLabel: '1.5-Col', width: 5.0, height: 4.0 },
  { label: 'Double Column (7.16")', shortLabel: '2-Col', width: 7.16, height: 4.5 },
]

interface DimensionPresetsProps {
  config: PlotConfig
  updateMany: (partial: Partial<PlotConfig>) => void
}

function isPresetActive(config: PlotConfig, preset: Preset): boolean {
  return (
    Math.abs(config.width_inches - preset.width) < 0.01 &&
    Math.abs(config.height_inches - preset.height) < 0.01
  )
}

export default function DimensionPresets({ config, updateMany }: DimensionPresetsProps) {
  const anyActive = PRESETS.some(p => isPresetActive(config, p))

  return (
    <div className="flex gap-1.5 flex-wrap">
      {PRESETS.map(preset => (
        <button
          key={preset.shortLabel}
          title={preset.label}
          onClick={() => updateMany({ width_inches: preset.width, height_inches: preset.height })}
          className={
            isPresetActive(config, preset)
              ? 'btn-toggle-active text-xs px-2.5 py-1 rounded'
              : 'btn-toggle-inactive text-xs px-2.5 py-1 rounded'
          }
        >
          {preset.shortLabel}
        </button>
      ))}
      <button
        title="Custom dimensions"
        onClick={() => {/* just deactivate preset by tweaking */}}
        className={
          !anyActive
            ? 'btn-toggle-active text-xs px-2.5 py-1 rounded'
            : 'btn-toggle-inactive text-xs px-2.5 py-1 rounded'
        }
      >
        Custom
      </button>
    </div>
  )
}
