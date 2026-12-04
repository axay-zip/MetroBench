import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Download, FileUp, Trash2 } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { formatBytes, triggerDownload } from '../../lib/utils/fileDetect';

interface PdfItem {
  file: File;
  pages: number;
}

export const PdfMergeTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [items, setItems] = useState<PdfItem[]>([]);
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState('');

  const addFiles = async (files: File[]) => {
    setError('');
    const next: PdfItem[] = [];
    for (const f of files) {
      try {
        const doc = await PDFDocument.load(await f.arrayBuffer());
        next.push({ file: f, pages: doc.getPageCount() });
      } catch {
        setError(`Failed to parse "${f.name}" as a valid PDF.`);
      }
    }
    setItems((prev) => [...prev, ...next]);
  };

  useEffect(() => {
    if (pendingFile) {
      addFiles([pendingFile]);
      clearPendingFile();
    }
  }, [pendingFile]);

  const move = (idx: number, dir: -1 | 1) => {
    setItems((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const mergeAll = async () => {
    if (items.length < 1) return;
    setMerging(true);
    setError('');
    try {
      const merged = await PDFDocument.create();
      for (const item of items) {
        const src = await PDFDocument.load(await item.file.arrayBuffer());
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const bytes = await merged.save();
      triggerDownload(new Blob([bytes.slice().buffer], { type: 'application/pdf' }), 'merged-document.pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'PDF merge failed');
    } finally {
      setMerging(false);
    }
  };

  const totalPages = items.reduce((acc, i) => acc + i.pages, 0);

  return (
    <ToolShell
      toolId="pdf-merge"
      actions={
        items.length > 0 ? (
          <button
            onClick={mergeAll}
            disabled={merging}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {merging ? 'Merging...' : `Merge ${totalPages} Pages`}
          </button>
        ) : null
      }
    >
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center hover:border-[var(--accent-primary)]">
          <FileUp className="h-6 w-6 text-[var(--text-muted)] mb-2" />
          <span className="text-xs font-semibold">Add PDF files to merge</span>
          <span className="text-[11px] text-[var(--text-muted)] mt-1">
            Reorder below before merging · 100% client-side
          </span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              const list = Array.from(e.target.files || []);
              if (list.length) addFiles(list);
            }}
          />
        </label>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
            {error}
          </div>
        )}

        {items.length > 0 && (
          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={`${item.file.name}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--text-primary)] truncate">
                    {idx + 1}. {item.file.name}
                  </div>
                  <div className="text-[11px] font-mono-code text-[var(--text-muted)]">
                    {item.pages} pages · {formatBytes(item.file.size)}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 disabled:opacity-40"
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => move(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 disabled:opacity-40"
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-rose-500"
                    title="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ToolShell>
  );
};
