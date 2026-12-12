import React from 'react';
import {
  Code2,
  FileArchive,
  FileText,
  Image as ImageIcon,
  Lock,
  Palette,
  Table2,
  Type,
} from 'lucide-react';
import { getCategoryMeta, type CategoryId, type ToolMeta } from '../data/tools';
import { useApp } from '../context/AppContext';
import { PinToolButton } from './PinToolButton';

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

export const ToolCard: React.FC<{ tool: ToolMeta }> = ({ tool }) => {
  const { openTool } = useApp();
  const cat = getCategoryMeta(tool.category);

  return (
    <div className="relative flex min-h-[112px] flex-col border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[#0078d7] hover:bg-[var(--bg-surface)]">
      <PinToolButton toolId={tool.id} className="absolute right-0 top-0 z-10" />
      <button
        type="button"
        onClick={() => openTool(tool.id)}
        className="flex min-h-[112px] flex-1 flex-col justify-between p-3.5 pr-12 text-left"
      >
        <div className="flex items-center gap-2 pr-2">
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
          <div className="text-sm font-semibold text-[var(--text-primary)]">{tool.name}</div>
          <div className="mt-0.5 truncate text-xs text-[var(--text-muted)]">{tool.shortDesc}</div>
        </div>
      </button>
    </div>
  );
};
