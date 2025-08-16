import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { logger } from '@/utils/logger';

export function usePageVisibility() {
  const [isVisible, setIsVisible] = useState(!document.hidden);
  const [wasHidden, setWasHidden] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    const handleVisibilityChange = () => {
      const nowVisible = !document.hidden;
      
      logger.debug(`📱 Page visibility changed: ${nowVisible ? 'visible' : 'hidden'}`);
      
      if (!isVisible && nowVisible && wasHidden) {
        // App voltou do segundo plano - invalidar cache e reconectar
        logger.debug('🔄 App voltou do segundo plano - revalidando dados');
        
        // Invalidar queries críticas
        queryClient.invalidateQueries({ queryKey: ['listas-compras'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        queryClient.invalidateQueries({ queryKey: ['ofertas'] });
        queryClient.invalidateQueries({ queryKey: ['profile'] });
        
        // Dispatch evento customizado para hooks reagirem
        window.dispatchEvent(new CustomEvent('app-became-visible'));
      }
      
      if (nowVisible) {
        setWasHidden(false);
      } else {
        setWasHidden(true);
      }
      
      setIsVisible(nowVisible);
    };

    // Detectar mudanças de visibilidade
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Detectar foco/blur da janela
    window.addEventListener('focus', handleVisibilityChange);
    window.addEventListener('blur', handleVisibilityChange);
    
    // Detectar mudanças de orientação (mobile)
    window.addEventListener('orientationchange', () => {
      setTimeout(handleVisibilityChange, 100);
    });

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      window.removeEventListener('blur', handleVisibilityChange);
      window.removeEventListener('orientationchange', handleVisibilityChange);
    };
  }, [isVisible, wasHidden, queryClient]);

  return { 
    isVisible, 
    wasHidden,
    forceRevalidate: () => {
      queryClient.invalidateQueries();
      window.dispatchEvent(new CustomEvent('app-became-visible'));
    }
  };
}