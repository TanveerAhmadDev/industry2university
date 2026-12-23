'use client';
import { ReactNode, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { io } from 'socket.io-client';
import { useToast } from '@/components/toast';
import { API_BASE, getToken } from './api';
import { useAuth } from './auth';
import { dataChanged, LiveEvent } from './live-bus';

const POLL_MS = 15_000;

/**
 * Keeps every open view up to date. Uses Socket.IO when the API runs on a long-lived
 * server; when it can't connect (e.g. serverless hosting) it refetches every 15 seconds.
 */
export function LiveProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const pathname = usePathname();
  const latest = useRef({ toast, pathname });
  latest.current = { toast, pathname };
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    // auth as a function, so a reconnect always sends the current token
    const socket = io(new URL(API_BASE).origin, { auth: (cb) => cb({ token: getToken() }), reconnectionDelayMax: 30_000 });

    // Anything that changed while we were connecting or offline is picked up here
    socket.on('connect', dataChanged);
    socket.on('change', (e: LiveEvent) => {
      dataChanged();
      const { toast, pathname } = latest.current;
      const alreadyVisible = e.type === 'comment' && pathname === `/dashboard/projects/${e.projectId}`;
      if (e.message && e.actorId !== userId && !alreadyVisible) toast.success(e.message);
    });

    const catchUp = () => { if (!socket.connected && document.visibilityState === 'visible') dataChanged(); };
    const poll = setInterval(catchUp, POLL_MS);
    document.addEventListener('visibilitychange', catchUp);
    return () => {
      clearInterval(poll);
      document.removeEventListener('visibilitychange', catchUp);
      socket.disconnect();
    };
  }, [userId]);

  return <>{children}</>;
}
