
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { isUserAdmin, cleanupAuthState } from '@/utils/auth';
import { logger } from '@/utils/logger';

interface AuthContextProps {
  user: User | null;
  session: Session | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextProps>({} as AuthContextProps);

export const useAuth = () => useContext(AuthContext);

export { cleanupAuthState };

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  const updateAuthState = (session: Session | null) => {
    const currentUser = session?.user ?? null;
    setSession(session);
    setUser(currentUser);
    setIsAdmin(isUserAdmin(currentUser));
    setIsLoading(false);
  };

  useEffect(() => {
    // Configura listener de mudanças de autenticação
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {

        updateAuthState(session);
      }
    );

    // Verifica sessão existente
    supabase.auth.getSession().then(({ data: { session } }) => {
      updateAuthState(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    try {
      setIsLoading(true);
      cleanupAuthState();
      await supabase.auth.signOut({ scope: 'global' });
      setUser(null);
      setSession(null);
      setIsAdmin(false);
    } catch (err) {
      console.error('❌ Erro durante logout:', err);
    } finally {
      setIsLoading(false);
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAuthenticated: !!user,
        isAdmin,
        isLoading,
        signOut
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
