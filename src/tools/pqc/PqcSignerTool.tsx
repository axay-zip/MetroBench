import React, { useEffect, useState } from 'react';
import { CheckCircle2, Copy, KeyRound, PenTool, ShieldAlert } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import {
  generateSigKeypair,
  pqcSignBytes,
  pqcVerifyBytes,
  type SigAlgorithm,
} from '../../lib/pqc/pqcEngine';
import { useApp } from '../../context/AppContext';

export const PqcSignerTool: React.FC = () => {
  const { pendingText, clearPendingText } = useApp();
  const [alg, setAlg] = useState<SigAlgorithm>('ML-DSA-87');
  const [publicKey, setPublicKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [message, setMessage] = useState('MetroBench Signed Attestation v1.0');
  const [signature, setSignature] = useState('');
  const [verifyState, setVerifyState] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const [timing, setTiming] = useState('');
  const [revealSecret, setRevealSecret] = useState(false);

  useEffect(() => {
    handleGen('ML-DSA-87');
  }, []);

  useEffect(() => {
    if (pendingText !== null) {
      setMessage(pendingText);
      clearPendingText();
    }
  }, [pendingText]);

  const handleGen = (nextAlg: SigAlgorithm = alg) => {
    const kp = generateSigKeypair(nextAlg);
    setPublicKey(kp.publicKeyB64);
    setSecretKey(kp.secretKeyB64);
    setSignature('');
    setVerifyState('idle');
    setTiming(`Generated ${kp.algorithm} (${kp.standard}) · PK ${kp.publicKeyBytes}B`);
  };

  const handleSign = () => {
    const t0 = performance.now();
    const bytes = new TextEncoder().encode(message);
    const sig = pqcSignBytes(bytes, secretKey, alg);
    setSignature(sig);
    setVerifyState('idle');
    setTiming(`Signed with ${alg} in ${(performance.now() - t0).toFixed(1)} ms`);
  };

  const handleVerify = () => {
    try {
      const t0 = performance.now();
      const bytes = new TextEncoder().encode(message);
      const ok = pqcVerifyBytes(bytes, signature, publicKey, alg);
      setVerifyState(ok ? 'valid' : 'invalid');
      setTiming(`Verified in ${(performance.now() - t0).toFixed(1)} ms`);
    } catch {
      setVerifyState('invalid');
    }
  };

  return (
    <ToolShell
      toolId="pqc-sign"
      actions={
        <>
          <select
            value={alg}
            onChange={(e) => {
              const next = e.target.value as SigAlgorithm;
              setAlg(next);
              setTiming(`Selected ${next}. Current keys stay until you generate or paste a pair for this algorithm.`);
            }}
            className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            <option value="ML-DSA-87">ML-DSA-87 (NIST FIPS 204 · CNSA 2.0)</option>
            <option value="ML-DSA-65">ML-DSA-65 (NIST FIPS 204 · Level 3)</option>
            <option value="SLH-DSA-SHA2-128f">SLH-DSA-SHA2-128f (NIST FIPS 205)</option>
          </select>
          <button
            onClick={() => handleGen(alg)}
            className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <KeyRound className="h-3.5 w-3.5" />
            New Keys
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-[var(--text-secondary)]">Public Verification Key</span>
              <button
                onClick={() => navigator.clipboard.writeText(publicKey)}
                className="inline-flex items-center gap-1 text-[var(--accent-primary)]"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <textarea
              value={publicKey}
              onChange={(e) => setPublicKey(e.target.value)}
              rows={4}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 font-mono-code text-[11px]"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-[var(--text-secondary)]">Signing Secret Key</span>
              <button
                onClick={() => navigator.clipboard.writeText(secretKey)}
                className="inline-flex items-center gap-1 text-[var(--accent-primary)]"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setRevealSecret((v) => !v)}
                className="min-h-[44px] px-2 text-xs text-[var(--text-secondary)]"
              >
                {revealSecret ? 'Hide secret' : 'Show secret'}
              </button>
            </div>
            <textarea
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              rows={4}
              spellCheck={false}
              aria-label="Signing secret key"
              className={`w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2 font-mono-code text-[11px] ${
                revealSecret ? '' : 'secret-mask'
              }`}
            />
          </div>
          {timing && <div className="text-xs font-mono-code text-[var(--text-muted)]">{timing}</div>}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Message / Document Payload
            </label>
            <textarea
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setVerifyState('idle');
              }}
              rows={4}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleSign}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
            >
              <PenTool className="h-3.5 w-3.5" />
              Sign with {alg}
            </button>
            <button
              onClick={handleVerify}
              disabled={!signature}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verify Signature
            </button>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-medium text-[var(--text-secondary)]">Detached Signature (Base64)</span>
              {signature && (
                <button
                  onClick={() => navigator.clipboard.writeText(signature)}
                  className="text-[var(--accent-primary)]"
                >
                  Copy Signature
                </button>
              )}
            </div>
            <textarea
              value={signature}
              onChange={(e) => {
                setSignature(e.target.value);
                setVerifyState('idle');
              }}
              rows={5}
              placeholder="Signature appears here..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-mono-code text-[11px]"
            />
          </div>

          {verifyState !== 'idle' && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                verifyState === 'valid'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300'
              }`}
            >
              {verifyState === 'valid' ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Valid {alg} signature — payload integrity and authenticity verified.
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4" />
                  Invalid signature — message, key, or signature was modified.
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
};
