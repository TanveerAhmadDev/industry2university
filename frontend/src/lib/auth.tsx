'use client';
import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { api, getToken, setToken } from './api';
import type { Role, User } from './types';

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (role: Role, payload: Record<string, unknown>) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

const REGISTER_PATH: Record<Role, string> = {
  industry: '/auth/register/industry',
  uni_admin: '/auth/register/university',
  student: '/auth/register/student',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      return;
    }
    try {
      const { user } = await api.get<{ user: User }>('/auth/me');
      setUser(user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
    const onUnauthorized = () => setUser(null);
    window.addEventListener('tandem:unauthorized', onUnauthorized);
    return () => window.removeEventListener('tandem:unauthorized', onUnauthorized);
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const { token } = await api.post<{ token: string }>('/auth/login', { email, password });
    setToken(token);
    await refresh();
  };

  const register = async (role: Role, payload: Record<string, unknown>) => {
    const { token } = await api.post<{ token: string }>(REGISTER_PATH[role], payload);
    setToken(token);
    await refresh();
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return <Ctx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
}
