import React, { useEffect, useState } from 'react';
import { ChevronRight, Menu, Search, ShieldCheck, Star } from 'lucide-react';
import { getCategoryMeta, getToolMeta } from '../data/tools';
import { useApp } from '../context/AppContext';
import { getNetworkGuardStats, subscribeNetworkGuard } from '../lib/security/networkGuard';

export const TopBar: React.FC = () => {
  const {
    theme,
    toggleTheme,
    view,
    navigate,
    favorites,
    toggleFavorite,
    setCommandOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
  } = useApp();

  const [guardStats, setGuardStats] = useState(getNetworkGuardStats);

  useEffect(() => {
    return subscribeNetworkGuard(() => setGuardStats(getNetworkGuardStats()));
  }, []);

  const currentTool = view.kind === 'tool' ? getToolMeta(view.toolId) : undefined;
  const currentCategory =
    view.kind === 'category'
      ? getCategoryMeta(view.categoryId)
      : currentTool
        ? getCategoryMeta(currentTool.category)
        : undefined;

  const handleHamburger = () => {
    if (window.innerWidth < 768) {
      setMobileNavOpen(!mobileNavOpen);
    } else {
      setSidebarCollapsed(!sidebarCollapsed);
    }
  };

  return (
    <header className="h-12 shrink-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] pr-3 flex items-center justify-between gap-2">
      {/* Left: Windows Hamburger Button + MetroBench Title / Breadcrumb */}
      <div className="flex items-center min-w-0">
        <button
          type="button"
          onClick={handleHamburger}
          className="h-12 w-12 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--accent-primary-soft)] shrink-0"
          title="Toggle navigation pane"
          aria-label="Toggle navigation pane"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav className="flex items-center gap-1.5 pl-2 text-sm min-w-0" aria-label="Breadcrumb">
          <button
            type="button"
            onClick={() => navigate({ kind: 'dashboard' })}
            className="min-h-[44px] px-1.5 font-semibold text-[var(--text-primary)] hover:text-[#0078d7] shrink-0"
          >
            MetroBench
          </button>

          {view.kind === 'pqc-compliance' && (
            <>
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <span className="text-[var(--text-primary)] truncate">Security check</span>
            </>
          )}

          {view.kind === 'favorites' && (
            <>
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <span className="text-[var(--text-primary)] truncate">Pinned</span>
            </>
          )}

          {view.kind === 'recent' && (
            <>
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <span className="text-[var(--text-primary)] truncate">Recently used</span>
            </>
          )}

          {currentCategory && (
            <>
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <button
                type="button"
                onClick={() => navigate({ kind: 'category', categoryId: currentCategory.id })}
                className={`min-h-[44px] px-1 truncate ${
                  view.kind === 'category'
                    ? 'font-semibold text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {currentCategory.name}
              </button>
            </>
          )}

          {currentTool && (
            <>
              <ChevronRight className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <span className="font-semibold text-[var(--text-primary)] truncate">
                {currentTool.name}
              </span>
            </>
          )}
        </nav>
      </div>

      {/* Right: Windows Metro Controls (min 44px touch targets) */}
      <div className="flex items-center gap-1 shrink-0">
        {currentTool && (
          <button
            type="button"
            onClick={() => toggleFavorite(currentTool.id)}
            className={`min-h-[44px] px-3 inline-flex items-center gap-2 text-xs font-semibold hover:bg-[var(--accent-primary-soft)] ${
              favorites.includes(currentTool.id)
                ? 'text-[#0078d7]'
                : 'text-[var(--text-secondary)]'
            }`}
            title={favorites.includes(currentTool.id) ? 'Unpin tool' : 'Pin tool'}
            aria-label={favorites.includes(currentTool.id) ? 'Unpin tool' : 'Pin tool'}
          >
            <Star
              className={`h-4 w-4 ${favorites.includes(currentTool.id) ? 'fill-current' : ''}`}
            />
            <span className="hidden sm:inline">
              {favorites.includes(currentTool.id) ? 'Pinned' : 'Pin'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="hidden sm:inline-flex min-h-[44px] px-3 items-center gap-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--text-primary)]"
          title="Quick jump (Ctrl+K)"
        >
          <Search className="h-4 w-4" />
          <span>Find</span>
          <span className="font-mono-code text-[11px] text-[var(--text-muted)]">Ctrl+K</span>
        </button>

        <button
          type="button"
          onClick={() => navigate({ kind: 'pqc-compliance' })}
          className="min-h-[44px] px-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-emerald)] hover:bg-[var(--accent-primary-soft)]"
          title="Open security check"
        >
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span className="hidden md:inline">
            Offline · 0 B sent{guardStats.blockedRequests > 0 ? ` (${guardStats.blockedRequests} blocked)` : ''}
          </span>
        </button>

        {/* Metro Toggle Switch */}
        <button
          type="button"
          role="switch"
          aria-checked={theme === 'dark'}
          onClick={toggleTheme}
          className="min-h-[44px] px-2 inline-flex items-center gap-2 text-xs text-[var(--text-primary)] hover:bg-[var(--accent-primary-soft)]"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label={`Dark mode (${theme === 'dark' ? 'On' : 'Off'})`}
        >
          <span className="hidden sm:inline">{theme === 'dark' ? 'Dark' : 'Light'}</span>
          <span
            className={`relative inline-block h-5 w-10 border-2 transition-colors ${
              theme === 'dark'
                ? 'border-[#0078d7] bg-[#0078d7]'
                : 'border-[var(--text-muted)] bg-transparent'
            }`}
          >
            <span
              className={`absolute top-[3px] h-2.5 w-2.5 transition-all ${
                theme === 'dark' ? 'left-[22px] bg-white' : 'left-[3px] bg-[var(--text-muted)]'
              }`}
            />
          </span>
        </button>
      </div>
    </header>
  );
};
