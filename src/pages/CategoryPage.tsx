import React, { useMemo, useState } from 'react';
import {
  Code2,
  FileArchive,
  FileText,
  Image as ImageIcon,
  Lock,
  Palette,
  Search,
  Table2,
  Type,
} from 'lucide-react';
import { TOOLS, getCategoryMeta, type CategoryId } from '../data/tools';
import { useApp } from '../context/AppContext';

const CAT_ICONS: Record<CategoryId, React.ReactNode> = {
  pqc: <Lock className="h-4 w-4" />,
  images: <ImageIcon className="h-4 w-4" />,
  pdf: <FileText className="h-4 w-4" />,
  developer: <Code2 className="h-4 w-4" />,
  data: <Table2 className="h-4 w-4" />,
  text: <Type className="h-4 w-4" />,
  design: <Palette className="h-4 w-4" />,
  files: <FileArchive className="h-4 w-4" />,
};

export const CategoryPage: React.FC<{
  mode: 'category' | 'favorites' | 'recent';
  categoryId?: CategoryId;
}> = ({ mode, categoryId }) => {
  const { openTool, favorites, recentTools } = useApp();
  const [filter, setFilter] = useState('');
  const [sortBy, setSortBy] = useState<'recommended' | 'az'>('recommended');

  const category = categoryId ? getCategoryMeta(categoryId) : null;

  const baseTools = useMemo(() => {
    if (mode === 'favorites') {
      return TOOLS.filter((t) => favorites.includes(t.id));
    }
    if (mode === 'recent') {
      return recentTools
        .map((id) => TOOLS.find((t) => t.id === id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));
    }
    return TOOLS.filter((t) => t.category === categoryId);
  }, [mode, categoryId, favorites, recentTools]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = q
      ? baseTools.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.shortDesc.toLowerCase().includes(q) ||
            t.tags.some((tag) => tag.includes(q))
        )
      : baseTools;
    if (sortBy === 'az') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [baseTools, filter, sortBy]);

  const title =
    mode === 'favorites'
      ? 'Pinned'
      : mode === 'recent'
        ? 'Recently used'
        : category?.name || 'Tools';

  const subtitle =
    mode === 'favorites'
      ? 'Tools you pinned in this browser.'
      : mode === 'recent'
        ? 'Tools you opened recently in this browser.'
        : category?.description || '';

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-light text-[var(--text-primary)]">{title}</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={`Filter ${baseTools.length} tools`}
              className="min-h-[44px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="inline-flex border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => setSortBy('recommended')}
              className={`min-h-[44px] px-3 text-xs font-semibold border-b-2 ${
                sortBy === 'recommended'
                  ? 'border-[#0078d7] text-[var(--text-primary)] bg-[var(--bg-canvas)]'
                  : 'border-transparent text-[var(--text-muted)]'
              }`}
            >
              Default
            </button>
            <button
              type="button"
              onClick={() => setSortBy('az')}
              className={`min-h-[44px] px-3 text-xs font-semibold border-b-2 ${
                sortBy === 'az'
                  ? 'border-[#0078d7] text-[var(--text-primary)] bg-[var(--bg-canvas)]'
                  : 'border-transparent text-[var(--text-muted)]'
              }`}
            >
              A–Z
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center text-sm text-[var(--text-muted)]">
          No tools found here yet.
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          {filtered.map((tool) => {
            const cat = getCategoryMeta(tool.category);
            return (
              <button
                type="button"
                key={tool.id}
                onClick={() => openTool(tool.id)}
                className="min-h-[120px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-left hover:border-[#0078d7] hover:bg-[var(--bg-surface)] flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#0078d7]">{CAT_ICONS[tool.category]}</span>
                  {tool.pqcTag ? (
                    <span className="border border-[var(--accent-emerald)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-emerald)]">
                      {tool.pqcTag}
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--text-muted)]">{cat.name}</span>
                  )}
                </div>
                <div className="mt-2">
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">{tool.name}</h2>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate">
                    {tool.shortDesc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
