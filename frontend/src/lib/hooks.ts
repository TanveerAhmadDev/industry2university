'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from './api';
import { onDataChanged } from './live-bus';

/**
 * Small data-fetching hook. `loading` is only true until the first result arrives.
 * Refetches by itself whenever the server reports a change (see lib/live.tsx).
 */
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const call = useRef(0);

  const load = useCallback(async (background: boolean) => {
    const id = ++call.current; // a newer call makes this one's answer stale
    try {
      const next = await fn();
      if (id !== call.current) return;
      // Keep the same object when nothing changed, so half-filled forms aren't reset
      setData((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
      setError(null);
    } catch (e) {
      if (id !== call.current) return;
      // A dropped connection must not wipe what is on screen; losing access should
      if (background && !(e instanceof ApiError && [403, 404].includes(e.status))) return;
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      if (id === call.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const reload = useCallback(() => load(false), [load]);

  useEffect(() => {
    reload();
    const off = onDataChanged(() => load(true));
    return () => { off(); call.current++; };
  }, [reload, load]);

  return { data, error, loading, reload };
}
