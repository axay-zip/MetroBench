import React, { useEffect, useState } from 'react';
import { Download, FileUp, Trash2 } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { formatBytes, triggerDownload } from '../../lib/utils/fileDetect';

export const ImagesToPdfTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('a4');
  const [margin, setMargin] = useState(24);

  useEffect(() => {
    if (pendingFile) {
      setFiles([pendingFile]);
      clearPendingFile();
    }
  }, [pendingFile]);

  const toPngBytes = (file: File): Promise<Uint8Array> =>
    new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas error'));
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(async (b) => {
          if (!b) return reject(new Error('Blob error'));
          resolve(new Uint8Array(await b.arrayBuffer()));
        }, 'image/png');
      };
      img.onerror = () => reject(new Error('Image decode failed'));
      img.src = url;
    });

  const buildPdf = async () => {
    if (files.length === 0) return;
    const doc = await PDFDocument.create();
    for (const f of files) {
      const bytes = new Uint8Array(await f.arrayBuffer());
      const embedded =
        f.type === 'image/jpeg'
          ? await doc.embedJpg(bytes)
          : f.type === 'image/png'
            ? await doc.embedPng(bytes)
            : await doc.embedPng(await toPngBytes(f));

      const dims = embedded.scale(1);
      let pw = dims.width + margin * 2;
      let ph = dims.height + margin * 2;
      if (pageSize === 'a4') {
        pw = 595.28;
        ph = 841.89;
      } else if (pageSize === 'letter') {
        pw = 612;
        ph = 792;
      }

      const page = doc.addPage([pw, ph]);
      const maxW = Math.max(20, pw - margin * 2);
      const maxH = Math.max(20, ph - margin * 2);
      const scale = Math.min(maxW / dims.width, maxH / dims.height, 1);
      const dw = dims.width * scale;
      const dh = dims.height * scale;
      page.drawImage(embedded, {
        x: (pw - dw) / 2,
        y: (ph - dh) / 2,
        width: dw,
        height: dh,
      });
    }
    const out = await doc.save();
    triggerDownload(new Blob([out.slice().buffer], { type: 'application/pdf' }), 'images-bundle.pdf');
  };

  return (
    <ToolShell
      toolId="images-to-pdf"
      actions={
        files.length > 0 ? (
          <button
            onClick={buildPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Build PDF ({files.length} pages)
          </button>
        ) : null
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4 text-xs">
          <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center hover:border-[var(--accent-primary)]">
            <FileUp className="h-6 w-6 text-[var(--text-muted)] mb-2" />
            <span className="font-semibold">Add PNG, JPEG, or WebP</span>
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

          <div>
            <label className="block font-medium text-[var(--text-secondary)] mb-1">Page Size</label>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as typeof pageSize)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2"
            >
              <option value="a4">A4 (595 × 842 pt)</option>
              <option value="letter">US Letter (612 × 792 pt)</option>
              <option value="fit">Fit to Each Image</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Margin</span>
              <span className="font-mono-code">{margin} pt</span>
            </div>
            <input
              type="range"
              min={0}
              max={72}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          {files.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[var(--text-muted)]">
              Add images to assemble a PDF locally.
            </div>
          ) : (
            <div className="space-y-2">
              {files.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs"
                >
                  <span className="truncate font-medium">
                    Page {idx + 1}: {f.name} ({formatBytes(f.size)})
                  </span>
                  <button
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-500 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
};
