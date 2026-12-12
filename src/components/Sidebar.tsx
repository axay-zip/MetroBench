import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  FileArchive,
  FileText,
  Home,
  Image as ImageIcon,
  Lock,
  Palette,
  Search,
  ShieldCheck,
  Star,
  Table2,
  Type,
  X,
} from 'lucide-react';
import { CATEGORIES, TOOLS, type CategoryId } from '../data/tools';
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

export const Sidebar: React.FC = () => {
  const {
    view,
    navigate,
    openTool,
    sidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
    favorites,
    recentTools,
  } = useApp();

  const [expandedCat, setExpandedCat] = useState<CategoryId | null>('pqc');
  const [sidebarQuery, setSidebarQuery] = useState('');

  useEffect(() => {
    if (view.kind === 'tool') setSidebarQuery('');
  }, [view]);

  const matchedTools = useMemo(() => {
    const q = sidebarQuery.trim().toLowerCase();
    if (!q) return null;
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortDesc.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.includes(q))
    );
  }, [sidebarQuery]);

  const renderPane = (isMobileOverlay: boolean) => {
    const collapsed = !isMobileOverlay && sidebarCollapsed;

    return (
      <div className="flex h-full flex-col bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] select-none">
        {isMobileOverlay && (
          <div className="h-12 flex items-center justify-between px-3 border-b border-[var(--border-subtle)] shrink-0">
            <span className="text-sm font-semibold text-[var(--text-primary)]">MetroBench</span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--accent-primary-soft)]"
              title="Close menu"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Top Search Box inside Sidebar */}
        {!collapsed && (
          <div className="p-2 border-b border-[var(--border-subtle)] shrink-0">
            <div className="relative flex items-center">
              <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-2.5 pointer-events-none" />
              <input
                type="search"
                value={sidebarQuery}
                onChange={(e) => setSidebarQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && matchedTools && matchedTools.length > 0) {
                    openTool(matchedTools[0].id);
                  }
                }}
                placeholder="Find a tool"
                aria-label="Find a tool"
                className="w-full min-h-[44px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] pl-9 pr-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>
          </div>
        )}

        {/* Primary Links */}
        <div className="shrink-0">
          <NavRow
            icon={<Home className="h-4 w-4" />}
            label="All tools"
            active={view.kind === 'dashboard'}
            collapsed={collapsed}
            onClick={() => navigate({ kind: 'dashboard' })}
          />
          <NavRow
            icon={<Star className="h-4 w-4" />}
            label="Pinned"
            badge={favorites.length}
            active={view.kind === 'favorites'}
            collapsed={collapsed}
            onClick={() => navigate({ kind: 'favorites' })}
          />
          <NavRow
            icon={<Clock className="h-4 w-4" />}
            label="Recently used"
            badge={recentTools.length}
            active={view.kind === 'recent'}
            collapsed={collapsed}
            onClick={() => navigate({ kind: 'recent' })}
          />
          <NavRow
            icon={<ShieldCheck className="h-4 w-4 text-[var(--accent-emerald)]" />}
            label="Security check"
            active={view.kind === 'pqc-compliance'}
            collapsed={collapsed}
            onClick={() => navigate({ kind: 'pqc-compliance' })}
          />
        </div>

        {/* Scrollable Category / Filtered Tool List */}
        <div className="flex-1 overflow-y-auto border-t border-[var(--border-subtle)]">
          {matchedTools && !collapsed ? (
            <div className="py-1">
              <div className="px-3 py-2 text-xs font-semibold text-[var(--text-muted)]">
                Matches ({matchedTools.length})
              </div>
              {matchedTools.length === 0 ? (
                <div className="px-3 py-3 text-xs text-[var(--text-muted)]">
                  No matching tools.
                </div>
              ) : (
                matchedTools.map((tool) => {
                  const active = view.kind === 'tool' && view.toolId === tool.id;
                  return (
                    <button
                      type="button"
                      key={tool.id}
                      onClick={() => openTool(tool.id)}
                      className={`w-full min-h-[44px] px-3 flex items-center text-left text-sm border-l-[3px] ${
                        active
                          ? 'border-[#0078d7] bg-[var(--accent-primary-soft)] font-semibold text-[var(--text-primary)]'
                          : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="truncate">{tool.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          ) : (
            <div className="py-1">
              {!collapsed && (
                <div className="px-3 pt-2.5 pb-1 text-xs font-semibold text-[var(--text-muted)]">
                  Tool groups
                </div>
              )}

              {CATEGORIES.map((cat) => {
                const catTools = TOOLS.filter((t) => t.category === cat.id);
                const isCatActive = view.kind === 'category' && view.categoryId === cat.id;
                const isExpanded = expandedCat === cat.id && !collapsed;

                return (
                  <div key={cat.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (collapsed) {
                          navigate({ kind: 'category', categoryId: cat.id });
                        } else {
                          setExpandedCat(isExpanded ? null : cat.id);
                          navigate({ kind: 'category', categoryId: cat.id });
                        }
                      }}
                      title={cat.name}
                      aria-label={cat.name}
                      className={`group relative w-full min-h-[44px] flex items-center border-l-[3px] text-sm ${
                        collapsed ? 'justify-center px-0' : 'justify-between pl-2.5 pr-3'
                      } ${
                        isCatActive
                          ? 'border-[#0078d7] bg-[var(--accent-primary-soft)] font-semibold text-[var(--text-primary)]'
                          : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="shrink-0 text-[#0078d7]">{CAT_ICONS[cat.id]}</span>
                        {!collapsed && <span className="truncate">{cat.name}</span>}
                      </span>
                      {!collapsed && (
                        <span className="flex items-center gap-1 shrink-0 text-xs text-[var(--text-muted)]">
                          <span>{catTools.length}</span>
                          {isExpanded ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                      )}

                      {collapsed && (
                        <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 absolute left-[48px] top-1/2 -translate-y-1/2 z-40 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)] whitespace-nowrap">
                          {cat.name}
                        </span>
                      )}
                    </button>

                    {isExpanded && (
                      <div className="bg-[var(--bg-subtle)] border-y border-[var(--border-subtle)]">
                        {catTools.map((tool) => {
                          const activeTool = view.kind === 'tool' && view.toolId === tool.id;
                          return (
                            <button
                              type="button"
                              key={tool.id}
                              onClick={() => openTool(tool.id)}
                              className={`w-full min-h-[44px] pl-9 pr-3 flex items-center text-left text-sm border-l-[3px] ${
                                activeTool
                                  ? 'border-[#0078d7] bg-[var(--accent-primary-soft)] font-semibold text-[var(--text-primary)]'
                                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <span className="truncate">{tool.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Offline Status */}
        {!collapsed && (
          <div className="border-t border-[var(--border-subtle)] p-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate({ kind: 'pqc-compliance' })}
              className="w-full min-h-[44px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left hover:border-[#0078d7]"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--accent-emerald)]">
                <span>Offline mode</span>
                <span className="font-mono-code text-[11px]">FIPS 203/4/5</span>
              </div>
              <div className="text-xs text-[var(--text-muted)] truncate">
                No files leave this device
              </div>
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop / Tablet Sidebar (>= 768px): 240px expanded or 48px icon rail */}
      <aside
        className={`hidden md:block shrink-0 ${
          sidebarCollapsed ? 'w-[48px]' : 'w-[240px]'
        }`}
      >
        {renderPane(false)}
      </aside>

      {/* Mobile Overlay Drawer (< 768px) */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex md:hidden bg-black/45"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside className="w-[240px] h-full" onClick={(e) => e.stopPropagation()}>
            {renderPane(true)}
          </aside>
        </div>
      )}
    </>
  );
};

const NavRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  badge?: number;
  active: boolean;
  collapsed: boolean;
  onClick: () => void;
}> = ({ icon, label, badge, active, collapsed, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    aria-label={label}
    className={`group relative w-full min-h-[44px] flex items-center border-l-[3px] text-sm ${
      collapsed ? 'justify-center px-0' : 'justify-between pl-2.5 pr-3'
    } ${
      active
        ? 'border-[#0078d7] bg-[var(--accent-primary-soft)] font-semibold text-[var(--text-primary)]'
        : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--text-primary)]'
    }`}
  >
    <span className="flex items-center gap-3 min-w-0">
      <span className="shrink-0">{icon}</span>
      {!collapsed && <span className="truncate">{label}</span>}
    </span>
    {!collapsed && typeof badge === 'number' && badge > 0 && (
      <span className="font-mono-code text-xs text-[var(--text-muted)]">{badge}</span>
    )}

    {collapsed && (
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 absolute left-[48px] top-1/2 -translate-y-1/2 z-40 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)] whitespace-nowrap">
        {label}
      </span>
    )}
  </button>
);
