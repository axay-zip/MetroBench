import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { hashToView, viewToHash, type AppView } from '../lib/routing';

export type ActiveView = AppView;

export function readInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('mb_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return import.meta.env.VITE_DEFAULT_THEME === 'dark' ? 'dark' : 'light';
}

interface AppContextValue {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  view: ActiveView;
  navigate: (view: ActiveView) => void;
  openTool: (toolId: string, file?: File, text?: string) => void;
  favorites: string[];
  toggleFavorite: (toolId: string) => void;
  recentTools: string[];
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (v: boolean) => void;
  pendingFile: File | null;
  clearPendingFile: () => void;
  pendingText: string | null;
  clearPendingText: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  dismissToast: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Light theme by default per Windows Metro specification
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);

  const [view, setView] = useState<ActiveView>(() =>
    typeof window === 'undefined' ? { kind: 'dashboard' } : hashToView(window.location.hash)
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadJson('mb_favorites', ['pqc-encryptor', 'json-studio', 'image-compress', 'zip-studio'])
  );
  const [recentTools, setRecentTools] = useState<string[]>(() => loadJson('mb_recent', []));
  const [commandOpen, setCommandOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem('mb_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const syncFromUrl = () => setView(hashToView(window.location.hash));
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const dismissToast = () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastMessage(null);
  };

  const toggleTheme = () =>
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      document.documentElement.classList.toggle('dark', next === 'dark');
      try {
        localStorage.setItem('mb_theme', next);
      } catch {
        // ignore
      }
      return next;
    });

  const navigate = (next: ActiveView) => {
    setView(next);
    setMobileNavOpen(false);
    const hash = viewToHash(next);
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash);
    }
    if (next.kind === 'tool') {
      setRecentTools((prev) => {
        const updated = [next.toolId, ...prev.filter((id) => id !== next.toolId)].slice(0, 12);
        try {
          localStorage.setItem('mb_recent', JSON.stringify(updated));
        } catch {
          // ignore
        }
        return updated;
      });
    }
  };

  const openTool = (toolId: string, file?: File, text?: string) => {
    if (file) setPendingFile(file);
    if (text !== undefined) setPendingText(text);
    navigate({ kind: 'tool', toolId });
  };

  const toggleFavorite = (toolId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(toolId);
      const updated = exists ? prev.filter((id) => id !== toolId) : [toolId, ...prev];
      try {
        localStorage.setItem('mb_favorites', JSON.stringify(updated));
      } catch {
        // ignore
      }
      showToast(exists ? 'Removed from Pinned' : 'Added to Pinned');
      return updated;
    });
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        view,
        navigate,
        openTool,
        favorites,
        toggleFavorite,
        recentTools,
        commandOpen,
        setCommandOpen,
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileNavOpen,
        setMobileNavOpen,
        pendingFile,
        clearPendingFile: () => setPendingFile(null),
        pendingText,
        clearPendingText: () => setPendingText(null),
        toastMessage,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
