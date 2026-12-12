import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, ShieldCheck, X } from 'lucide-react';
import { CATEGORIES, TOOLS, getCategoryMeta } from '../data/tools';
import { useApp } from '../context/AppContext';

export const CommandPalette: React.FC = () => {
  const { commandOpen, setCommandOpen, openTool, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS.slice(0, 10);
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortDesc.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.includes(q)) ||
        t.category.includes(q)
    ).slice(0, 12);
  }, [query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [results.length, query]);

  if (!commandOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setCommandOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      openTool(results[activeIdx].id);
      setCommandOpen(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-16"
      onClick={() => setCommandOpen(false)}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Find a tool"
        className="w-full max-w-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Tab' && dialogRef.current) {
            const items = [...dialogRef.current.querySelectorAll<HTMLElement>('button, input')].filter(
              (el) => !el.hasAttribute('disabled')
            );
            const first = items[0];
            const last = items[items.length - 1];
            if (first && last && e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (first && last && !e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }
          handleKeyDown(e);
        }}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3">
          <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a tool, file type, or standard..."
            className="w-full min-h-[44px] bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            title="Close search"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {!query.trim() && (
            <div className="p-2 border-b border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5 bg-[var(--bg-subtle)]">
              <button
                type="button"
                onClick={() => {
                  navigate({ kind: 'pqc-compliance' });
                  setCommandOpen(false);
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 border border-[var(--accent-emerald)] bg-[var(--bg-canvas)] px-3 text-xs font-semibold text-[var(--accent-emerald)] hover:bg-[var(--accent-primary-soft)]"
              >
                <ShieldCheck className="h-4 w-4" />
                Security check
              </button>
              {CATEGORIES.slice(0, 5).map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => {
                    navigate({ kind: 'category', categoryId: cat.id });
                    setCommandOpen(false);
                  }}
                  className="min-h-[44px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-secondary)] hover:border-[#0078d7] hover:text-[var(--text-primary)]"
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              No tools matched &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div>
              {results.map((tool, idx) => {
                const cat = getCategoryMeta(tool.category);
                const selected = idx === activeIdx;
                return (
                  <button
                    type="button"
                    key={tool.id}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      openTool(tool.id);
                      setCommandOpen(false);
                    }}
                    className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-4 py-2 text-left border-l-[3px] border-b border-b-[var(--border-subtle)] ${
                      selected
                        ? 'border-l-[#0078d7] bg-[var(--accent-primary-soft)]'
                        : 'border-l-transparent hover:bg-[var(--accent-primary-soft)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {tool.name}
                        </span>
                        <span className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)]">
                          {cat.name}
                        </span>
                        {tool.pqcTag && (
                          <span className="border border-[var(--accent-emerald)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-emerald)]">
                            {tool.pqcTag}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                        {tool.shortDesc}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-4">
            <span>Up/Down Move</span>
            <span>Enter Open</span>
            <span>Esc Close</span>
          </div>
          <span>Offline · Local only</span>
        </div>
      </div>
    </div>
  );
};
