import { usePlotConfig } from './hooks/usePlotConfig'
import { useRenderPlot } from './hooks/useRenderPlot'
import Header from './components/Header'
import ControlsSidebar from './components/ControlsSidebar'
import CanvasPanel from './components/CanvasPanel'
import CodeOutput from './components/CodeOutput'

export default function App() {
  const { config, update, updateMany, reset, widthPx, heightPx } = usePlotConfig()
  const { imageData, renderMs, loading, error } = useRenderPlot(config)

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-brand-sidebar">
      <Header onReset={reset} />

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
            widthIn={config.width_inches}
            heightIn={config.height_inches}
            dpi={config.dpi}
            renderMs={renderMs}
            loading={loading}
            error={error}
          />
        </main>

        {/* Right panel: code output */}
        <aside className="w-96 flex-shrink-0 overflow-y-auto bg-brand-sidebar border-l border-brand-border">
          <CodeOutput config={config} />
        </aside>
      </div>
    </div>
  )
}
