import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { TOOLS, getCategoryMeta, getToolMeta } from '../data/tools';
import { useApp } from '../context/AppContext';

export const ToolShell: React.FC<{
  toolId: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ toolId, actions, children }) => {
  const { openTool } = useApp();
  const tool = getToolMeta(toolId);
  if (!tool) return null;
  const cat = getCategoryMeta(tool.category);
  const related = TOOLS.filter((t) => t.category === tool.category && t.id !== tool.id).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 space-y-4">
      {/* Metro Tool Title Header */}
      <div className="border-b border-[var(--border-subtle)] pb-3 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#0078d7]">{cat.name}</span>
            {tool.pqcTag && (
              <span className="inline-flex items-center gap-1 border border-[var(--accent-emerald)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-emerald)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {tool.pqcTag}
              </span>
            )}
            <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
              {tool.inputTypes.join(' · ')}
            </span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-light text-[var(--text-primary)]">
            {tool.name}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">{tool.shortDesc}</p>
        </div>
      </div>

      {/* Windows-style Flat Command Bar (when actions exist) */}
      {actions && (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2 py-1 flex flex-wrap items-center gap-1">
          {actions}
        </div>
      )}

      {/* Main Tool Workspace */}
      <div>{children}</div>

      {/* Flat Metro Footer Status & Related Tools */}
      <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[var(--text-muted)]">
          <span className="h-2 w-2 bg-[var(--accent-emerald)]" />
          <span>Runs locally in this browser · No files uploaded</span>
        </div>
        {related.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[var(--text-muted)] mr-1">Related:</span>
            {related.map((r) => (
              <button
                type="button"
                key={r.id}
                onClick={() => openTool(r.id)}
                className="min-h-[44px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-secondary)] hover:border-[#0078d7] hover:text-[var(--text-primary)]"
              >
                {r.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
