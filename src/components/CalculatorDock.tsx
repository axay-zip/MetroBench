import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Calculator, Delete, X } from 'lucide-react';
import { evaluateExpression } from '../lib/utils/calculator';

const KEYS = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '(', ')'] as const;

type CalculatorUi = {
  open: boolean;
  toggle: () => void;
};

const CalculatorContext = createContext<CalculatorUi | null>(null);

export function useCalculator(): CalculatorUi {
  const value = useContext(CalculatorContext);
  if (!value) throw new Error('Calculator is not available');
  return value;
}

function appendToken(current: string, token: string): string {
  if (token === 'C') return '';
  if (token === '⌫') return current.slice(0, -1);
  const ops = '+×÷−-';
  if (ops.includes(token) && current && ops.includes(current.at(-1) || '')) {
    return current.slice(0, -1) + token;
  }
  if (token === '.') {
    const tail = current.split(/[+×÷−\-()]/).pop() || '';
    if (tail.includes('.')) return current;
  }
  return current + token;
}

function CalculatorPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [expression, setExpression] = useState('');
  const [error, setError] = useState('');
  const expressionRef = useRef('');
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1024px)').matches);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const sync = () => setWide(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!open) setPos(null);
  }, [open]);

  const press = (token: string) => {
    setError('');
    if (token === '=') {
      const result = evaluateExpression(expressionRef.current);
      if (result.ok) {
        expressionRef.current = result.value;
        setExpression(result.value);
      } else {
        expressionRef.current = '';
        setExpression('');
        setError(result.error);
      }
      return;
    }
    const next = appendToken(expressionRef.current, token);
    expressionRef.current = next;
    setExpression(next);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.target instanceof HTMLElement && event.target.closest('button') && event.key === ' ') return;
    const key = event.key;
    if (key === 'Enter' || key === '=') {
      event.preventDefault();
      press('=');
      return;
    }
    if (key === 'Backspace') {
      event.preventDefault();
      press('⌫');
      return;
    }
    if (key === 'Escape') {
      event.preventDefault();
      if (!expression && !error) onClose();
      else press('C');
      return;
    }
    if (/^[0-9.+%()]$/.test(key) || key === '*' || key === '/' || key === '-') {
      event.preventDefault();
      press(key === '*' ? '×' : key === '/' ? '÷' : key === '-' ? '−' : key);
    }
  };

  const place = () => ({
    x: Math.max(8, window.innerWidth - 316),
    y: 60,
  });

  const onDragStart = (event: React.PointerEvent<HTMLElement>) => {
    if (!wide || (event.target as HTMLElement).closest('button')) return;
    const origin = pos ?? place();
    if (!pos) setPos(origin);
    dragRef.current = { dx: event.clientX - origin.x, dy: event.clientY - origin.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onDragMove = (event: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current || !panelRef.current) return;
    const width = panelRef.current.offsetWidth;
    const height = panelRef.current.offsetHeight;
    const x = Math.min(window.innerWidth - width - 4, Math.max(4, event.clientX - dragRef.current.dx));
    const y = Math.min(window.innerHeight - height - 4, Math.max(4, event.clientY - dragRef.current.dy));
    setPos({ x, y });
  };

  const onDragEnd = () => {
    dragRef.current = null;
  };

  if (!open) return null;

  const keys = (
    <div className="grid grid-cols-4 gap-1">
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => press(key)}
          className="calc-key inline-flex min-h-[44px] items-center justify-center text-sm font-semibold hover:border-[#0078d7]"
        >
          {key === '⌫' ? <Delete className="h-4 w-4" aria-hidden /> : key}
          {key === '⌫' && <span className="sr-only">Backspace</span>}
        </button>
      ))}
      <button
        type="button"
        onClick={() => press('=')}
        className="col-span-4 min-h-[44px] bg-[#0078d7] text-sm font-semibold text-white hover:opacity-90"
      >
        =
      </button>
    </div>
  );

  const body = (
    <>
      <div
        tabIndex={0}
        role="status"
        aria-live="polite"
        className="calc-readout min-h-[44px] truncate px-3 py-2 text-right font-mono-code text-lg outline-none focus:border-[#0078d7]"
      >
        {error || expression || '0'}
      </div>
      <div className="mt-2">{keys}</div>
    </>
  );

  if (!wide) {
    return (
      <section
        aria-label="Calculator"
        onKeyDown={onKeyDown}
        className="calc-panel calc-sheet fixed inset-x-0 bottom-0 z-[60] max-h-[70vh] overflow-y-auto border-x-0 border-b-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Calculator</h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center"
            aria-label="Close calculator"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {body}
      </section>
    );
  }

  const spot = pos ?? place();

  return (
    <section
      ref={panelRef}
      aria-label="Calculator"
      onKeyDown={onKeyDown}
      style={{ left: spot.x, top: spot.y }}
      className="calc-panel fixed z-[60] w-[300px]"
    >
      <div
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        className="flex cursor-grab touch-none items-center justify-between border-b border-[var(--border-subtle)] px-3 py-1 active:cursor-grabbing"
      >
        <span className="text-xs font-semibold">Calculator</span>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center"
          aria-label="Close calculator"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="p-3">{body}</div>
    </section>
  );
}

export const CalculatorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((value) => !value);
  return (
    <CalculatorContext.Provider value={{ open, toggle }}>
      {children}
      <CalculatorPanel open={open} onClose={() => setOpen(false)} />
    </CalculatorContext.Provider>
  );
};

export const CalculatorButton: React.FC = () => {
  const { open, toggle } = useCalculator();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={open}
      aria-label={open ? 'Close calculator' : 'Open calculator'}
      title="Calculator"
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 px-2 text-xs font-semibold hover:bg-[var(--accent-primary-soft)] ${
        open ? 'text-[#0078d7]' : 'text-[var(--text-secondary)]'
      }`}
    >
      <Calculator className="h-4 w-4" />
      <span className="hidden md:inline">Calc</span>
    </button>
  );
};
