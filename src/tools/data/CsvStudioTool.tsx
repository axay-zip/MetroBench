import React, { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { useApp } from '../../context/AppContext';
import { triggerDownload } from '../../lib/utils/fileDetect';

const SAMPLE_CSV = `id,service,algorithm,quantum_safe,latency_ms
1,auth-gateway,ML-DSA-87,true,2.4
2,edge-tls,X25519MLKEM768,true,1.1
3,legacy-api,RSA-2048,false,8.9
4,archive-vault,ML-KEM-1024,true,3.2`;

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cur);
      cur = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cur);
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cur = '';
    } else {
      cur += ch;
    }
  }
  row.push(cur);
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export const CsvStudioTool: React.FC = () => {
  const { pendingFile, clearPendingFile } = useApp();
  const [raw, setRaw] = useState(SAMPLE_CSV);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (pendingFile) {
      pendingFile.text().then(setRaw);
      clearPendingFile();
    }
  }, [pendingFile]);

  const parsed = useMemo(() => {
    const rows = parseCsv(raw);
    const headers = rows[0] || [];
    const data = rows.slice(1);
    const filtered = search.trim()
      ? data.filter((r) => r.some((cell) => cell.toLowerCase().includes(search.toLowerCase())))
      : data;
    return { headers, data, filtered };
  }, [raw, search]);

  const exportJson = () => {
    const objs = parsed.filtered.map((row) => {
      const o: Record<string, string> = {};
      parsed.headers.forEach((h, i) => {
        o[h || `col_${i}`] = row[i] ?? '';
      });
      return o;
    });
    triggerDownload(
      new Blob([JSON.stringify(objs, null, 2)], { type: 'application/json' }),
      'table-export.json'
    );
  };

  return (
    <ToolShell
      toolId="csv-studio"
      actions={
        <button
          onClick={exportJson}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white"
        >
          <Download className="h-3.5 w-3.5" /> Export JSON
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-[var(--text-secondary)]">CSV Input</span>
            <label className="cursor-pointer text-[var(--accent-primary)] hover:underline">
              Load .csv
              <input
                type="file"
                accept=".csv,.tsv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) f.text().then(setRaw);
                }}
              />
            </label>
          </div>
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={14}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs"
          />
        </div>

        <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono-code text-[var(--text-muted)]">
              {parsed.headers.length} columns · {parsed.filtered.length} / {parsed.data.length} rows
            </div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter rows..."
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="overflow-auto max-h-96 rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] font-semibold">
                <tr>
                  {parsed.headers.map((h, i) => (
                    <th key={i} className="px-3 py-2 border-b border-[var(--border-subtle)]">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {parsed.filtered.slice(0, 200).map((row, ri) => (
                  <tr key={ri} className="hover:bg-[var(--bg-subtle)]/60">
                    {parsed.headers.map((_, ci) => (
                      <td key={ci} className="px-3 py-2 font-mono-code text-[var(--text-secondary)]">
                        {row[ci] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ToolShell>
  );
};
