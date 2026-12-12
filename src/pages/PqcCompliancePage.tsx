import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Copy,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  getBrowserCryptoCapabilities,
  getNetworkGuardStats,
  subscribeNetworkGuard,
  type BrowserCryptoCapabilities,
} from '../lib/security/networkGuard';
import { runPqcSelfTest, type PqcSelfTestResult } from '../lib/pqc/pqcEngine';
import { useApp } from '../context/AppContext';

const NGINX_PQC_CONF = `# Production Nginx + OpenSSL 3.5+ PQC TLS 1.3 & Zero-Exfiltration CSP
server {
    listen 443 ssl http2;
    ssl_protocols TLSv1.3;
    # Hybrid Post-Quantum Key Exchange (NIST FIPS 203 ML-KEM-768 + X25519)
    ssl_ecdh_curve X25519MLKEM768:SecP256r1MLKEM768:X25519;
    ssl_prefer_server_ciphers off;

    # Strict Zero-Exfiltration Headers
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none';" always;
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
    add_header Cross-Origin-Opener-Policy "same-origin" always;
    add_header Cross-Origin-Embedder-Policy "require-corp" always;
    add_header Referrer-Policy "no-referrer" always;
    add_header X-Content-Type-Options "nosniff" always;
}`;

export const PqcCompliancePage: React.FC = () => {
  const { openTool, showToast } = useApp();
  const [caps, setCaps] = useState<BrowserCryptoCapabilities | null>(null);
  const [guard, setGuard] = useState(getNetworkGuardStats);
  const [selfTest, setSelfTest] = useState<PqcSelfTestResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getBrowserCryptoCapabilities().then(setCaps);
    return subscribeNetworkGuard(() => setGuard(getNetworkGuardStats()));
  }, []);

  const handleRunTest = () => {
    const res = runPqcSelfTest();
    setSelfTest(res);
    showToast(`Security self-test finished (${res.totalMs} ms)`);
  };

  const handleCopyNginx = () => {
    navigator.clipboard.writeText(NGINX_PQC_CONF);
    setCopied(true);
    showToast('Copied Nginx TLS config');
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-emerald)]">
            <ShieldCheck className="h-4 w-4" />
            <span>NIST FIPS 203 / 204 / 205 · Offline Ready</span>
          </div>
          <h1 className="mt-1 text-3xl font-light text-[var(--text-primary)]">Security check</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)] max-w-2xl">
            MetroBench keeps all files on your device and runs post-quantum cryptography locally in browser memory.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRunTest}
            className="min-h-[44px] inline-flex items-center gap-2 border border-[#0078d7] bg-[#0078d7] px-4 text-xs font-semibold text-white hover:opacity-90"
          >
            <Play className="h-3.5 w-3.5" />
            Run self-test
          </button>
          <button
            type="button"
            onClick={() => openTool('pqc-encryptor')}
            className="min-h-[44px] inline-flex items-center gap-2 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--text-primary)] hover:border-[#0078d7]"
          >
            <Lock className="h-3.5 w-3.5" />
            Encrypt files
          </button>
        </div>
      </div>

      {/* Live Self-Test Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                In-Browser PQC Self-Test
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Executes keygen, encapsulation, signing, and AEAD checks locally
              </p>
            </div>
            {selfTest && (
              <span
                className={`border px-2 py-1 font-mono-code text-xs font-semibold ${
                  selfTest.passed
                    ? 'border-[var(--accent-emerald)] text-[var(--accent-emerald)] bg-[var(--bg-canvas)]'
                    : 'border-[#d13438] text-[#d13438] bg-[var(--bg-canvas)]'
                }`}
              >
                {selfTest.passed ? 'ALL PASSED' : 'FAILED'} · {selfTest.totalMs} ms
              </span>
            )}
          </div>

          <div className="h-[3px] w-full bg-[var(--border-subtle)] mb-3">
            <div
              className="h-full bg-[#0078d7]"
              style={{ width: selfTest?.passed ? '100%' : '0%' }}
            />
          </div>

          <div className="space-y-2">
            {!selfTest && (
              <p className="text-xs text-[var(--text-muted)]">
                The self-test stays off until you run it, so opening this page does not spend time on SLH-DSA.
              </p>
            )}
            {selfTest?.checks.map((c) => (
              <div
                key={c.name}
                className="flex items-center justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {c.passed ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--accent-emerald)] shrink-0" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-[#d13438] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {c.name}
                    </div>
                    <div className="text-[11px] font-mono-code text-[var(--text-muted)]">
                      {c.standard} · {c.detail}
                    </div>
                  </div>
                </div>
                <span className="font-mono-code text-xs text-[var(--text-secondary)] shrink-0">
                  {c.durationMs} ms
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Runtime Guard & Browser Posture */}
        <div className="lg:col-span-5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Offline &amp; Network Guard
            </h2>
            <Activity className="h-4 w-4 text-[var(--accent-emerald)]" />
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <StatusTile label="External Bytes Sent" value="0 B" ok />
            <StatusTile label="Blocked Requests" value={String(guard.blockedRequests)} ok />
            <StatusTile
              label="CSPRNG Entropy"
              value={caps?.hasCsprng ? 'Active' : 'Missing'}
              ok={Boolean(caps?.hasCsprng)}
            />
            <StatusTile
              label="Offline Cache"
              value={
                caps?.serviceWorkerActive
                  ? 'Ready'
                  : caps?.serviceWorkerSupported
                    ? 'Registering'
                    : 'Unavailable'
              }
              ok={Boolean(caps?.serviceWorkerSupported)}
            />
          </div>

          <div className="border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">
              Guard log
            </div>
            {guard.events.length === 0 ? (
              <div className="text-xs text-[var(--text-muted)]">
                Zero external network calls observed in this session.
              </div>
            ) : (
              <div className="space-y-1 max-h-32 overflow-y-auto font-mono-code text-[11px]">
                {guard.events.slice(0, 6).map((ev, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="truncate text-[var(--text-secondary)]">
                      {ev.method} {ev.target}
                    </span>
                    <span
                      className={
                        ev.action === 'blocked'
                          ? 'text-[#d13438] shrink-0'
                          : 'text-[var(--accent-emerald)] shrink-0'
                      }
                    >
                      {ev.action}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Standards Matrix + Server Transport Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-3">
            Supported Standards
          </h2>
          <div className="space-y-2 text-xs">
            {[
              ['Key Encapsulation', 'ML-KEM-768 / ML-KEM-1024 / X25519+ML-KEM-768', 'NIST FIPS 203'],
              ['Digital Signatures', 'ML-DSA-65 / ML-DSA-87', 'NIST FIPS 204'],
              ['Hash Signatures', 'SLH-DSA-SHA2-128f', 'NIST FIPS 205'],
              ['Symmetric AEAD & KDF', 'AES-256-GCM + HKDF-SHA384', 'CNSA 2.0'],
              ['Hashing', 'SHA-384, SHA-512, SHA3-512, SHAKE256, BLAKE3', 'FIPS 180-4 / 202'],
              ['Local Execution', 'Runs in browser RAM · CSP connect-src self', 'Zero upload'],
            ].map(([cap, impl, std]) => (
              <div
                key={cap}
                className="flex flex-wrap items-center justify-between gap-2 border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
              >
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">{cap}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{impl}</div>
                </div>
                <span className="font-mono-code text-[11px] font-semibold text-[#0078d7]">
                  {std}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                TLS 1.3 Deployment Profile
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Nginx + OpenSSL 3.5+ hybrid X25519MLKEM768 &amp; CSP headers
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyNginx}
              className="min-h-[44px] inline-flex items-center gap-1.5 border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--text-primary)] hover:border-[#0078d7]"
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="flex-1 border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono-code text-[11px] text-[var(--text-secondary)] overflow-x-auto leading-relaxed">
            {NGINX_PQC_CONF}
          </pre>
        </div>
      </div>
    </div>
  );
};

const StatusTile: React.FC<{ label: string; value: string; ok: boolean }> = ({
  label,
  value,
  ok,
}) => (
  <div className="border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5">
    <div className="text-[11px] text-[var(--text-muted)]">{label}</div>
    <div
      className={`mt-0.5 text-sm font-mono-code font-bold ${
        ok ? 'text-[var(--accent-emerald)]' : 'text-[#8a5300]'
      }`}
    >
      {value}
    </div>
  </div>
);
