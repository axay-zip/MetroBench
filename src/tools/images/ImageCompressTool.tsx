import React, { useEffect, useState } from 'react';
import { Download, FileUp, Trash2 } from 'lucide-react';
import { zipSync } from 'fflate';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { formatBytes, triggerDownload } from '../../lib/utils/fileDetect';

interface ProcessedImage {
  name: string;
  origSize: number;
  outSize: number;
  width: number;
  height: number;
  blob: Blob;
  previewUrl: string;
}

export const ImageCompressTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [quality, setQuality] = useState(0.82);
  const [maxWidth, setMaxWidth] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ProcessedImage[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (pendingFile) {
      setFiles([pendingFile]);
      clearPendingFile();
    }
  }, [pendingFile]);

  useEffect(() => {
    if (files.length === 0) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setBusy(true);
    Promise.all(files.map((f) => processOne(f, format, quality, maxWidth)))
      .then((res) => {
        if (!cancelled) setResults(res);
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [files, format, quality, maxWidth]);

  useEffect(() => {
    return () => {
      results.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, [results]);

  const processOne = (
    file: File,
    mime: string,
    q: number,
    capW: number
  ): Promise<ProcessedImage> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.naturalWidth || 800;
        let h = img.naturalHeight || 600;
        if (capW > 0 && w > capW) {
          h = Math.round((h * capW) / w);
          w = capW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        if (mime === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            if (!blob) return reject(new Error('Encoding failed'));
            const ext = mime === 'image/webp' ? 'webp' : mime === 'image/jpeg' ? 'jpg' : 'png';
            const base = file.name.replace(/\.[^.]+$/, '');
            resolve({
              name: `${base}.${ext}`,
              origSize: file.size,
              outSize: blob.size,
              width: w,
              height: h,
              blob,
              previewUrl: URL.createObjectURL(blob),
            });
          },
          mime,
          q
        );
      };
      img.onerror = () => reject(new Error(`Failed to decode ${file.name}`));
      img.src = url;
    });

  const downloadAllZip = async () => {
    const map: Record<string, Uint8Array> = {};
    for (const r of results) {
      map[r.name] = new Uint8Array(await r.blob.arrayBuffer());
    }
    const zipped = zipSync(map, { level: 0 });
    triggerDownload(new Blob([zipped.slice().buffer], { type: 'application/zip' }), 'compressed-images.zip');
  };

  return (
    <ToolShell
      toolId="image-compress"
      actions={
        results.length > 1 ? (
          <button
            onClick={downloadAllZip}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Download All ({results.length}) ZIP
          </button>
        ) : null
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center hover:border-[var(--accent-primary)]">
            <FileUp className="h-6 w-6 text-[var(--text-muted)] mb-2" />
            <span className="text-xs font-semibold">Add PNG, JPEG, WebP, or SVG</span>
            <span className="text-[11px] text-[var(--text-muted)] mt-1">Batch supported · 100% local</span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const list = Array.from(e.target.files || []);
                if (list.length) setFiles((prev) => [...prev, ...list]);
              }}
            />
          </label>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">
                Output Format
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
              >
                <option value="image/webp">WebP (Smallest · Recommended)</option>
                <option value="image/jpeg">JPEG (Universal)</option>
                <option value="image/png">PNG (Lossless)</option>
              </select>
            </div>

            {format !== 'image/png' && (
              <div>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-[var(--text-secondary)]">Quality</span>
                  <span className="font-mono-code">{Math.round(quality * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.02}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            )}

            <div>
              <label className="block font-medium text-[var(--text-secondary)] mb-1">
                Max Width (0 = original)
              </label>
              <input
                type="number"
                min={0}
                value={maxWidth}
                onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code"
              />
            </div>

            {files.length > 0 && (
              <button
                onClick={() => setFiles([])}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] py-2 text-xs text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear Queue
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          {busy && <div className="text-xs text-[var(--text-muted)] mb-2">Compressing in canvas...</div>}
          {results.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-[var(--text-muted)]">
              Select or drop images on the left to compress and convert locally.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {results.map((r, i) => {
                const saved = Math.round(((r.origSize - r.outSize) / Math.max(1, r.origSize)) * 100);
                return (
                  <div
                    key={i}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 space-y-2.5"
                  >
                    <img
                      src={r.previewUrl}
                      alt={r.name}
                      className="h-36 w-full rounded-lg object-contain bg-black/5 dark:bg-black/30"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{r.name}</div>
                        <div className="text-[11px] font-mono-code text-[var(--text-muted)]">
                          {r.width}×{r.height} · {formatBytes(r.origSize)} → {formatBytes(r.outSize)}{' '}
                          <span className={saved >= 0 ? 'text-emerald-500' : 'text-amber-500'}>
                            ({saved >= 0 ? `-${saved}%` : `+${Math.abs(saved)}%`})
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => triggerDownload(r.blob, r.name)}
                        className="shrink-0 rounded-lg bg-[var(--accent-primary)] p-2 text-white"
                        title="Download"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
};
