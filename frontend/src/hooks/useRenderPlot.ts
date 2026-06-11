import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { PlotConfig, RenderResponse } from '../types/plot';

const DEBOUNCE_MS = 300;

export interface UseRenderPlotReturn {
  imageData: string | null;
  widthPx: number;
  heightPx: number;
  renderMs: number | null;
  loading: boolean;
  error: string | null;
  triggerRender: (config: PlotConfig) => void;
}

export function useRenderPlot(config: PlotConfig): UseRenderPlotReturn {
  const [imageData, setImageData] = useState<string | null>(null);
  const [widthPx, setWidthPx] = useState<number>(525);
  const [heightPx, setHeightPx] = useState<number>(525);
  const [renderMs, setRenderMs] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const doRender = useCallback(async (cfg: PlotConfig) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    abortRef.current = new AbortController();

    try {
      const resp = await axios.post<RenderResponse>('/api/render', cfg, {
        signal: abortRef.current.signal,
      });
      setImageData(resp.data.image);
      setWidthPx(resp.data.width_px);
      setHeightPx(resp.data.height_px);
      setRenderMs(resp.data.render_ms);
      setError(null);
    } catch (err) {
      if (axios.isCancel(err)) return;
      const msg = axios.isAxiosError(err)
        ? (err.response?.data?.detail ?? err.message)
        : 'Render failed';
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setLoading(false);
    }
  }, []);

  const triggerRender = useCallback((cfg: PlotConfig) => {
    setLoading(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doRender(cfg), DEBOUNCE_MS);
  }, [doRender]);

  // Trigger render whenever config changes
  useEffect(() => {
    triggerRender(config);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [config, triggerRender]);

  return { imageData, widthPx, heightPx, renderMs, loading, error, triggerRender };
}
