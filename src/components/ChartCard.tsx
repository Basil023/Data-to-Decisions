import React, { useRef, useState } from 'react';
import { Download, Maximize2, X } from 'lucide-react';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  actionSlot?: React.ReactNode;
  children: React.ReactNode;
  exportFilename?: string;
  allowFullscreen?: boolean;
  allowPngExport?: boolean;
  className?: string;
}

function downloadSvgAsPng(container: HTMLElement | null, filename: string) {
  if (!container) return;
  const svg = container.querySelector('svg');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  const width = Math.max(rect.width, 600);
  const height = Math.max(rect.height, 360);
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svg);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    const scale = 2;
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${filename}.png`;
      link.href = pngUrl;
      link.click();
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  actionSlot,
  children,
  exportFilename = 'chart',
  allowFullscreen = true,
  allowPngExport = true,
  className = '',
}) => {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  return (
    <>
      <section className={`bg-white border border-[#E2E8F0] rounded-lg p-5 ${className}`}>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[#111827] leading-snug">{title}</h3>
            {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {actionSlot}
            {allowPngExport && (
              <button
                type="button"
                onClick={() => downloadSvgAsPng(bodyRef.current, exportFilename)}
                title="Download chart image (PNG)"
                aria-label="Download chart image"
                className="p-1.5 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}
            {allowFullscreen && (
              <button
                type="button"
                onClick={() => setFullscreen(true)}
                title="Open chart in fullscreen"
                aria-label="Open chart in fullscreen"
                className="p-1.5 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
        <div ref={bodyRef} className="w-full">
          {children}
        </div>
      </section>

      {fullscreen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F172A]/70 flex items-center justify-center p-6"
          onClick={() => setFullscreen(false)}
        >
          <div
            className="bg-white border border-[#E2E8F0] rounded-lg w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
              <div>
                <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
                {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label="Close fullscreen"
                className="p-1.5 text-[#64748B] hover:text-[#111827] hover:bg-[#F1F5F9] rounded transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 flex-1 overflow-auto min-h-[480px]">{children}</div>
          </div>
        </div>
      )}
    </>
  );
};
