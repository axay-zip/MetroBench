import React, { useMemo, useState } from 'react';
import { ToolShell } from '../../components/ToolShell';
import { SplitPane } from '../../components/SplitPane';

interface DiffLine {
  type: 'same' | 'add' | 'del';
  text: string;
}

function computeLineDiff(aText: string, bText: string): DiffLine[] {
  const a = aText.split('\n');
  const b = bText.split('\n');
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ type: 'same', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'del', text: a[i] });
      i++;
    } else {
      out.push({ type: 'add', text: b[j] });
      j++;
    }
  }
  while (i < m) out.push({ type: 'del', text: a[i++] });
  while (j < n) out.push({ type: 'add', text: b[j++] });
  return out;
}

export const DiffCheckerTool: React.FC = () => {
  const [left, setLeft] = useState('tls_curve = secp256r1\ncipher = AES-128-GCM\nsig = RS256');
  const [right, setRight] = useState('tls_curve = X25519MLKEM768\ncipher = AES-256-GCM\nsig = ML-DSA-87');

  const diff = useMemo(() => computeLineDiff(left, right), [left, right]);
  const adds = diff.filter((d) => d.type === 'add').length;
  const dels = diff.filter((d) => d.type === 'del').length;

  return (
    <ToolShell toolId="diff-checker">
      <div className="space-y-4">
        <SplitPane
          left={
            <div className="flex flex-col flex-1">
              <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">Original</div>
              <textarea
                value={left}
                onChange={(e) => setLeft(e.target.value)}
                rows={9}
                className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs"
              />
            </div>
          }
          right={
            <div className="flex flex-col flex-1">
              <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">Modified</div>
              <textarea
                value={right}
                onChange={(e) => setRight(e.target.value)}
                rows={9}
                className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs"
              />
            </div>
          }
        />

        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold">Line comparison</span>
            <span className="font-mono-code">
              <span className="text-[var(--accent-emerald)]">+{adds}</span> /{' '}
              <span className="text-[#d13438]">-{dels}</span>
            </span>
          </div>
          <div className="border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono-code text-xs space-y-0.5 overflow-x-auto">
            {diff.map((line, i) => (
              <div
                key={i}
                className={`px-2 py-0.5 ${
                  line.type === 'add'
                    ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                    : line.type === 'del'
                      ? 'bg-[#d13438]/12 text-[#d13438]'
                      : 'text-[var(--text-secondary)]'
                }`}
              >
                {line.type === 'add' ? '+ ' : line.type === 'del' ? '- ' : '  '}
                {line.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToolShell>
  );
};
