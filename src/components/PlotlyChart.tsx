import React, { useEffect, useRef, useState } from 'react';
import Plotly from 'plotly.js-dist-min';
import type { Config, Data, Layout } from 'plotly.js';
import { Download, Maximize2, X } from 'lucide-react';

export interface PlotlyChartProps {
  data: Data[];
  layout?: Partial<Layout>;
  config?: Partial<Config>;
  height?: number;
  className?: string;
  exportFilename?: string;
  showControls?: boolean;
  title?: string;
  subtitle?: string;
  onPointClick?: (point: { x?: unknown; y?: unknown; label?: string; customdata?: unknown; curveNumber?: number; pointNumber?: number }) => void;
}

const DEFAULT_LAYOUT: Partial<Layout> = {
  paper_bgcolor: '#FFFFFF',
  plot_bgcolor: '#FFFFFF',
  font: {
    family: 'Manrope, -apple-system, BlinkMacSystemFont, sans-serif',
    color: '#111827',
    size: 12,
  },
  margin: { l: 56, r: 24, t: 28, b: 48 },
  hoverlabel: {
    bgcolor: '#111827',
    bordercolor: '#111827',
    font: { family: 'Manrope, sans-serif', size: 12, color: '#FFFFFF' },
  },
  colorway: ['#0F766E', '#2563EB', '#E9A23B', '#E76F51', '#475569', '#0D9488', '#6366F1'],
};

export const PlotlyChart: React.FC<PlotlyChartProps> = ({
  data,
  layout,
  config,
  height = 340,
  className = '',
  exportFilename = 'chart',
  showControls = false,
  title,
  subtitle,
  onPointClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fullContainerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const mergedLayout = React.useMemo<Partial<Layout>>(
    () => ({
      ...DEFAULT_LAYOUT,
      ...layout,
      font: { ...DEFAULT_LAYOUT.font, ...layout?.font },
      margin: { ...DEFAULT_LAYOUT.margin, ...layout?.margin },
      autosize: true,
    }),
    [layout]
  );

  const mergedConfig = React.useMemo<Partial<Config>>(
    () => ({
      responsive: true,
      displaylogo: false,
      modeBarButtonsToRemove: ['lasso2d', 'select2d', 'autoScale2d'] as Config['modeBarButtonsToRemove'],
      ...config,
    }),
    [config]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let disposed = false;
    Plotly.react(el, data, { ...mergedLayout, height }, mergedConfig).then(() => {
      if (disposed || !el) return;
      const plotEl = el as HTMLDivElement & {
        on?: (event: string, handler: (ev: { points?: Array<Record<string, unknown>> }) => void) => void;
        removeAllListeners?: (event: string) => void;
      };
      if (plotEl.removeAllListeners) {
        plotEl.removeAllListeners('plotly_click');
      }
      if (onPointClick && plotEl.on) {
        plotEl.on('plotly_click', (eventData) => {
          const pt = eventData?.points?.[0];
          if (pt) {
            onPointClick({
              x: pt.x,
              y: pt.y,
              label: typeof pt.label === 'string' ? pt.label : undefined,
              customdata: pt.customdata,
              curveNumber: typeof pt.curveNumber === 'number' ? pt.curveNumber : undefined,
              pointNumber: typeof pt.pointNumber === 'number' ? pt.pointNumber : undefined,
            });
          }
        });
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      if (!disposed && el) {
        try {
          Plotly.Plots.resize(el);
        } catch {
          // ignore resize during unmount
        }
      }
    });
    resizeObserver.observe(el);

    return () => {
      disposed = true;
      resizeObserver.disconnect();
    };
  }, [data, mergedLayout, mergedConfig, height, onPointClick]);

  useEffect(() => {
    return () => {
      if (containerRef.current) {
        try {
          Plotly.purge(containerRef.current);
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const el = fullContainerRef.current;
    if (!el) return;
    Plotly.react(el, data, { ...mergedLayout, height: Math.max(520, window.innerHeight - 160) }, mergedConfig);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      try {
        Plotly.purge(el);
      } catch {
        // ignore
      }
    };
  }, [isFullscreen, data, mergedLayout, mergedConfig]);

  const handleExportPng = () => {
    const target = isFullscreen ? fullContainerRef.current : containerRef.current;
    if (!target) return;
    Plotly.downloadImage(target, {
      format: 'png',
      filename: exportFilename,
      width: 1200,
      height: 700,
      scale: 2,
    });
  };

  return (
    <div className={`relative ${className}`}>
      {(title || showControls) && (
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="min-w-0">
            {title && <h3 className="text-sm font-semibold text-[#111827] leading-snug">{title}</h3>}
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          {showControls && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleExportPng}
                title="Download chart as PNG"
                aria-label="Download chart as PNG"
                className="p-1.5 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                title="Expand chart to fullscreen"
                aria-label="Expand chart to fullscreen"
                className="p-1.5 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      <div ref={containerRef} className="w-full" style={{ minHeight: `${height}px` }} />

      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/70 flex items-center justify-center p-6"
          onClick={() => setIsFullscreen(false)}
        >
          <div
            className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">{title ?? 'Expanded Visualization'}</h3>
                {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111827] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export PNG
                </button>
                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  aria-label="Close fullscreen chart"
                  className="p-1.5 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded-md transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-6 flex-1 overflow-auto">
              <div ref={fullContainerRef} className="w-full" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
