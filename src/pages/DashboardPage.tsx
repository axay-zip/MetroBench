import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Code2,
  FileArchive,
  FileText,
  FileUp,
  Image as ImageIcon,
  Lock,
  Palette,
  Search,
  ShieldCheck,
  Table2,
  Type,
} from 'lucide-react';
import { CATEGORIES, TOOLS, getCategoryMeta, getToolMeta, type CategoryId } from '../data/tools';
import { useApp } from '../context/AppContext';
import { formatBytes, inspectFileMagic, type DetectedFileInfo } from '../lib/utils/fileDetect';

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

export const DashboardPage: React.FC = () => {
  const { openTool, navigate, setCommandOpen, favorites } = useApp();
  const [dragging, setDragging] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const [detected, setDetected] = useState<DetectedFileInfo | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setDroppedFile(file);
    const info = await inspectFileMagic(file);
    setDetected(info);
  };

  const popularTools = TOOLS.filter((t) => t.popularRank !== undefined).sort(
    (a, b) => (a.popularRank || 99) - (b.popularRank || 99)
  );
  const pinnedTools = favorites
    .map((id) => getToolMeta(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-8">
      {/* Light-weight Metro Header */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="text-3xl font-light text-[var(--text-primary)] tracking-tight">
            All tools
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {TOOLS.length} browser tools that run locally on your machine. No files leave your device.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-2 border border-[#0078d7] bg-[#0078d7] px-4 text-sm font-semibold text-white hover:opacity-90"
          >
            <Search className="h-4 w-4" />
            <span>Find a tool</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ kind: 'pqc-compliance' })}
            className="min-h-[44px] inline-flex items-center gap-2 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--text-primary)] hover:border-[#0078d7]"
          >
            <ShieldCheck className="h-4 w-4 text-[var(--accent-emerald)]" />
            <span>Security check</span>
          </button>
        </div>
      </section>

      {/* Universal Local Drop Strip */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f) handleFile(f);
        }}
        className={`border border-dashed p-4 transition-colors ${
          dragging
            ? 'border-[#0078d7] bg-[var(--accent-primary-soft)]'
            : 'border-[var(--border-strong)] bg-[var(--bg-subtle)]'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />

        {!detected || !droppedFile ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <FileUp className="h-5 w-5 text-[#0078d7] shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  Drop any file to detect its format
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Reads magic bytes in browser memory for PDF, PNG, JPEG, SVG, ZIP, JSON, CSV, or encrypted files.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:border-[#0078d7]"
            >
              Choose file
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)]">
                  {detected.name} — {detected.detectedType}
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  {formatBytes(detected.size)} · Entropy {detected.entropy} b/B
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDroppedFile(null);
                  setDetected(null);
                }}
                className="min-h-[44px] px-3 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Clear
              </button>
            </div>

            {detected.extensionMismatch && (
              <div className="border border-[#8a5300] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[#8a5300] dark:text-[#fce100]">
                Warning: File header does not match its file extension.
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {detected.recommendedToolIds.map((id) => {
                const tool = getToolMeta(id);
                if (!tool) return null;
                return (
                  <button
                    type="button"
                    key={id}
                    onClick={() => openTool(id, droppedFile)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 border border-[#0078d7] bg-[#0078d7] px-3 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <span>Open in {tool.name}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Pinned Tools */}
      {pinnedTools.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-light text-[var(--text-primary)]">Pinned</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
            {pinnedTools.map((tool) => {
              const cat = getCategoryMeta(tool.category);
              return (
                <button
                  type="button"
                  key={tool.id}
                  onClick={() => openTool(tool.id)}
                  className="min-h-[112px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-left hover:border-[#0078d7] hover:bg-[var(--bg-surface)] flex flex-col justify-between"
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
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {tool.name}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                      {tool.shortDesc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Popular Tools Grid (auto-fit, min 220px) */}
      <section className="space-y-3">
        <h2 className="text-xl font-light text-[var(--text-primary)]">Popular tools</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          {popularTools.map((tool) => {
            const cat = getCategoryMeta(tool.category);
            return (
              <button
                type="button"
                key={tool.id}
                onClick={() => openTool(tool.id)}
                className="min-h-[112px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-left hover:border-[#0078d7] hover:bg-[var(--bg-surface)] flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#0078d7]">{CAT_ICONS[tool.category]}</span>
                  {tool.pqcTag ? (
                    <span className="border border-[var(--accent-emerald)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent-emerald)]">
                      {tool.pqcTag}
                    </span>
                  ) : (
                    <span className="border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)]">
                      {cat.name}
                    </span>
                  )}
                </div>
                <div className="mt-2">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {tool.name}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                    {tool.shortDesc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tool Groups (auto-fit, min 220px) */}
      <section className="space-y-3 pb-4">
        <h2 className="text-xl font-light text-[var(--text-primary)]">Tool groups</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
          {CATEGORIES.map((cat) => {
            const count = TOOLS.filter((t) => t.category === cat.id).length;
            return (
              <button
                type="button"
                key={cat.id}
                onClick={() => navigate({ kind: 'category', categoryId: cat.id })}
                className="min-h-[116px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left hover:border-[#0078d7] flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[#0078d7]">{CAT_ICONS[cat.id]}</span>
                  <span className="text-xs text-[var(--text-muted)]">{count} tools</span>
                </div>
                <div className="mt-2">
                  <div className="text-base font-semibold text-[var(--text-primary)]">
                    {cat.name}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-2">
                    {cat.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
