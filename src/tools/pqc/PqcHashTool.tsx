import React, { useEffect, useState } from 'react';
import { Copy, FileUp } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { computeHash, type HashAlgorithm } from '../../lib/pqc/pqcEngine';
import { useApp } from '../../context/AppContext';
import { formatBytes } from '../../lib/utils/fileDetect';

const ALGORITHMS: Array<{ id: HashAlgorithm; note: string; safe: string }> = [
  { id: 'SHA-384', note: 'CNSA 2.0 Baseline', safe: '192-bit quantum collision' },
  { id: 'SHA-512', note: 'FIPS 180-4 · High Margin', safe: '256-bit quantum collision' },
  { id: 'SHA3-256', note: 'FIPS 202 Keccak', safe: '128-bit quantum collision' },
  { id: 'SHA3-512', note: 'FIPS 202 Keccak Max', safe: '256-bit quantum collision' },
  { id: 'SHAKE256-512', note: 'FIPS 202 XOF (512-bit)', safe: 'Quantum-safe XOF' },
  { id: 'BLAKE3', note: 'High-Speed Tree Hash', safe: '256-bit digest' },
  { id: 'SHA-256', note: 'Legacy / Standard', safe: '128-bit quantum collision' },
];

export const PqcHashTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [text, setText] = useState('MetroBench — Post-Quantum Integrity Digest');
  const [file, setFile] = useState<File | null>(null);
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (pendingFile) {
      loadFile(pendingFile);
      clearPendingFile();
    }
  }, [pendingFile]);

  const loadFile = async (f: File) => {
    setFile(f);
    setFileBytes(new Uint8Array(await f.arrayBuffer()));
  };

  const targetBytes = fileBytes ?? new TextEncoder().encode(text);

  return (
    <ToolShell toolId="pqc-hash">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-secondary)]">
              {file ? `File: ${file.name} (${formatBytes(file.size)})` : 'Text Input'}
            </span>
            {file && (
              <button
                onClick={() => {
                  setFile(null);
                  setFileBytes(null);
                }}
                className="text-[var(--accent-primary)] hover:underline"
              >
                Switch to text
              </button>
            )}
          </div>

          {!file && (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              placeholder="Enter text to hash locally..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm outline-none focus:border-[var(--accent-primary)]"
            />
          )}

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--border-strong)] p-4 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)]">
            <FileUp className="h-4 w-4" />
            <span>Or drop / select any local file to hash</span>
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) loadFile(f);
              }}
            />
          </label>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5">
          {ALGORITHMS.map((alg) => {
            const digest = computeHash(targetBytes, alg.id);
            return (
              <div
                key={alg.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--text-primary)]">{alg.id}</span>
                    <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono-code text-[10px] text-[var(--text-muted)]">
                      {alg.note}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-300">
                      {alg.safe}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(digest);
                        setCopiedId(alg.id);
                        setTimeout(() => setCopiedId(null), 1200);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px]"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === alg.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                <div className="font-mono-code text-[11px] text-[var(--text-secondary)] break-all">
                  {digest}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </ToolShell>
  );
};
