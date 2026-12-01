import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import { ApiError, api, loadSession, setOnSessionExpired, type Session } from '@/lib/api';

type AuthContextValue = {
  session: Session | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSession()
      .then(setSession)
      .finally(() => setIsLoading(false));

    setOnSessionExpired(() => setSession(null));
    return () => setOnSessionExpired(null);
  }, []);

  async function signIn(email: string, password: string) {
    try {
      setSession(await api.login(email, password));
      return { error: null };
    } catch (e) {
      return { error: e instanceof ApiError ? e.message : 'Não foi possível entrar.' };
    }
  }

  async function signOut() {
    await api.logout().catch(() => undefined);
    setSession(null);
  }

  return (
    <AuthContext.Provider value={{ session, isLoading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return ctx;
}
