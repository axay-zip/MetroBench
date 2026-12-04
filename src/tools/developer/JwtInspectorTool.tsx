import React, { useMemo, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { auditCryptoInput } from '../../lib/pqc/auditor';

const SAMPLE_JWT =
  'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkFsaWNlIiwiaWF0IjoxNzMzMzAwMDAwLCJleHAiOjE4OTM0NTYwMDB9.demo_signature_bytes';

function decodeB64Url(part: string): string {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  return decodeURIComponent(escape(atob(b64)));
}

export const JwtInspectorTool: React.FC = () => {
  const [token, setToken] = useState(SAMPLE_JWT);

  const decoded = useMemo(() => {
    const parts = token.trim().split('.');
    if (parts.length < 2) return { ok: false as const, error: 'JWT must have header.payload[.signature]' };
    try {
      const header = JSON.parse(decodeB64Url(parts[0]));
      const payload = JSON.parse(decodeB64Url(parts[1]));
      const audit = auditCryptoInput(JSON.stringify(header));
      return { ok: true as const, header, payload, audit };
    } catch {
      return { ok: false as const, error: 'Failed to decode Base64URL JSON segments' };
    }
  }, [token]);

  return (
    <ToolShell toolId="jwt-inspector">
      <div className="space-y-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-2">
            Encoded JWT Token (Decoded strictly in memory)
          </label>
          <textarea
            value={token}
            onChange={(e) => setToken(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {!decoded.ok ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-500">
            {decoded.error}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs font-bold mb-2">Header</div>
              <pre className="rounded-xl bg-[var(--bg-subtle)] p-3 font-mono-code text-xs overflow-auto">
                {JSON.stringify(decoded.header, null, 2)}
              </pre>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="text-xs font-bold mb-2">Payload Claims</div>
              <pre className="rounded-xl bg-[var(--bg-subtle)] p-3 font-mono-code text-xs overflow-auto">
                {JSON.stringify(decoded.payload, null, 2)}
              </pre>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold">
                {decoded.audit.overall === 'PQC Ready' ? (
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-rose-500" />
                )}
                <span>PQC Assessment: {decoded.audit.overall}</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">{decoded.audit.summary}</p>
              {decoded.audit.findings.map((f) => (
                <div key={f.id} className="rounded-xl bg-[var(--bg-subtle)] p-2.5 text-xs space-y-1">
                  <div className="font-semibold">{f.detected}</div>
                  <div className="text-[var(--text-muted)]">{f.recommendation}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
};
