import { useState, useCallback } from 'react';
import { PlotConfig, DEFAULT_CONFIG } from '../types/plot';

export interface UsePlotConfigReturn {
  config: PlotConfig;
  update: <K extends keyof PlotConfig>(key: K, value: PlotConfig[K]) => void;
  updateMany: (partial: Partial<PlotConfig>) => void;
  reset: () => void;
  widthPx: number;
  heightPx: number;
}

export function usePlotConfig(): UsePlotConfigReturn {
  const [config, setConfig] = useState<PlotConfig>(DEFAULT_CONFIG);

  const update = useCallback(<K extends keyof PlotConfig>(key: K, value: PlotConfig[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  }, []);

  const updateMany = useCallback((partial: Partial<PlotConfig>) => {
    setConfig(prev => ({ ...prev, ...partial }));
  }, []);

  const reset = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
  }, []);

  const widthPx = Math.round(config.width_inches * config.dpi);
  const heightPx = Math.round(config.height_inches * config.dpi);

  return { config, update, updateMany, reset, widthPx, heightPx };
}
