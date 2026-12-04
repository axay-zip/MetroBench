import React, { useEffect, useMemo, useState } from 'react';
import { AlignLeft, ArrowDownAZ, ChevronDown, Copy, Download, Minimize2 } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { SplitPane } from '../../components/SplitPane';
import { useApp } from '../../context/AppContext';
import { triggerDownload } from '../../lib/utils/fileDetect';

const SAMPLE_JSON = `{
  "service": "MetroBench",
  "mode": "offline-local",
  "pqc": {
    "kem": "ML-KEM-1024",
    "signature": "ML-DSA-87",
    "aead": "AES-256-GCM",
    "cnsa20": true
  },
  "metrics": [
    { "tool": "format-json", "latencyMs": 1.2 },
    { "tool": "encrypt-files", "latencyMs": 3.8 }
  ]
}`;

function sortKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      out[k] = sortKeysDeep((val as Record<string, unknown>)[k]);
    }
    return out;
  }
  return val;
}

function toYaml(val: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (val === null) return 'null';
  if (typeof val === 'boolean' || typeof val === 'number') return String(val);
  if (typeof val === 'string') {
    return /[:#\n"']/.test(val) || val === '' ? JSON.stringify(val) : val;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    return val
      .map((item) =>
        item && typeof item === 'object'
          ? `${pad}- ${toYaml(item, indent + 1).trimStart()}`
          : `${pad}- ${toYaml(item, indent + 1)}`
      )
      .join('\n');
  }
  const entries = Object.entries(val as Record<string, unknown>);
  if (entries.length === 0) return '{}';
  return entries
    .map(([k, v]) => {
      if (v && typeof v === 'object') {
        return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
      }
      return `${pad}${k}: ${toYaml(v, indent + 1)}`;
    })
    .join('\n');
}

function toCsv(val: unknown): string {
  const arr = Array.isArray(val) ? val : [val];
  if (arr.length === 0 || typeof arr[0] !== 'object' || arr[0] === null) {
    return 'value\n' + arr.map((v) => JSON.stringify(v)).join('\n');
  }
  const keys = Array.from(
    new Set(arr.flatMap((row) => (row && typeof row === 'object' ? Object.keys(row) : [])))
  );
  const escape = (s: unknown) => {
    const str = s === undefined ? '' : typeof s === 'object' ? JSON.stringify(s) : String(s);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const lines = [keys.join(',')];
  for (const row of arr) {
    const obj = (row || {}) as Record<string, unknown>;
    lines.push(keys.map((k) => escape(obj[k])).join(','));
  }
  return lines.join('\n');
}

const TreeNode: React.FC<{ label: string; value: unknown; depth?: number }> = ({
  label,
  value,
  depth = 0,
}) => {
  const [open, setOpen] = useState(depth < 2);
  const isObj = value !== null && typeof value === 'object';

  if (!isObj) {
    return (
      <div className="flex items-baseline gap-2 py-0.5 font-mono-code text-xs" style={{ paddingLeft: depth * 14 }}>
        <span className="text-[#0078d7]">{label}:</span>
        <span className="text-[var(--accent-emerald)] break-all">{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = Array.isArray(value)
    ? value.map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 py-1 font-mono-code text-xs hover:text-[#0078d7]"
        style={{ paddingLeft: depth * 14 }}
      >
        <span className="text-[var(--text-muted)]">{open ? '▾' : '▸'}</span>
        <span className="font-semibold text-[var(--text-primary)]">{label}</span>
        <span className="text-[11px] text-[var(--text-muted)]">
          {Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open && entries.map(([k, v]) => <TreeNode key={k} label={k} value={v} depth={depth + 1} />)}
    </div>
  );
};

export const JsonStudioTool: React.FC = () => {
  const { pendingFile, clearPendingFile, pendingText, clearPendingText, showToast } = useApp();
  const [raw, setRaw] = useState(SAMPLE_JSON);
  const [tab, setTab] = useState<'json' | 'tree' | 'yaml' | 'csv'>('json');
  const [indent, setIndent] = useState<number>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const [flyoutOpen, setFlyoutOpen] = useState(false);

  useEffect(() => {
    if (pendingFile) {
      pendingFile.text().then(setRaw);
      clearPendingFile();
    }
    if (pendingText !== null) {
      setRaw(pendingText);
      clearPendingText();
    }
  }, [pendingFile, pendingText]);

  const parsed = useMemo(() => {
    try {
      const val = JSON.parse(raw);
      return { ok: true as const, value: sortKeys ? sortKeysDeep(val) : val };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Invalid JSON' };
    }
  }, [raw, sortKeys]);

  const outputText = useMemo(() => {
    if (!parsed.ok) return '';
    if (tab === 'json') return JSON.stringify(parsed.value, null, indent);
    if (tab === 'yaml') return toYaml(parsed.value);
    if (tab === 'csv') return toCsv(parsed.value);
    return JSON.stringify(parsed.value, null, 2);
  }, [parsed, tab, indent]);

  const handleFormat = () => {
    if (!parsed.ok) return;
    setRaw(JSON.stringify(parsed.value, null, indent));
    showToast('Formatted JSON');
  };

  const handleMinify = () => {
    if (!parsed.ok) return;
    setRaw(JSON.stringify(parsed.value));
    showToast('Minified JSON');
  };

  const handleSort = () => {
    const next = !sortKeys;
    setSortKeys(next);
    if (parsed.ok) {
      const sorted = next ? sortKeysDeep(JSON.parse(raw)) : JSON.parse(raw);
      setRaw(JSON.stringify(sorted, null, indent));
    }
    showToast(next ? 'Sorted keys A–Z' : 'Restored original key order');
  };

  return (
    <ToolShell
      toolId="json-studio"
      actions={
        <div className="relative w-full flex flex-wrap items-center justify-between gap-1">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleFormat}
              className="min-h-[44px] inline-flex items-center gap-2 px-3 text-xs font-semibold text-[#0078d7] hover:bg-[var(--accent-primary-soft)]"
            >
              <AlignLeft className="h-4 w-4" />
              <span>Format</span>
            </button>
            <button
              type="button"
              onClick={handleMinify}
              className="min-h-[44px] inline-flex items-center gap-2 px-3 text-xs text-[var(--text-primary)] hover:bg-[var(--accent-primary-soft)]"
            >
              <Minimize2 className="h-4 w-4" />
              <span>Minify</span>
            </button>
            <button
              type="button"
              onClick={handleSort}
              className={`min-h-[44px] inline-flex items-center gap-2 px-3 text-xs hover:bg-[var(--accent-primary-soft)] ${
                sortKeys ? 'text-[#0078d7] font-semibold' : 'text-[var(--text-primary)]'
              }`}
            >
              <ArrowDownAZ className="h-4 w-4" />
              <span>Sort Keys</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(outputText || raw);
                showToast('Copied output to clipboard');
              }}
              className="min-h-[44px] inline-flex items-center gap-2 px-3 text-xs text-[var(--text-primary)] hover:bg-[var(--accent-primary-soft)]"
            >
              <Copy className="h-4 w-4" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={() => {
                triggerDownload(
                  new Blob([outputText || raw], { type: 'text/plain' }),
                  `data.${tab === 'yaml' ? 'yaml' : tab === 'csv' ? 'csv' : 'json'}`
                );
                showToast('Saved file locally');
              }}
              className="min-h-[44px] inline-flex items-center gap-2 px-3 text-xs text-[var(--text-primary)] hover:bg-[var(--accent-primary-soft)]"
            >
              <Download className="h-4 w-4" />
              <span>Save File</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFlyoutOpen((v) => !v)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 text-xs text-[var(--text-secondary)] hover:bg-[var(--accent-primary-soft)]"
            aria-expanded={flyoutOpen}
          >
            <span>Options</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {flyoutOpen && (
            <div className="absolute right-0 top-[46px] z-30 w-64 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 space-y-2">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Formatting options
              </div>
              <label className="min-h-[44px] flex items-center justify-between text-xs cursor-pointer">
                <span>Sort keys A–Z</span>
                <input
                  type="checkbox"
                  checked={sortKeys}
                  onChange={(e) => setSortKeys(e.target.checked)}
                />
              </label>
              <label className="min-h-[44px] flex items-center justify-between text-xs cursor-pointer">
                <span>4-space indent</span>
                <input
                  type="checkbox"
                  checked={indent === 4}
                  onChange={(e) => setIndent(e.target.checked ? 4 : 2)}
                />
              </label>
            </div>
          )}
        </div>
      }
    >
      {/* Metro Tabs with 2px Accent Underline */}
      <div className="border border-b-0 border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1" role="tablist">
          {(['json', 'tree', 'yaml', 'csv'] as const).map((t) => (
            <button
              type="button"
              role="tab"
              aria-selected={tab === t}
              key={t}
              onClick={() => setTab(t)}
              className={`min-h-[44px] px-4 text-sm border-b-2 transition-colors ${
                tab === t
                  ? 'border-[#0078d7] font-semibold text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <span
          className={`text-xs font-semibold ${
            parsed.ok ? 'text-[var(--accent-emerald)]' : 'text-[#d13438]'
          }`}
        >
          {parsed.ok ? 'Valid JSON' : 'Syntax error'}
        </span>
      </div>

      {/* Flat Metro Progress Bar */}
      <div className="h-[3px] w-full bg-[var(--border-subtle)]">
        <div
          className={`h-full ${parsed.ok ? 'bg-[#0078d7]' : 'bg-[#d13438]'}`}
          style={{ width: parsed.ok ? '100%' : '35%' }}
        />
      </div>

      {/* Draggable Split Panes (Stacks vertically below 768px) */}
      <SplitPane
        left={
          <div className="flex flex-col flex-1">
            <div className="flex items-center justify-between text-xs mb-2 text-[var(--text-muted)]">
              <span className="font-semibold">Input JSON</span>
              <span>{raw.length} chars</span>
            </div>
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              rows={16}
              placeholder="Paste JSON here or drop a .json file"
              className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs leading-relaxed outline-none"
            />
            {!parsed.ok && (
              <div className="mt-2 border border-[#d13438] bg-[var(--bg-subtle)] px-3 py-2 font-mono-code text-xs text-[#d13438]">
                {parsed.error}
              </div>
            )}
          </div>
        }
        right={
          <div className="flex flex-col flex-1">
            <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">
              Output ({tab})
            </div>
            {!parsed.ok ? (
              <div className="flex-1 flex items-center justify-center text-xs text-[var(--text-muted)]">
                Fix JSON syntax on the left to inspect {tab} output.
              </div>
            ) : tab === 'tree' ? (
              <div className="flex-1 max-h-[380px] overflow-auto border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                <TreeNode label="root" value={parsed.value} />
              </div>
            ) : (
              <textarea
                readOnly
                value={outputText}
                rows={16}
                className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs leading-relaxed"
              />
            )}
          </div>
        }
      />
    </ToolShell>
  );
};
