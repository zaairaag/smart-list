
import { useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { logger } from '@/utils/logger';

export function useRealtimeAnalytics() {
  const queryClient = useQueryClient();
  const isMountedRef = useRef<boolean>(true);
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();
  const channelsRef = useRef<any[]>([]);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const invalidateAnalytics = useCallback(() => {
    if (!isMountedRef.current) return;
    
    queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });

  }, [queryClient]);

  // Função para reconectar canais
  const reconnectChannels = useCallback(() => {
    if (!isMountedRef.current) return;
    

    
    // Limpar canais existentes
    channelsRef.current.forEach(channel => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    });
    channelsRef.current = [];
    
    // Recriar canais após um delay
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    reconnectTimeoutRef.current = setTimeout(() => {
      if (!isMountedRef.current) return;
      
      try {
        // Recriar os canais com novos IDs únicos
        const timestamp = Date.now();
        
        const listasChannel = supabase
          .channel(`listas-analytics-${timestamp}`)
          .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'listas_compras'
          }, createSafeHandler('📋 Lista'))
          .subscribe();

        const itensChannel = supabase
          .channel(`itens-analytics-${timestamp}`)
          .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'itens_lista'
          }, createSafeHandler('🛒 Item'))
          .subscribe();

        const ofertasChannel = supabase
          .channel(`ofertas-analytics-${timestamp}`)
          .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: 'ofertas'
          }, createSafeHandler('📊 Oferta'))
          .subscribe();

        channelsRef.current = [listasChannel, itensChannel, ofertasChannel];

      } catch (error) {
        logger.error('Erro ao reconectar canais de analytics', error);
      }
    }, 1000);
  }, []);

  // Função para criar handlers seguros
  const createSafeHandler = useCallback((eventName: string) => () => {
    if (isMountedRef.current) {

      debouncedInvalidate();
    }
  }, []);

  // Debounce otimizado para evitar múltiplas invalidações
  const debouncedInvalidate = useCallback(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        invalidateAnalytics();
      }
    }, 1000);
  }, [invalidateAnalytics]);

  // Cleanup function para todos os recursos
  const cleanupAllResources = useCallback(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = undefined;
    }

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = undefined;
    }

    channelsRef.current.forEach(channel => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    });
    channelsRef.current = [];


  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    
    // Configurar canais iniciais
    reconnectChannels();
    
    // Escutar evento de visibilidade para reconectar
    const handleAppBecameVisible = () => {

      reconnectChannels();
      invalidateAnalytics();
    };
    
    window.addEventListener('app-became-visible', handleAppBecameVisible);

    return () => {
      isMountedRef.current = false;
      window.removeEventListener('app-became-visible', handleAppBecameVisible);
      cleanupAllResources();
    };
  }, [reconnectChannels, invalidateAnalytics, cleanupAllResources]);

  return {
    invalidateAnalytics: () => {
      if (isMountedRef.current) {
        invalidateAnalytics();
      }
    }
  };
}
