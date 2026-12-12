import React, { useEffect, useRef, useState } from 'react';
import { Copy, Download, FileUp, KeyRound, Lock, Unlock } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import {
  generateKemKeypair,
  pqcDecryptEnvelope,
  pqcEncryptBytes,
  type KemAlgorithm,
  type PqcEncryptedEnvelope,
} from '../../lib/pqc/pqcEngine';
import { formatBytes, triggerDownload } from '../../lib/utils/fileDetect';

export const PqcEncryptorTool: React.FC = () => {
  const { pendingFile, clearPendingFile, pendingText, clearPendingText } = useApp();
  const [alg, setAlg] = useState<KemAlgorithm>('ML-KEM-1024');
  const [publicKey, setPublicKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [inputMode, setInputMode] = useState<'text' | 'file'>('text');
  const [plainText, setPlainText] = useState('Confidential payload protected against Harvest-Now-Decrypt-Later.');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [envelopeJson, setEnvelopeJson] = useState('');
  const [decryptedText, setDecryptedText] = useState('');
  const [decryptedMeta, setDecryptedMeta] = useState<{ name: string; bytes: Uint8Array; mime: string } | null>(null);
  const [status, setStatus] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [revealSecret, setRevealSecret] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    handleGenKeys('ML-KEM-1024');
  }, []);

  useEffect(() => {
    if (pendingFile) {
      if (pendingFile.name.endsWith('.mbpqc.json') || pendingFile.name.endsWith('.json')) {
        pendingFile.text().then((txt) => {
          setMode('decrypt');
          setEnvelopeJson(txt);
        });
      } else {
        setMode('encrypt');
        setInputMode('file');
        setSelectedFile(pendingFile);
      }
      clearPendingFile();
    }
    if (pendingText !== null) {
      setPlainText(pendingText);
      clearPendingText();
    }
  }, [pendingFile, pendingText]);

  const handleGenKeys = (targetAlg: KemAlgorithm = alg) => {
    setError('');
    const kp = generateKemKeypair(targetAlg);
    setPublicKey(kp.publicKeyB64);
    setSecretKey(kp.secretKeyB64);
    setStatus(`Generated ${kp.algorithm} keypair (${kp.standard}) · PK ${kp.publicKeyBytes}B`);
  };

  const handleEncrypt = async () => {
    try {
      setError('');
      let bytes: Uint8Array;
      let meta: { filename?: string; mimeType?: string } | undefined;

      if (inputMode === 'file') {
        if (!selectedFile) throw new Error('Select a local file first.');
        bytes = new Uint8Array(await selectedFile.arrayBuffer());
        meta = { filename: selectedFile.name, mimeType: selectedFile.type || 'application/octet-stream' };
      } else {
        bytes = new TextEncoder().encode(plainText);
      }

      const t0 = performance.now();
      const env = pqcEncryptBytes(bytes, publicKey, alg, meta);
      const out = JSON.stringify(env, null, 2);
      setEnvelopeJson(out);
      setStatus(`Encrypted ${formatBytes(bytes.length)} with ${alg} + AES-256-GCM in ${(performance.now() - t0).toFixed(1)} ms`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Encryption failed');
    }
  };

  const handleDecrypt = () => {
    try {
      setError('');
      setDecryptedMeta(null);
      const env = JSON.parse(envelopeJson) as PqcEncryptedEnvelope;
      const t0 = performance.now();
      const bytes = pqcDecryptEnvelope(env, secretKey);
      if (env.filename) {
        setDecryptedMeta({
          name: env.filename,
          bytes,
          mime: env.mimeType || 'application/octet-stream',
        });
        setDecryptedText(`Decrypted binary file "${env.filename}" (${formatBytes(bytes.length)}) ready for download.`);
      } else {
        setDecryptedText(new TextDecoder().decode(bytes));
      }
      setStatus(`Decapsulated & verified AEAD tag with ${env.kem} in ${(performance.now() - t0).toFixed(1)} ms`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Decryption failed — verify secret key or envelope');
    }
  };

  return (
    <ToolShell
      toolId="pqc-encryptor"
      actions={
        <>
          <select
            value={alg}
            onChange={(e) => {
              const next = e.target.value as KemAlgorithm;
              setAlg(next);
              setStatus(`Selected ${next}. Current keys stay until you generate or paste a pair for this algorithm.`);
            }}
            className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            <option value="ML-KEM-1024">ML-KEM-1024 (NIST FIPS 203 · CNSA 2.0)</option>
            <option value="ML-KEM-768">ML-KEM-768 (NIST FIPS 203 · Level 3)</option>
            <option value="ML-KEM-768+X25519">ML-KEM-768 + X25519 (Hybrid PQ/T)</option>
          </select>
          <button
            onClick={() => handleGenKeys(alg)}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95"
          >
            <KeyRound className="h-3.5 w-3.5" />
            New Keypair
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Keys Panel */}
        <div className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Key Material (Local Memory Only)
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-[var(--text-secondary)]">Recipient Public Key</span>
              <button
                onClick={() => navigator.clipboard.writeText(publicKey)}
                className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <textarea
              value={publicKey}
              onChange={(e) => setPublicKey(e.target.value)}
              rows={4}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-mono-code text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-[var(--text-secondary)]">Secret Key (Keep Private)</span>
              <button
                onClick={() => navigator.clipboard.writeText(secretKey)}
                className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <div className="flex items-center justify-end text-xs mb-1">
              <button
                type="button"
                onClick={() => setRevealSecret((v) => !v)}
                className="min-h-[44px] px-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {revealSecret ? 'Hide secret' : 'Show secret'}
              </button>
            </div>
            <textarea
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              rows={4}
              spellCheck={false}
              aria-label="Secret key"
              className={`w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-mono-code text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)] ${
                revealSecret ? '' : 'secret-mask'
              }`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  new Blob([JSON.stringify({ algorithm: alg, publicKey }, null, 2)], {
                    type: 'application/json',
                  }),
                  `${alg.toLowerCase()}-public.json`
                )
              }
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export public key
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  new Blob([JSON.stringify({ algorithm: alg, secretKey }, null, 2)], {
                    type: 'application/json',
                  }),
                  `${alg.toLowerCase()}-secret.json`
                )
              }
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export secret key
            </button>
          </div>
        </div>

        {/* Encrypt / Decrypt Workspace */}
        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-xs">
              <button
                onClick={() => setMode('encrypt')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold ${
                  mode === 'encrypt'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Lock className="h-3.5 w-3.5" /> Encrypt
              </button>
              <button
                onClick={() => setMode('decrypt')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold ${
                  mode === 'decrypt'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Unlock className="h-3.5 w-3.5" /> Decrypt
              </button>
            </div>

            {mode === 'encrypt' && (
              <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-xs">
                <button
                  onClick={() => setInputMode('text')}
                  className={`rounded-lg px-3 py-1 font-medium ${
                    inputMode === 'text'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  Text
                </button>
                <button
                  onClick={() => setInputMode('file')}
                  className={`rounded-lg px-3 py-1 font-medium ${
                    inputMode === 'file'
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  File
                </button>
              </div>
            )}
          </div>

          {mode === 'encrypt' ? (
            <>
              {inputMode === 'text' ? (
                <textarea
                  value={plainText}
                  onChange={(e) => setPlainText(e.target.value)}
                  rows={5}
                  placeholder="Enter plaintext to seal with ML-KEM + AES-256-GCM..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
              ) : (
                <div className="rounded-xl border-2 border-dashed border-[var(--border-strong)] p-6 text-center">
                  <input
                    ref={fileRef}
                    type="file"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  <FileUp className="h-6 w-6 mx-auto text-[var(--text-muted)] mb-2" />
                  <div className="text-xs text-[var(--text-secondary)]">
                    {selectedFile
                      ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                      : 'Choose any local file to encrypt inside browser memory'}
                  </div>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium"
                  >
                    Select File
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleEncrypt}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Seal with {alg}
                </button>
                {envelopeJson && (
                  <button
                    onClick={() =>
                      triggerDownload(
                        new Blob([envelopeJson], { type: 'application/json' }),
                        `${selectedFile ? selectedFile.name : 'message'}.mbpqc.json`
                      )
                    }
                    className="min-h-[44px] inline-flex items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 text-xs font-medium"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download .mbpqc.json
                  </button>
                )}
              </div>

              {envelopeJson && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-[var(--text-secondary)]">
                      PQC Sealed Envelope
                    </span>
                    <button
                      onClick={() => navigator.clipboard.writeText(envelopeJson)}
                      className="text-[var(--accent-primary)] hover:underline"
                    >
                      Copy JSON
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={envelopeJson}
                    rows={7}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-mono-code text-[11px] text-[var(--text-secondary)]"
                  />
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-[var(--text-secondary)]">
                    Paste .mbpqc.json envelope (or drop file)
                  </span>
                  <label className="cursor-pointer text-[var(--accent-primary)] hover:underline">
                    Load .mbpqc.json
                    <input
                      type="file"
                      accept=".mbpqc.json,.json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) f.text().then(setEnvelopeJson);
                      }}
                    />
                  </label>
                </div>
                <textarea
                  value={envelopeJson}
                  onChange={(e) => setEnvelopeJson(e.target.value)}
                  rows={6}
                  placeholder='{"format": "MetroBench-PQC-Envelope-v1", ...}'
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-mono-code text-[11px] text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleDecrypt}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  Decapsulate & Decrypt
                </button>
                {decryptedMeta && (
                  <button
                    onClick={() =>
                      triggerDownload(
                        new Blob([decryptedMeta.bytes.slice().buffer], { type: decryptedMeta.mime }),
                        decryptedMeta.name
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Save {decryptedMeta.name}
                  </button>
                )}
              </div>

              {decryptedText && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm text-[var(--text-primary)] whitespace-pre-wrap break-words">
                  {decryptedText}
                </div>
              )}
            </>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}
          {status && !error && (
            <div className="text-xs font-mono-code text-emerald-600 dark:text-emerald-300">
              {status}
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
};
