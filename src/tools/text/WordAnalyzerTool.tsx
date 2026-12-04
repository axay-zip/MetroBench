import React, { useMemo, useState } from 'react';
import { ToolShell } from '../../components/ToolShell';

export const WordAnalyzerTool: React.FC = () => {
  const [text, setText] = useState(
    'Post-quantum cryptography protects data against future quantum computers while local execution prevents harvest-now-decrypt-later attacks.'
  );

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/) : [];
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0) : [];
    const chars = text.length;
    const charsNoSpace = text.replace(/\s/g, '').length;
    const readingMins = Math.max(1, Math.ceil(words.length / 220));
    const freq: Record<string, number> = {};
    for (const w of words) {
      const clean = w.toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (clean.length > 2) freq[clean] = (freq[clean] || 0) + 1;
    }
    const topWords = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
    return {
      words: words.length,
      sentences: sentences.length,
      chars,
      charsNoSpace,
      readingMins,
      estTokens: Math.ceil(chars / 4),
      topWords,
    };
  }, [text]);

  return (
    <ToolShell toolId="word-analyzer">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={12}
            placeholder="Paste or type text to analyze..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-sm outline-none focus:border-[var(--accent-primary)]"
          />
        </div>
        <div className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <Metric label="Words" value={stats.words} />
            <Metric label="Characters" value={stats.chars} />
            <Metric label="Sentences" value={stats.sentences} />
            <Metric label="Est. LLM Tokens" value={stats.estTokens} />
          </div>
          <div>
            <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">Top Keywords</div>
            <div className="flex flex-wrap gap-1.5">
              {stats.topWords.map(([w, n]) => (
                <span
                  key={w}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1 font-mono-code text-[11px]"
                >
                  {w} ({n})
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
};

const Metric: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
    <div className="text-[11px] text-[var(--text-muted)]">{label}</div>
    <div className="mt-0.5 text-lg font-mono-code font-bold">{value}</div>
  </div>
);
