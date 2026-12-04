import React, { useState } from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';

function generateUuidV7(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const ts = BigInt(Date.now());
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function generateUlid(): string {
  let time = Date.now();
  let tStr = '';
  for (let i = 0; i < 10; i++) {
    tStr = CROCKFORD[time % 32] + tStr;
    time = Math.floor(time / 32);
  }
  const rand = crypto.getRandomValues(new Uint8Array(16));
  let rStr = '';
  for (let i = 0; i < 16; i++) {
    rStr += CROCKFORD[rand[i] % 32];
  }
  return tStr + rStr;
}

export const UuidGenTool: React.FC = () => {
  const [kind, setKind] = useState<'v7' | 'v4' | 'ulid'>('v7');
  const [count, setCount] = useState(10);
  const [seed, setSeed] = useState(0);
  void seed;

  const list = Array.from({ length: count }, () =>
    kind === 'v7' ? generateUuidV7() : kind === 'v4' ? crypto.randomUUID() : generateUlid()
  );

  return (
    <ToolShell
      toolId="uuid-gen"
      actions={
        <>
          <button
            onClick={() => setSeed((s) => s + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Generate
          </button>
          <button
            onClick={() => navigator.clipboard.writeText(list.join('\n'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium"
          >
            <Copy className="h-3.5 w-3.5" /> Copy All
          </button>
        </>
      }
    >
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {(
              [
                ['v7', 'UUID v7 (Time-Ordered)'],
                ['v4', 'UUID v4 (Random)'],
                ['ulid', 'ULID (Sortable)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setKind(id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  kind === id ? 'bg-[var(--accent-primary)] text-white' : 'bg-[var(--bg-subtle)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs">
            <span>Count:</span>
            <input
              type="number"
              min={1}
              max={100}
              value={count}
              onChange={(e) => setCount(Math.min(100, Math.max(1, Number(e.target.value))))}
              className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1 font-mono-code"
            />
          </label>
        </div>

        <textarea
          readOnly
          value={list.join('\n')}
          rows={12}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs"
        />
      </div>
    </ToolShell>
  );
};
