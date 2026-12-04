import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileArchive,
  FileUp,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { zipSync } from 'fflate';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { formatBytes, triggerDownload } from '../../lib/utils/fileDetect';
import {
  ZIP_LIMITS,
  createSyntheticTestZipBomb,
  safeUnzipInspect,
  sanitizeZipEntryName,
  type SafeUnzipResult,
} from '../../lib/utils/safeZip';

export const ZipStudioTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [packFiles, setPackFiles] = useState<File[]>([]);
  const [packError, setPackError] = useState('');
  const [unpackResult, setUnpackResult] = useState<SafeUnzipResult | null>(null);
  const [inspecting, setInspecting] = useState(false);

  const inspectZipBytes = async (bytes: Uint8Array, name: string) => {
    setInspecting(true);
    try {
      const res = await safeUnzipInspect(bytes, name);
      setUnpackResult(res);
    } finally {
      setInspecting(false);
    }
  };

  const inspectZipFile = async (f: File) => {
    if (f.size > ZIP_LIMITS.maxArchiveBytes) {
      setUnpackResult({
        ok: false,
        archiveName: f.name,
        archiveSize: f.size,
        totalEntries: 0,
        totalUncompressedBytes: 0,
        overallRatio: 0,
        entries: [],
        warnings: [],
        blockedRule: 'archive-size',
        blockedReason: `Archive "${f.name}" (${formatBytes(f.size)}) exceeds the ${formatBytes(ZIP_LIMITS.maxArchiveBytes)} input limit before reading into RAM.`,
      });
      return;
    }
    const data = new Uint8Array(await f.arrayBuffer());
    await inspectZipBytes(data, f.name);
  };

  const handleAddPackFiles = (incoming: File[]) => {
    setPackError('');
    setPackFiles((prev) => {
      const combined = [...prev];
      let totalSize = prev.reduce((s, f) => s + f.size, 0);

      for (const f of incoming) {
        if (combined.length >= ZIP_LIMITS.maxEntryCount) {
          setPackError(`Reached max limit of ${ZIP_LIMITS.maxEntryCount} files per archive.`);
          break;
        }
        if (f.size > ZIP_LIMITS.maxSingleEntryBytes) {
          setPackError(
            `Skipped "${f.name}" (${formatBytes(f.size)}): exceeds ${formatBytes(ZIP_LIMITS.maxSingleEntryBytes)} per-file limit.`
          );
          continue;
        }
        if (totalSize + f.size > ZIP_LIMITS.maxTotalUncompressedBytes) {
          setPackError(
            `Stopped adding files: total input size would exceed ${formatBytes(ZIP_LIMITS.maxTotalUncompressedBytes)} limit.`
          );
          break;
        }
        combined.push(f);
        totalSize += f.size;
      }
      return combined;
    });
  };

  useEffect(() => {
    if (pendingFile) {
      if (pendingFile.name.toLowerCase().endsWith('.zip')) inspectZipFile(pendingFile);
      else handleAddPackFiles([pendingFile]);
      clearPendingFile();
    }
  }, [pendingFile]);

  const buildZip = async () => {
    if (packFiles.length === 0) return;
    setPackError('');
    const entries: Record<string, Uint8Array> = {};
    const usedNames = new Set<string>();

    for (const f of packFiles) {
      const { safeName } = sanitizeZipEntryName(f.name);
      let unique = safeName;
      let suffix = 1;
      while (usedNames.has(unique)) {
        const dot = safeName.lastIndexOf('.');
        unique =
          dot > 0
            ? `${safeName.slice(0, dot)} (${suffix})${safeName.slice(dot)}`
            : `${safeName} (${suffix})`;
        suffix += 1;
      }
      usedNames.add(unique);
      entries[unique] = new Uint8Array(await f.arrayBuffer());
    }

    const zipped = zipSync(entries, { level: 6 });
    triggerDownload(
      new Blob([zipped.slice().buffer], { type: 'application/zip' }),
      'metrobench-bundle.zip'
    );
  };

  const runZipBombSelfTest = async () => {
    const bombBytes = createSyntheticTestZipBomb();
    await inspectZipBytes(bombBytes, 'synthetic-zip-bomb-test.zip');
  };

  const totalPackBytes = packFiles.reduce((sum, f) => sum + f.size, 0);
  const packSizePct = Math.min(
    100,
    Math.round((totalPackBytes / ZIP_LIMITS.maxTotalUncompressedBytes) * 100)
  );

  return (
    <ToolShell
      toolId="zip-studio"
      actions={
        <button
          onClick={runZipBombSelfTest}
          className="min-h-[44px] inline-flex items-center gap-1.5 border border-[#8a5300] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[#8a5300] dark:text-[#fce100] hover:bg-[var(--accent-primary-soft)]"
          title="Generates a 2 MB zero-filled deflate payload (~2 KB compressed, ~1000:1 ratio) in RAM to verify Zip Bomb protection"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          Test Zip Bomb Guard
        </button>
      }
    >
      {/* Explicit Limits & Zip Bomb Protection Bar */}
      <div className="mb-4 rounded-2xl border border-emerald-500/30 bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>HARDENED ZIP LIMITS & STREAMING ZIP BOMB DEFENSE ACTIVE</span>
          </div>
          <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
            Zip Slip Path Sanitization · Non-Recursive
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <LimitBadge label="Max Archive Input" value={formatBytes(ZIP_LIMITS.maxArchiveBytes)} />
          <LimitBadge label="Max Entries" value={`${ZIP_LIMITS.maxEntryCount} files`} />
          <LimitBadge label="Max Single File" value={formatBytes(ZIP_LIMITS.maxSingleEntryBytes)} />
          <LimitBadge
            label="Max Total Extracted"
            value={formatBytes(ZIP_LIMITS.maxTotalUncompressedBytes)}
          />
          <LimitBadge
            label="Max Expansion Ratio"
            value={`${ZIP_LIMITS.maxCompressionRatio}:1`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Create ZIP */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Create ZIP Archive</h2>
            <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
              {packFiles.length}/{ZIP_LIMITS.maxEntryCount} files · {formatBytes(totalPackBytes)}/
              {formatBytes(ZIP_LIMITS.maxTotalUncompressedBytes)}
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div
              className="h-full bg-[var(--accent-primary)] transition-all"
              style={{ width: `${packSizePct}%` }}
            />
          </div>

          <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-5 text-center hover:border-[var(--accent-primary)]">
            <FileUp className="h-5 w-5 text-[var(--text-muted)] mb-1.5" />
            <span className="text-xs font-semibold">Add files to compress</span>
            <span className="text-[11px] text-[var(--text-muted)] mt-1">
              Up to {ZIP_LIMITS.maxEntryCount} files · {formatBytes(ZIP_LIMITS.maxSingleEntryBytes)} per file
            </span>
            <input
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                const list = Array.from(e.target.files || []);
                if (list.length) handleAddPackFiles(list);
                e.target.value = '';
              }}
            />
          </label>

          {packError && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{packError}</span>
            </div>
          )}

          {packFiles.length > 0 && (
            <>
              <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                {packFiles.map((f, i) => (
                  <div
                    key={`${f.name}-${i}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-subtle)] px-3 py-1.5"
                  >
                    <span className="truncate">{f.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-code text-[var(--text-muted)]">
                        {formatBytes(f.size)}
                      </span>
                      <button
                        onClick={() =>
                          setPackFiles((prev) => prev.filter((_, idx) => idx !== i))
                        }
                        className="text-rose-500 hover:opacity-80"
                        title="Remove file"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={buildZip}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Build & Download ZIP
                </button>
                <button
                  onClick={() => {
                    setPackFiles([]);
                    setPackError('');
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)]"
                >
                  Clear
                </button>
              </div>
            </>
          )}
        </div>

        {/* Inspect & Extract ZIP */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">Inspect & Extract ZIP</h2>
            {unpackResult && (
              <button
                onClick={() => setUnpackResult(null)}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Reset
              </button>
            )}
          </div>

          <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-5 text-center hover:border-[var(--accent-primary)]">
            <FileArchive className="h-5 w-5 text-[var(--text-muted)] mb-1.5" />
            <span className="text-xs font-semibold">Open a local .zip archive</span>
            <span className="text-[11px] text-[var(--text-muted)] mt-1">
              Stream-checked in 8 KB slices · Aborts instantly on ratio/size bombs
            </span>
            <input
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) inspectZipFile(f);
                e.target.value = '';
              }}
            />
          </label>

          {inspecting && (
            <div className="text-xs font-mono-code text-[var(--text-muted)]">
              Inspecting archive stream safely...
            </div>
          )}

          {unpackResult && !unpackResult.ok && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-600 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>ARCHIVE BLOCKED BY ZIP BOMB GUARD ({unpackResult.blockedRule})</span>
              </div>
              <p className="text-xs text-[var(--text-primary)]">{unpackResult.blockedReason}</p>
              <div className="font-mono-code text-[11px] text-[var(--text-secondary)]">
                Archive: {unpackResult.archiveName} ({formatBytes(unpackResult.archiveSize)}) ·
                Streamed before abort: {formatBytes(unpackResult.totalUncompressedBytes)}
              </div>
            </div>
          )}

          {unpackResult && unpackResult.ok && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs font-mono-code">
                <span className="truncate font-semibold">{unpackResult.archiveName}</span>
                <span className="text-[var(--text-secondary)]">
                  {unpackResult.totalEntries}/{ZIP_LIMITS.maxEntryCount} files ·{' '}
                  {formatBytes(unpackResult.totalUncompressedBytes)} (ratio{' '}
                  {unpackResult.overallRatio}:1)
                </span>
              </div>

              {unpackResult.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 space-y-1 text-xs text-amber-700 dark:text-amber-300">
                  {unpackResult.warnings.map((w, idx) => (
                    <div key={idx} className="flex items-start gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
                {unpackResult.entries.map((entry, idx) => (
                  <div
                    key={`${entry.name}-${idx}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-subtle)] px-3 py-1.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono-code">{entry.safeName}</div>
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-mono-code text-[var(--text-muted)]">
                        <span>
                          {formatBytes(entry.uncompressedSize)} ({entry.ratio}:1)
                        </span>
                        {entry.pathTraversalSanitized && (
                          <span className="text-amber-500">Zip-Slip sanitized</span>
                        )}
                        {entry.isNestedArchive && (
                          <span className="text-[#0078d7]">Nested archive</span>
                        )}
                        {entry.skippedReason && (
                          <span className="text-rose-500">{entry.skippedReason}</span>
                        )}
                      </div>
                    </div>
                    {entry.bytes && (
                      <button
                        onClick={() =>
                          triggerDownload(
                            new Blob([entry.bytes!.slice().buffer]),
                            entry.safeName.split('/').pop() || 'file'
                          )
                        }
                        className="shrink-0 text-[var(--accent-primary)] font-medium hover:underline"
                      >
                        Extract
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
};

const LimitBadge: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
    <div className="text-[10px] text-[var(--text-muted)]">{label}</div>
    <div className="font-mono-code text-xs font-bold text-[var(--text-primary)] mt-0.5">
      {value}
    </div>
  </div>
);
