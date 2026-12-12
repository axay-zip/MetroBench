import React, { useEffect, useState } from 'react';
import { ToolShell } from '../../components/ToolShell';

type RegexMatch = { index: number; full: string; pos: number; groups: string[] };
type RegexResult =
  | { ok: 'pending' }
  | { ok: true; matches: RegexMatch[] }
  | { ok: false; error: string };

const WORKER_SRC = `
self.onmessage = (event) => {
  const { pattern, flags, text } = event.data;
  try {
    const re = new RegExp(pattern, flags);
    const matches = [];
    for (const match of text.matchAll(re)) {
      matches.push({
        index: matches.length + 1,
        full: match[0],
        pos: match.index ?? 0,
        groups: match.slice(1).map((group) => group ?? ''),
      });
      if (matches.length >= 200 || match[0] === '') break;
    }
    self.postMessage({ ok: true, matches });
  } catch (err) {
    self.postMessage({ ok: false, error: err && err.message ? err.message : 'Invalid regex' });
  }
};
`;

export const RegexTesterTool: React.FC = () => {
  const [pattern, setPattern] = useState('\\b([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\\.[A-Za-z]{2,})\\b');
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState(
    'Contacts: alice@example.com, security@example.org, invalid@domain'
  );
  const [result, setResult] = useState<RegexResult>({ ok: 'pending' });

  useEffect(() => {
    let settled = false;
    const safeFlags = flags.includes('g') ? flags : `${flags}g`;
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    const worker = new Worker(url);
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      worker.terminate();
      setResult({ ok: false, error: 'Pattern took too long and was stopped.' });
    }, 250);
    worker.onmessage = (event: MessageEvent<RegexResult>) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      setResult(event.data);
    };
    worker.postMessage({ pattern, flags: safeFlags, text });
    return () => {
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
    };
  }, [pattern, flags, text]);

  return (
    <ToolShell toolId="regex-tester">
      <div className="space-y-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-9">
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Regular Expression
            </label>
            <input
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code text-xs"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Flags (g, i, m, s, u)
            </label>
            <input
              value={flags}
              onChange={(e) => setFlags(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">Test String</div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={10}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs"
            />
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
              {result.ok === true
                ? `Matches (${result.matches.length})`
                : result.ok === 'pending'
                  ? 'Checking'
                  : 'Regex Error'}
            </div>
            {result.ok === 'pending' ? (
              <div className="text-xs text-[var(--text-muted)] py-8 text-center">Checking pattern…</div>
            ) : result.ok === false ? (
              <div className="rounded-xl bg-rose-500/10 p-3 font-mono-code text-xs text-rose-500">
                {result.error}
              </div>
            ) : result.matches.length === 0 ? (
              <div className="text-xs text-[var(--text-muted)] py-8 text-center">No matches.</div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {result.matches.map((m) => (
                  <div
                    key={m.index}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5 font-mono-code text-xs"
                  >
                    <div className="flex justify-between">
                      <span className="font-semibold text-[var(--accent-primary)]">
                        #{m.index}: {m.full}
                      </span>
                      <span className="text-[var(--text-muted)]">@ {m.pos}</span>
                    </div>
                    {m.groups.length > 0 && (
                      <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                        Groups: {m.groups.map((g, i) => `$${i + 1}="${g}"`).join(' · ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </ToolShell>
  );
};
