import React, { useMemo, useState } from 'react';
import { ToolShell } from '../../components/ToolShell';

function explainCron(expr: string): string {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) return 'Standard cron requires 5 fields: minute hour day-of-month month day-of-week.';
  const [min, hr, dom, mon, dow] = parts;
  if (expr.trim() === '* * * * *') return 'Runs every minute.';
  return `Runs at minute "${min}", hour "${hr}", day-of-month "${dom}", month "${mon}", day-of-week "${dow}".`;
}

export const TimeCronTool: React.FC = () => {
  const [epochInput, setEpochInput] = useState(String(Math.floor(Date.now() / 1000)));
  const [cron, setCron] = useState('0 */6 * * 1-5');

  const dateInfo = useMemo(() => {
    const num = Number(epochInput.trim());
    if (!Number.isFinite(num)) return null;
    const ms = Math.abs(num) > 1e12 ? num : num * 1000;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    return {
      iso: d.toISOString(),
      utc: d.toUTCString(),
      local: d.toLocaleString(),
      sec: Math.floor(ms / 1000),
      ms: Math.floor(ms),
    };
  }, [epochInput]);

  return (
    <ToolShell
      toolId="time-cron"
      actions={
        <button
          onClick={() => setEpochInput(String(Math.floor(Date.now() / 1000)))}
          className="rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
        >
          Set Now
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-sm font-bold">Unix Epoch Converter</h2>
          <input
            value={epochInput}
            onChange={(e) => setEpochInput(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code text-sm"
          />
          {dateInfo ? (
            <div className="space-y-2 text-xs font-mono-code">
              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">ISO-8601: {dateInfo.iso}</div>
              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">UTC: {dateInfo.utc}</div>
              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">Local: {dateInfo.local}</div>
              <div className="rounded-lg bg-[var(--bg-subtle)] p-2.5">
                Seconds: {dateInfo.sec} · Milliseconds: {dateInfo.ms}
              </div>
            </div>
          ) : (
            <div className="text-xs text-rose-500">Invalid Unix timestamp</div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <h2 className="text-sm font-bold">Cron Schedule Explainer</h2>
          <input
            value={cron}
            onChange={(e) => setCron(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code text-sm"
          />
          <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-primary)]">
            {explainCron(cron)}
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {['*/5 * * * *', '0 9 * * 1-5', '0 0 1 * *'].map((preset) => (
              <button
                key={preset}
                onClick={() => setCron(preset)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono-code"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>
    </ToolShell>
  );
};
