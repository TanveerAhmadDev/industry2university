'use client';
import { ComponentType, KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Kbd } from './ui';

export type Command = {
  id: string;
  label: string;
  group: string;
  icon: ComponentType<{ className?: string }>;
  keywords?: string;
  run: () => void;
};

/**
 * Keyboard-first "jump to" dialog (Ctrl/⌘ + K). Follows the WAI-ARIA combobox
 * pattern: focus stays in the input, arrows move the active option, Enter runs it.
 */
export function CommandPalette({ open, onClose, commands }: { open: boolean; onClose: () => void; commands: Command[] }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const listId = useId();

  const results = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? commands.filter((c) => `${c.label} ${c.group} ${c.keywords || ''}`.toLowerCase().includes(n)) : commands;
  }, [commands, q]);

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    setQ('');
    setActive(0);
    requestAnimationFrame(() => inputRef.current?.focus());
    return () => returnFocus.current?.focus?.();
  }, [open]);

  useEffect(() => { setActive(0); }, [q]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const run = (c?: Command) => { if (!c) return; onClose(); c.run(); };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => (results.length ? (i + 1) % results.length : 0)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(results[active]); }
    else if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'Tab') e.preventDefault(); // keep focus inside the dialog
  };

  let lastGroup = '';
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[12vh] animate-fade-in" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Command menu" onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
        <div className="flex items-center gap-2.5 border-b border-line px-3.5">
          <Search className="h-4 w-4 shrink-0 text-faint" />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            role="combobox" aria-expanded="true" aria-controls={listId} aria-autocomplete="list"
            aria-activedescendant={results[active] ? `${listId}-${results[active].id}` : undefined}
            placeholder="Search pages and actions…" className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-faint" />
          <Kbd>Esc</Kbd>
        </div>

        <ul ref={listRef} id={listId} role="listbox" aria-label="Commands" className="max-h-80 overflow-y-auto p-1.5">
          {results.map((c, i) => {
            const header = c.group !== lastGroup ? c.group : null;
            lastGroup = c.group;
            const I = c.icon;
            return (
              <li key={c.id} role="presentation">
                {header && <p className="px-2 pb-1 pt-2 text-[11px] font-medium text-faint">{header}</p>}
                <div id={`${listId}-${c.id}`} role="option" aria-selected={i === active} data-index={i}
                  onMouseMove={() => setActive(i)} onClick={() => run(c)}
                  className={cn('flex h-9 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-[13px]',
                    i === active ? 'bg-ink/[0.06] text-ink' : 'text-muted')}>
                  <I className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate">{c.label}</span>
                  {i === active && <CornerDownLeft className="h-3.5 w-3.5 text-faint" />}
                </div>
              </li>
            );
          })}
          {!results.length && <li role="presentation" className="px-3 py-8 text-center text-[13px] text-muted">No results for “{q}”</li>}
        </ul>

        <div className="flex items-center gap-3 border-t border-line bg-subtle px-3.5 py-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> to move</span>
          <span className="inline-flex items-center gap-1"><Kbd>↵</Kbd> to open</span>
        </div>
      </div>
    </div>
  );
}
