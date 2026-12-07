import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext } from './AuthContext';
import { getMe, loginRequest, registerRequest } from '../api/auth.api';
import type { RegisterPayload, User } from '../types/user';

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(
    () => localStorage.getItem('jwt') !== null
  );

  // Restore the session on page load
  useEffect(() => {
    const token = localStorage.getItem('jwt');
    if (!token) {
      return;
    }
    let cancelled = false;
    getMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        localStorage.removeItem('jwt');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('estatehub:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('estatehub:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const { jwt } = await loginRequest(identifier, password);
    localStorage.setItem('jwt', jwt);
    try {
      setUser(await getMe());
    } catch (err) {
      localStorage.removeItem('jwt');
      throw err;
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const { jwt } = await registerRequest(payload);
    localStorage.setItem('jwt', jwt);
    try {
      setUser(await getMe());
    } catch (err) {
      localStorage.removeItem('jwt');
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('jwt');
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    setUser(await getMe());
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}