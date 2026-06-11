import { useState } from 'react'
import { usePlotConfig } from './hooks/usePlotConfig'
import { useRenderPlot } from './hooks/useRenderPlot'
import Header from './components/Header'
import ControlsSidebar from './components/ControlsSidebar'
import CanvasPanel from './components/CanvasPanel'
import CodeOutput from './components/CodeOutput'
import ImportCodeModal from './components/ImportCodeModal'
import { PlotConfig } from './types/plot'

export default function App() {
  const { config, update, updateMany, reset } = usePlotConfig()
  const { imageData, widthPx, heightPx, renderMs, loading, error, triggerRender } = useRenderPlot(config)
  const [importModalOpen, setImportModalOpen] = useState(false)

  const handleApplyImportedConfig = (partial: Partial<PlotConfig>) => {
    updateMany(partial)
    // Also trigger directly with the merged config so the render fires
    // even if the React effect cycle hasn't processed the state update yet.
    triggerRender({ ...config, ...partial })
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-brand-sidebar">
      <Header
        onReset={reset}
        onImportCode={() => setImportModalOpen(true)}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar: controls */}
        <aside className="w-80 flex-shrink-0 overflow-y-auto bg-brand-sidebar border-r border-brand-border">
          <ControlsSidebar config={config} update={update} updateMany={updateMany} />
        </aside>

        {/* Center: canvas preview */}
        <main className="flex-1 overflow-hidden flex flex-col bg-[#0e0e0e]">
          <CanvasPanel
            imageData={imageData}
            widthPx={widthPx}
            heightPx={heightPx}
            config={config}
            renderMs={renderMs}
            loading={loading}
            error={error}
            onUpdateConfig={updateMany}
          />
        </main>

        {/* Right panel: code output */}
        <aside className="w-96 flex-shrink-0 overflow-y-auto bg-brand-sidebar border-l border-brand-border">
          <CodeOutput config={config} />
        </aside>
      </div>

      <ImportCodeModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onApplyConfig={handleApplyImportedConfig}
      />
    </div>
  )
}
