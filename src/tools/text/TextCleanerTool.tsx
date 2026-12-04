import React, { useState } from 'react';
import { Copy } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';

export const TextCleanerTool: React.FC = () => {
  const [text, setText] = useState('  alpha \nbeta\nalpha\n  gamma  \n\nDELTA');

  const lines = text.split('\n');
  const apply = (fn: (l: string[]) => string[]) => setText(fn(lines).join('\n'));

  return (
    <ToolShell
      toolId="text-cleaner"
      actions={
        <button
          onClick={() => navigator.clipboard.writeText(text)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
        >
          <Copy className="h-3.5 w-3.5" /> Copy Text
        </button>
      }
    >
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            onClick={() => apply((l) => Array.from(new Set(l)))}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 font-medium"
          >
            Deduplicate Lines
          </button>
          <button
            onClick={() => apply((l) => [...l].sort((a, b) => a.localeCompare(b)))}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 font-medium"
          >
            Sort A–Z
          </button>
          <button
            onClick={() => apply((l) => l.map((x) => x.trim()))}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 font-medium"
          >
            Trim Whitespace
          </button>
          <button
            onClick={() => apply((l) => l.filter((x) => x.trim().length > 0))}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 font-medium"
          >
            Remove Empty Lines
          </button>
          <button
            onClick={() => setText(text.toLowerCase())}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 font-medium"
          >
            lowercase
          </button>
          <button
            onClick={() => setText(text.toUpperCase())}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 font-medium"
          >
            UPPERCASE
          </button>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={13}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs outline-none focus:border-[var(--accent-primary)]"
        />
      </div>
    </ToolShell>
  );
};
