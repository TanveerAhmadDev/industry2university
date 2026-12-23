'use client';
import { ReactNode } from 'react';
import { AuthProvider } from '@/lib/auth';
import { LiveProvider } from '@/lib/live';
import { ThemeProvider } from '@/lib/theme';
import { ToastProvider } from './toast';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <LiveProvider>{children}</LiveProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
