import React, { useEffect, useState } from 'react';
import { FileUp, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { computeHash } from '../../lib/pqc/pqcEngine';
import { formatBytes, inspectFileMagic, type DetectedFileInfo } from '../../lib/utils/fileDetect';

export const FileInspectorTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [info, setInfo] = useState<DetectedFileInfo | null>(null);
  const [sha384, setSha384] = useState('');
  const [sha3, setSha3] = useState('');

  const analyze = async (f: File) => {
    const detected = await inspectFileMagic(f);
    setInfo(detected);
    const bytes = new Uint8Array(await f.arrayBuffer());
    setSha384(computeHash(bytes, 'SHA-384'));
    setSha3(computeHash(bytes, 'SHA3-256'));
  };

  useEffect(() => {
    if (pendingFile) {
      analyze(pendingFile);
      clearPendingFile();
    }
  }, [pendingFile]);

  return (
    <ToolShell toolId="file-inspector">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5">
        <label className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center hover:border-[var(--accent-primary)]">
          <FileUp className="h-6 w-6 text-[var(--text-muted)] mb-2" />
          <span className="text-xs font-semibold">Inspect any local file</span>
          <span className="text-[11px] text-[var(--text-muted)] mt-1">
            Reads magic bytes, Shannon entropy & CNSA 2.0 digests offline
          </span>
          <input
            type="file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) analyze(f);
            }}
          />
        </label>

        {info && (
          <div className="space-y-4">
            {info.extensionMismatch ? (
              <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                Extension mismatch detected: magic bytes indicate {info.detectedType}.
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-[var(--accent-emerald-soft)] px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                File signature consistent with {info.detectedType}.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <div className="text-[var(--text-muted)]">Detected Signature</div>
                <div className="font-semibold mt-0.5">{info.detectedType}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <div className="text-[var(--text-muted)]">Exact Size</div>
                <div className="font-mono-code font-semibold mt-0.5">
                  {formatBytes(info.size)} ({info.size.toLocaleString()} B)
                </div>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <div className="text-[var(--text-muted)]">Shannon Entropy</div>
                <div className="font-mono-code font-semibold mt-0.5">{info.entropy} / 8.000 b/B</div>
              </div>
            </div>

            <div className="space-y-2 font-mono-code text-[11px]">
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <div className="text-[var(--text-muted)] mb-1">FIRST 16 MAGIC BYTES (HEX)</div>
                <div>{info.magicHex || '(empty file)'}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3 break-all">
                <div className="text-[var(--text-muted)] mb-1">SHA-384 (CNSA 2.0)</div>
                <div>{sha384}</div>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3 break-all">
                <div className="text-[var(--text-muted)] mb-1">SHA3-256 (FIPS 202)</div>
                <div>{sha3}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
};
