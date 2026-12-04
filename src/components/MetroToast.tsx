import React from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const MetroToast: React.FC = () => {
  const { toastMessage, dismissToast } = useApp();
  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 z-50 flex items-center gap-3 border border-[#0078d7] border-l-4 bg-[var(--bg-surface)] px-4 py-2 min-h-[44px] text-sm text-[var(--text-primary)]"
    >
      <span>{toastMessage}</span>
      <button
        type="button"
        onClick={dismissToast}
        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        title="Dismiss notification"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
