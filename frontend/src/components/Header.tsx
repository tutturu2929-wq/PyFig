import { RotateCcw, FileCode } from 'lucide-react'

interface HeaderProps {
  onReset: () => void
  onImportCode: () => void
}

export default function Header({ onReset, onImportCode }: HeaderProps) {
  return (
    <header className="h-12 flex items-center justify-between px-5 border-b border-brand-border bg-brand-sidebar flex-shrink-0">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-brand-coral flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="1" y="1" width="5" height="12" rx="1" fill="white" opacity="0.9"/>
              <rect x="8" y="1" width="5" height="7" rx="1" fill="white" opacity="0.6"/>
              <rect x="8" y="10" width="5" height="3" rx="1" fill="white" opacity="0.4"/>
            </svg>
          </div>
          <span className="text-sm font-semibold text-brand-text tracking-tight">PyFig</span>
        </div>
        <span className="text-brand-border">|</span>
        <span className="text-xs text-brand-muted">Academic Figure Editor</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-brand-muted bg-brand-surface border border-brand-border px-2 py-0.5 rounded-full">
          v2.0
        </span>
        <button
          onClick={onImportCode}
          className="btn-ghost"
          title="Import Python code"
        >
          <FileCode size={12} />
          Import Code
        </button>
        <button
          onClick={onReset}
          className="btn-ghost"
          title="Reset to defaults"
        >
          <RotateCcw size={12} />
          Reset
        </button>
      </div>
    </header>
  )
}
