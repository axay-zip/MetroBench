import React, { useEffect, useState } from 'react';
import { Download, FileUp } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { zipSync } from 'fflate';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { triggerDownload } from '../../lib/utils/fileDetect';

function parsePageRanges(spec: string, maxPages: number): number[] {
  const result = new Set<number>();
  for (const part of spec.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const range = trimmed.match(/^(\d+)-(\d+)$/);
    if (range) {
      const start = Math.max(1, Number(range[1]));
      const end = Math.min(maxPages, Number(range[2]));
      for (let p = start; p <= end; p++) result.add(p - 1);
    } else if (/^\d+$/.test(trimmed)) {
      const p = Number(trimmed);
      if (p >= 1 && p <= maxPages) result.add(p - 1);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export const PdfSplitTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeSpec, setRangeSpec] = useState('1-2');
  const [status, setStatus] = useState('');

  const loadPdf = async (f: File) => {
    setFile(f);
    const doc = await PDFDocument.load(await f.arrayBuffer());
    const count = doc.getPageCount();
    setPageCount(count);
    setRangeSpec(count > 1 ? `1-${Math.min(2, count)}` : '1');
    setStatus(`Loaded "${f.name}" (${count} pages)`);
  };

  useEffect(() => {
    if (pendingFile) {
      loadPdf(pendingFile);
      clearPendingFile();
    }
  }, [pendingFile]);

  const extractSelected = async () => {
    if (!file) return;
    const src = await PDFDocument.load(await file.arrayBuffer());
    const indices = parsePageRanges(rangeSpec, pageCount);
    if (indices.length === 0) {
      setStatus('No valid pages matched that range.');
      return;
    }
    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, indices);
    pages.forEach((p) => out.addPage(p));
    const bytes = await out.save();
    triggerDownload(new Blob([bytes.slice().buffer], { type: 'application/pdf' }), `extracted-${file.name}`);
    setStatus(`Exported ${indices.length} page(s).`);
  };

  const burstAllZip = async () => {
    if (!file) return;
    const src = await PDFDocument.load(await file.arrayBuffer());
    const zipEntries: Record<string, Uint8Array> = {};
    for (let i = 0; i < pageCount; i++) {
      const single = await PDFDocument.create();
      const [page] = await single.copyPages(src, [i]);
      single.addPage(page);
      zipEntries[`page-${String(i + 1).padStart(3, '0')}.pdf`] = await single.save();
    }
    const zipped = zipSync(zipEntries, { level: 0 });
    triggerDownload(new Blob([zipped.slice().buffer], { type: 'application/zip' }), `${file.name.replace(/\.pdf$/i, '')}-pages.zip`);
    setStatus(`Bundled ${pageCount} single-page PDFs into ZIP.`);
  };

  return (
    <ToolShell toolId="pdf-split">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center hover:border-[var(--accent-primary)]">
          <FileUp className="h-6 w-6 text-[var(--text-muted)] mb-2" />
          <span className="text-xs font-semibold">Select a PDF to split</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadPdf(f);
            }}
          />
        </label>

        {file && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-3">
              <div className="text-xs font-bold">Extract Specific Pages (1–{pageCount})</div>
              <input
                value={rangeSpec}
                onChange={(e) => setRangeSpec(e.target.value)}
                placeholder="e.g. 1-3, 5, 8-10"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-code text-xs"
              />
              <button
                onClick={extractSelected}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Export Selected Pages
              </button>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-3">
              <div className="text-xs font-bold">Burst Every Page</div>
              <p className="text-xs text-[var(--text-secondary)]">
                Split all {pageCount} pages into individual PDF files packed in a single ZIP archive.
              </p>
              <button
                onClick={burstAllZip}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" /> Download All Pages (.zip)
              </button>
            </div>
          </div>
        )}

        {status && <div className="text-xs font-mono-code text-emerald-600 dark:text-emerald-300">{status}</div>}
      </div>
    </ToolShell>
  );
};
