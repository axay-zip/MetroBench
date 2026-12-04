import React, { useEffect, useState } from 'react';
import { Download, FileUp, RotateCw, Trash2 } from 'lucide-react';
import { PDFDocument, degrees } from 'pdf-lib';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { triggerDownload } from '../../lib/utils/fileDetect';

interface PageState {
  origIndex: number;
  rotation: number;
  deleted: boolean;
}

export const PdfRotateTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageState[]>([]);

  const loadPdf = async (f: File) => {
    setFile(f);
    const doc = await PDFDocument.load(await f.arrayBuffer());
    setPages(
      Array.from({ length: doc.getPageCount() }, (_, i) => ({
        origIndex: i,
        rotation: 0,
        deleted: false,
      }))
    );
  };

  useEffect(() => {
    if (pendingFile) {
      loadPdf(pendingFile);
      clearPendingFile();
    }
  }, [pendingFile]);

  const exportPdf = async () => {
    if (!file) return;
    const src = await PDFDocument.load(await file.arrayBuffer());
    const out = await PDFDocument.create();
    const active = pages.filter((p) => !p.deleted);
    const copied = await out.copyPages(
      src,
      active.map((p) => p.origIndex)
    );
    copied.forEach((p, idx) => {
      const existing = p.getRotation().angle;
      p.setRotation(degrees((existing + active[idx].rotation) % 360));
      out.addPage(p);
    });
    const bytes = await out.save();
    triggerDownload(new Blob([bytes.slice().buffer], { type: 'application/pdf' }), `edited-${file.name}`);
  };

  return (
    <ToolShell
      toolId="pdf-rotate"
      actions={
        file ? (
          <button
            onClick={exportPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Export PDF ({pages.filter((p) => !p.deleted).length} pages)
          </button>
        ) : null
      }
    >
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center hover:border-[var(--accent-primary)]">
          <FileUp className="h-6 w-6 text-[var(--text-muted)] mb-2" />
          <span className="text-xs font-semibold">Select PDF to rotate or remove pages</span>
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

        {pages.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {pages.map((p, idx) => (
              <div
                key={p.origIndex}
                className={`rounded-xl border p-3 text-center space-y-2 ${
                  p.deleted
                    ? 'border-rose-500/30 bg-rose-500/5 opacity-55'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="font-mono-code text-xs font-bold">Page {p.origIndex + 1}</div>
                <div className="font-mono-code text-[11px] text-[var(--text-muted)]">
                  +{p.rotation}°
                </div>
                <div className="flex justify-center gap-1.5">
                  <button
                    onClick={() =>
                      setPages((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, rotation: (item.rotation + 90) % 360 } : item
                        )
                      )
                    }
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
                    title="Rotate 90°"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      setPages((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, deleted: !item.deleted } : item
                        )
                      )
                    }
                    className={`rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 ${
                      p.deleted ? 'text-emerald-500' : 'text-rose-500'
                    }`}
                    title={p.deleted ? 'Restore page' : 'Delete page'}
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
