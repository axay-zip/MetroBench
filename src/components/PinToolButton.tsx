import React from 'react';
import { Star } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const PinToolButton: React.FC<{
  toolId: string;
  className?: string;
  showLabel?: boolean;
}> = ({ toolId, className = '', showLabel = false }) => {
  const { favorites, toggleFavorite } = useApp();
  const pinned = favorites.includes(toolId);

  return (
    <button
      type="button"
      aria-pressed={pinned}
      aria-label={pinned ? 'Unpin tool' : 'Pin tool'}
      title={pinned ? 'Unpin this tool' : 'Pin this tool. It stays under Pinned in the sidebar.'}
      onClick={(event) => {
        event.stopPropagation();
        toggleFavorite(toolId);
      }}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 text-xs font-semibold hover:bg-[var(--accent-primary-soft)] ${
        pinned ? 'text-[#0078d7]' : 'text-[var(--text-secondary)]'
      } ${className}`}
    >
      <Star className={`h-4 w-4 ${pinned ? 'fill-current' : ''}`} />
      {showLabel && <span>{pinned ? 'Pinned' : 'Pin'}</span>}
    </button>
  );
};
