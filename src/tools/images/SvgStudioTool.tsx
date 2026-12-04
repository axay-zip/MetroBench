import React, { useMemo, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { triggerDownload } from '../../lib/utils/fileDetect';

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <!-- MetroBench Badge -->
  <rect x="8" y="8" width="104" height="104" fill="#0078d7" />
  <circle cx="60" cy="60" r="28" fill="#107c10" />
  <circle cx="60" cy="60" r="10" fill="#ffffff" />
</svg>`;

export const SvgStudioTool: React.FC = () => {
  const [svg, setSvg] = useState(SAMPLE_SVG);
  const [scale, setScale] = useState(2);

  const minified = useMemo(
    () =>
      svg
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\s+/g, ' ')
        .replace(/>\s+</g, '><')
        .trim(),
    [svg]
  );

  const dataUrl = useMemo(() => {
    try {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(minified)}`;
    } catch {
      return '';
    }
  }, [minified]);

  const exportPng = () => {
    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      const w = (img.naturalWidth || 256) * scale;
      const h = (img.naturalHeight || 256) * scale;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => {
        if (blob) triggerDownload(blob, `vector-${scale}x.png`);
      }, 'image/png');
    };
    img.src = dataUrl;
  };

  return (
    <ToolShell
      toolId="svg-studio"
      actions={
        <>
          <select
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs"
          >
            <option value={1}>1× PNG</option>
            <option value={2}>2× PNG</option>
            <option value={4}>4× PNG</option>
          </select>
          <button
            onClick={exportPng}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Rasterize PNG
          </button>
          <button
            onClick={() => navigator.clipboard.writeText(minified)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium"
          >
            <Copy className="h-3.5 w-3.5" /> Copy Minified
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
          <div className="flex justify-between text-xs text-[var(--text-muted)]">
            <span>SVG Source ({svg.length} B)</span>
            <span className="text-emerald-500">Minified: {minified.length} B</span>
          </div>
          <textarea
            value={svg}
            onChange={(e) => setSvg(e.target.value)}
            rows={12}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs outline-none focus:border-[var(--accent-primary)]"
          />
        </div>
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex items-center justify-center min-h-[300px]">
          {dataUrl ? (
            <img src={dataUrl} alt="SVG Preview" className="max-h-72 max-w-full object-contain" />
          ) : (
            <span className="text-xs text-[var(--text-muted)]">Invalid SVG</span>
          )}
        </div>
      </div>
    </ToolShell>
  );
};
