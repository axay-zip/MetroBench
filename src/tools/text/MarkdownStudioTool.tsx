import React, { useMemo, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { ToolShell } from '../../components/ToolShell';
import { SplitPane } from '../../components/SplitPane';
import { useApp } from '../../context/AppContext';
import { triggerDownload } from '../../lib/utils/fileDetect';

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderMarkdownSafe(md: string): string {
  const lines = md.split('\n');
  const out: string[] = [];
  let inCode = false;

  for (const line of lines) {
    if (line.startsWith('```')) {
      out.push(
        inCode
          ? '</code></pre>'
          : '<pre class="p-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono-code text-xs overflow-x-auto"><code>'
      );
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      out.push(escapeHtml(line));
      continue;
    }

    let safe = escapeHtml(line)
      .replace(
        /`([^`]+)`/g,
        '<code class="px-1 py-0.5 bg-[var(--bg-surface)] font-mono-code text-xs">$1</code>'
      )
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');

    if (safe.startsWith('### ')) out.push(`<h3 class="text-base font-semibold mt-3">${safe.slice(4)}</h3>`);
    else if (safe.startsWith('## ')) out.push(`<h2 class="text-lg font-light mt-4">${safe.slice(3)}</h2>`);
    else if (safe.startsWith('# ')) out.push(`<h1 class="text-2xl font-light mt-2">${safe.slice(2)}</h1>`);
    else if (safe.startsWith('- ')) out.push(`<li class="ml-5 list-disc">${safe.slice(2)}</li>`);
    else if (safe.trim() === '') out.push('<br />');
    else out.push(`<p class="leading-relaxed">${safe}</p>`);
  }
  return out.join('\n');
}

export const MarkdownStudioTool: React.FC = () => {
  const { showToast } = useApp();
  const [md, setMd] = useState(
    '# MetroBench Release Notes\n\nEverything runs **100% locally** inside browser memory.\n\n## Security Highlights\n- NIST FIPS 203 `ML-KEM-1024`\n- NIST FIPS 204 `ML-DSA-87`\n- Zero network uploads\n\n```ts\nconst safe = true;\n```'
  );

  const html = useMemo(() => renderMarkdownSafe(md), [md]);
  const words = md.trim() ? md.trim().split(/\s+/).length : 0;

  return (
    <ToolShell
      toolId="markdown-studio"
      actions={
        <>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(html);
              showToast('Copied HTML');
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-3 text-xs text-[var(--text-primary)] hover:bg-[var(--accent-primary-soft)]"
          >
            <Copy className="h-4 w-4" /> Copy HTML
          </button>
          <button
            type="button"
            onClick={() => {
              triggerDownload(new Blob([md], { type: 'text/markdown' }), 'document.md');
              showToast('Saved document.md');
            }}
            className="min-h-[44px] inline-flex items-center gap-2 px-3 text-xs font-semibold text-[#0078d7] hover:bg-[var(--accent-primary-soft)]"
          >
            <Download className="h-4 w-4" /> Save File
          </button>
        </>
      }
    >
      <SplitPane
        left={
          <div className="flex flex-col flex-1">
            <div className="flex justify-between text-xs text-[var(--text-muted)] mb-2">
              <span className="font-semibold">Markdown</span>
              <span>{words} words</span>
            </div>
            <textarea
              value={md}
              onChange={(e) => setMd(e.target.value)}
              rows={15}
              className="w-full flex-1 border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono-code text-xs outline-none"
            />
          </div>
        }
        right={
          <div className="flex flex-col flex-1">
            <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">Preview</div>
            <div className="flex-1 overflow-auto max-h-[420px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-sm space-y-1.5">
              <div dangerouslySetInnerHTML={{ __html: html }} />
            </div>
          </div>
        }
      />
    </ToolShell>
  );
};
