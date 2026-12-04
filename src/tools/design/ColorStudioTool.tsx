import React, { useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export const ColorStudioTool: React.FC = () => {
  const [fg, setFg] = useState('#FFFFFF');
  const [bg, setBg] = useState('#0078D7');
  const [gradEnd, setGradEnd] = useState('#107C10');
  const [angle, setAngle] = useState(135);

  const ratio = useMemo(() => {
    const l1 = luminance(hexToRgb(fg));
    const l2 = luminance(hexToRgb(bg));
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
  }, [fg, bg]);

  const gradientCss = `linear-gradient(${angle}deg, ${bg}, ${gradEnd})`;

  return (
    <ToolShell toolId="color-studio">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">WCAG Contrast Checker</h2>
            <span className="font-mono-code text-sm font-bold text-emerald-600 dark:text-emerald-300">
              {ratio}:1 ({ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fail'})
            </span>
          </div>

          <div
            className="rounded-xl p-6 text-center font-bold text-lg border border-[var(--border-subtle)]"
            style={{ backgroundColor: bg, color: fg }}
          >
            MetroBench Accessible Preview Text
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span>Foreground</span>
              <div className="flex gap-2">
                <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
                <input
                  value={fg}
                  onChange={(e) => setFg(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1 font-mono-code"
                />
              </div>
            </label>
            <label className="space-y-1">
              <span>Background</span>
              <div className="flex gap-2">
                <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
                <input
                  value={bg}
                  onChange={(e) => setBg(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1 font-mono-code"
                />
              </div>
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">CSS Gradient Builder</h2>
            <button
              onClick={() => navigator.clipboard.writeText(`background: ${gradientCss};`)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs"
            >
              <Copy className="h-3 w-3" /> Copy CSS
            </button>
          </div>
          <div className="h-28 rounded-xl border border-[var(--border-subtle)]" style={{ background: gradientCss }} />
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span>End Color</span>
              <input type="color" value={gradEnd} onChange={(e) => setGradEnd(e.target.value)} className="block" />
            </label>
            <label className="space-y-1">
              <span>Angle: {angle}°</span>
              <input
                type="range"
                min={0}
                max={360}
                value={angle}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="w-full"
              />
            </label>
          </div>
          <div className="rounded-xl bg-[var(--bg-subtle)] p-2.5 font-mono-code text-xs">
            background: {gradientCss};
          </div>
        </div>
      </div>
    </ToolShell>
  );
};
