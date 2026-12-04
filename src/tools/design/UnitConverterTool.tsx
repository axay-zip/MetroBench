import React, { useState } from 'react';
import { ToolShell } from '../../components/ToolShell';

export const UnitConverterTool: React.FC = () => {
  const [bytesVal, setBytesVal] = useState(1048576);
  const [pxVal, setPxVal] = useState(16);
  const [rootPx, setRootPx] = useState(16);

  return (
    <ToolShell toolId="unit-converter">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-sm font-bold">Data Storage (SI Decimal vs IEC Binary)</h2>
          <label className="block text-xs">
            <span className="text-[var(--text-secondary)]">Bytes</span>
            <input
              type="number"
              min={0}
              value={bytesVal}
              onChange={(e) => setBytesVal(Math.max(0, Number(e.target.value)))}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono-code">
            <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">Bits: {(bytesVal * 8).toLocaleString()}</div>
            <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">KB (10³): {(bytesVal / 1e3).toFixed(4)}</div>
            <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">KiB (2¹⁰): {(bytesVal / 1024).toFixed(4)}</div>
            <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">MB (10⁶): {(bytesVal / 1e6).toFixed(4)}</div>
            <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">MiB (2²⁰): {(bytesVal / 1048576).toFixed(4)}</div>
            <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">GiB (2³⁰): {(bytesVal / 1073741824).toFixed(6)}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-sm font-bold">CSS Typography Units (px ↔ rem)</h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label>
              <span>Pixels (px)</span>
              <input
                type="number"
                value={pxVal}
                onChange={(e) => setPxVal(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code"
              />
            </label>
            <label>
              <span>Root Base (px)</span>
              <input
                type="number"
                min={1}
                value={rootPx}
                onChange={(e) => setRootPx(Math.max(1, Number(e.target.value)))}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code"
              />
            </label>
          </div>
          <div className="rounded-xl bg-[var(--bg-subtle)] p-3 font-mono-code text-sm">
            {pxVal}px = {(pxVal / rootPx).toFixed(4)}rem = {((pxVal / rootPx) * 100).toFixed(1)}%
          </div>
        </div>
      </div>
    </ToolShell>
  );
};
