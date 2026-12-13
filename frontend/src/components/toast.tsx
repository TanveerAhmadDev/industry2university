'use client';
import { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Toast = { id: number; kind: 'success' | 'error'; text: string };
const Ctx = createContext<{ success: (t: string) => void; error: (t: string) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setItems((p) => p.filter((t) => t.id !== id)), []);

  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setItems((p) => [...p.slice(-3), { id, kind, text }]);
    setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 3500);
  }, [dismiss]);

  return (
    <Ctx.Provider value={{ success: (t) => push('success', t), error: (t) => push('error', t) }}>
      {children}
      <div className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-5 lg:right-5" aria-live="polite">
        {items.map((t) => {
          const I = t.kind === 'error' ? CircleAlert : CheckCircle2;
          return (
            <div key={t.id} role="status"
              className={cn('pointer-events-auto flex items-start gap-3 rounded-xl border bg-surface px-4 py-3 text-sm shadow-pop animate-slide-in',
                t.kind === 'error' ? 'border-danger/30' : 'border-line')}>
              <I className={cn('mt-0.5 h-4 w-4 shrink-0', t.kind === 'error' ? 'text-danger' : 'text-accent')} />
              <span className="flex-1">{t.text}</span>
              <button onClick={() => dismiss(t.id)} className="-mr-1 rounded p-0.5 text-faint hover:text-ink" aria-label="Dismiss">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useToast must be used inside ToastProvider');
  return c;
}
