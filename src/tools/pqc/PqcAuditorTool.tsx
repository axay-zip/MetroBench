import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { auditCryptoInput } from '../../lib/pqc/auditor';

const SAMPLE_VULNERABLE = `# Example Nginx TLS + Auth JWT Header
ssl_ciphers TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256;
ssl_ecdh_curve secp256r1;
jwt_alg = RS256
ssh_key = ssh-ed25519 AAAAC3NzaC1lZDI1NTE5
hash_policy = SHA-1`;

const SAMPLE_PQC = `# CNSA 2.0 / NIST FIPS 203-205 Ready
ssl_ecdh_curve X25519MLKEM768:ML-KEM-1024;
cipher = AES-256-GCM
signature = ML-DSA-87
root_signing = SLH-DSA
digest = SHA-384`;

export const PqcAuditorTool: React.FC = () => {
  const [input, setInput] = useState(SAMPLE_VULNERABLE);
  const report = useMemo(() => auditCryptoInput(input), [input]);

  return (
    <ToolShell
      toolId="pqc-auditor"
      actions={
        <>
          <button
            onClick={() => setInput(SAMPLE_VULNERABLE)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium"
          >
            Load Vulnerable Sample
          </button>
          <button
            onClick={() => setInput(SAMPLE_PQC)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium"
          >
            Load PQC Sample
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col">
          <label className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
            Paste JWT, PEM Header, JWK, SSH Key, or TLS Config
          </label>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            placeholder="Paste JWT token, TLS config, SSH public key, or PEM header..."
            className="flex-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
            <div>
              <div className="text-xs font-mono-code text-[var(--text-muted)]">
                QUANTUM READINESS ASSESSMENT
              </div>
              <div className="mt-1 flex items-center gap-2 text-lg font-bold">
                {report.overall === 'PQC Ready' && <ShieldCheck className="h-5 w-5 text-emerald-500" />}
                {report.overall === 'Partial / Transition Needed' && (
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                )}
                {report.overall === 'Quantum Vulnerable' && (
                  <ShieldAlert className="h-5 w-5 text-rose-500" />
                )}
                <span>{report.overall}</span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{report.summary}</p>
            </div>

            <div className="text-right">
              <div className="text-2xl font-mono-code font-bold text-[var(--text-primary)]">
                {report.score}/100
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">CNSA 2.0 Score</div>
            </div>
          </div>

          <div className="space-y-2.5">
            {report.findings.length === 0 ? (
              <div className="text-xs text-[var(--text-muted)] py-6 text-center">
                Paste cryptographic identifiers (e.g., RS256, ES256, RSA-2048, AES-128, ML-KEM-1024, ML-DSA-87).
              </div>
            ) : (
              report.findings.map((f) => (
                <div
                  key={f.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                      {f.status === 'vulnerable' && <ShieldAlert className="h-4 w-4 text-rose-500" />}
                      {f.status === 'weakened' && <AlertTriangle className="h-4 w-4 text-amber-500" />}
                      {(f.status === 'pqc-compliant' || f.status === 'hybrid-compliant') && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      )}
                      {f.detected}
                    </div>
                    <span className="font-mono-code text-[11px] text-[var(--accent-primary)]">
                      {f.standard}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{f.threat}</p>
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    Action: {f.recommendation}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </ToolShell>
  );
};
