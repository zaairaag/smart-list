import { User } from '@supabase/supabase-js';
import { logger } from '@/utils/logger';

/**
 * Verifica se um usuário é administrador
 */
export const isUserAdmin = (user: User | null): boolean => {
  if (!user) {
    return false;
  }
  
  const { email, user_metadata } = user;
  
  const isAdmin = !!(
    user_metadata?.role === 'admin' || 
    email === 'admin@ofertas.com' ||
    user_metadata?.admin === true ||
    email?.includes('admin')
  );
  
  logger.debug('Verificação de admin', { email, isAdmin });
  return isAdmin;
};

/**
 * Limpa todos os dados de autenticação do armazenamento local
 */
export const cleanupAuthState = () => {
  // Remove tokens padrão
  localStorage.removeItem('supabase.auth.token');
  
  // Remove todas as chaves relacionadas ao Supabase
  [localStorage, sessionStorage].forEach(storage => {
    Object.keys(storage || {}).forEach(key => {
      if (key.startsWith('supabase.auth.') || key.includes('sb-')) {
        storage.removeItem(key);
      }
    });
  });
};