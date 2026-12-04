import React, { useEffect, useRef, useState } from 'react';

export const SplitPane: React.FC<{
  left: React.ReactNode;
  right: React.ReactNode;
  initialLeftPct?: number;
}> = ({ left, right, initialLeftPct = 50 }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftPct, setLeftPct] = useState(initialLeftPct);
  const draggingRef = useRef(false);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftPct(Math.max(25, Math.min(75, pct)));
    };
    const onUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const startDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    draggingRef.current = true;
    document.body.style.cursor = 'col-resize';
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col md:flex-row border border-[var(--border-subtle)] bg-[var(--bg-canvas)] min-h-[380px]"
    >
      <div
        className="w-full md:shrink-0 min-w-0 p-4 flex flex-col"
        style={{ width: undefined, flexBasis: `${leftPct}%` }}
      >
        {left}
      </div>

      {/* Desktop draggable divider */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize split panes"
        tabIndex={0}
        onMouseDown={startDrag}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setLeftPct((p) => Math.max(25, p - 4));
          if (e.key === 'ArrowRight') setLeftPct((p) => Math.min(75, p + 4));
        }}
        title="Drag or use arrow keys to resize panes"
        className="hidden md:flex w-2 shrink-0 cursor-col-resize items-center justify-center border-x border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--accent-primary-soft)] select-none"
      >
        <div className="h-7 w-[2px] bg-[var(--border-strong)]" />
      </div>

      {/* Mobile horizontal divider */}
      <div className="md:hidden h-px w-full bg-[var(--border-subtle)]" />

      <div className="flex-1 min-w-0 p-4 flex flex-col">{right}</div>
    </div>
  );
};
