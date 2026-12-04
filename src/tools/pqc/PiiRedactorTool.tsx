import React, { useMemo, useState } from 'react';
import { Copy, Eraser } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { SplitPane } from '../../components/SplitPane';
import { useApp } from '../../context/AppContext';

const PATTERNS: Array<{ id: string; label: string; regex: RegExp; token: string }> = [
  { id: 'jwt', label: 'JWT Tokens', regex: /\beyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]*/g, token: '[REDACTED_JWT]' },
  { id: 'apikey', label: 'API / Bearer Keys', regex: /\b(?:sk_live|sk_test|ghp|AKIA|AIza)[A-Za-z0-9_\-]{12,}/g, token: '[REDACTED_KEY]' },
  { id: 'email', label: 'Email Addresses', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, token: '[REDACTED_EMAIL]' },
  { id: 'ipv4', label: 'IPv4 Addresses', regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, token: '[REDACTED_IP]' },
  { id: 'ssn', label: 'SSN-like IDs', regex: /\b\d{3}-\d{2}-\d{4}\b/g, token: '[REDACTED_SSN]' },
];

export const PiiRedactorTool: React.FC = () => {
  const { showToast } = useApp();
  const [input, setInput] = useState(
    '2026-12-04 INFO user=alice@example.com ip=192.0.2.42 token=eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig key=sk_test_example000000000'
  );
  const [enabled, setEnabled] = useState<Record<string, boolean>>({
    jwt: true,
    apikey: true,
    email: true,
    ipv4: true,
    ssn: true,
  });

  const { output, count } = useMemo(() => {
    let text = input;
    let total = 0;
    for (const p of PATTERNS) {
      if (!enabled[p.id]) continue;
      text = text.replace(p.regex, () => {
        total += 1;
        return p.token;
      });
    }
    return { output: text, count: total };
  }, [input, enabled]);

  return (
    <ToolShell
      toolId="pii-redactor"
      actions={
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(output);
            showToast(`Copied redacted text (${count} items hidden)`);
          }}
          className="min-h-[44px] inline-flex items-center gap-2 px-3 text-xs font-semibold text-[#0078d7] hover:bg-[var(--accent-primary-soft)]"
        >
          <Copy className="h-4 w-4" />
          Copy Redacted ({count})
        </button>
      }
    >
      <div className="border border-b-0 border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 flex flex-wrap gap-4">
        {PATTERNS.map((p) => (
          <label key={p.id} className="min-h-[44px] inline-flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={enabled[p.id]}
              onChange={(e) => setEnabled((prev) => ({ ...prev, [p.id]: e.target.checked }))}
            />
            <span>{p.label}</span>
          </label>
        ))}
      </div>

      <SplitPane
        left={
          <div className="flex flex-col flex-1">
            <div className="flex justify-between text-xs mb-2">
              <span className="font-semibold text-[var(--text-muted)]">Raw Text</span>
              <button
                type="button"
                onClick={() => setInput('')}
                className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <Eraser className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={12}
              className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs outline-none"
            />
          </div>
        }
        right={
          <div className="flex flex-col flex-1">
            <div className="text-xs font-semibold text-[var(--accent-emerald)] mb-2">
              Cleaned Output ({count} hidden)
            </div>
            <textarea
              readOnly
              value={output}
              rows={12}
              className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs"
            />
          </div>
        }
      />
    </ToolShell>
  );
};
