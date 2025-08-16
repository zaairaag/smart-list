import { useState, useEffect, useCallback, useRef } from 'react';
import { getServiceData } from '@/utils/serviceHelpers';
import { listaService } from '@/services/listaService';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export function useListasCount() {
  const [totalListas, setTotalListas] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useSupabaseAuth();
  const retryCountRef = useRef(0);
  const maxRetries = 3;

  const carregarCount = useCallback(async (isRetry = false) => {
    if (!user) {
      setTotalListas(0);
      setIsLoading(false);
      setError(null);
      return;
    }

    try {
      if (!isRetry) {
        setIsLoading(true);
        setError(null);
      }

      logger.debug('Carregando contagem de listas', { isRetry, attempt: retryCountRef.current + 1 });

      // Usar consulta otimizada para contar apenas
      const countResult = await Promise.race([
        supabase
          .from('listas_compras')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout na requisição')), 30000)
        )
      ]) as any;

      if (countResult.error) {
        throw countResult.error;
      }

      setTotalListas(countResult.count || 0);
      setError(null);
      retryCountRef.current = 0;

      logger.debug('Contagem de listas carregada com sucesso', { total: countResult.count || 0 });
    } catch (error: any) {
      logger.error('Erro ao carregar contagem de listas', error);
      
      if (retryCountRef.current < maxRetries) {
        retryCountRef.current++;
        logger.debug('Tentando novamente carregar listas', { attempt: retryCountRef.current });
        
        setTimeout(() => {
          carregarCount(true);
        }, Math.pow(2, retryCountRef.current) * 1000); // Exponential backoff
      } else {
        setError('Erro ao carregar listas. Tente atualizar a página.');
        retryCountRef.current = 0;
      }
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let isActive = true;
    let channel: any;

    const setupSubscription = async () => {
      if (!user || !isActive) return;

      // Carregar contagem inicial
      await carregarCount();

      if (!isActive) return;

      // Setup subscription para updates em tempo real
      try {
        channel = supabase
          .channel('listas-count-changes')
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'listas_compras',
              filter: `user_id=eq.${user.id}`
            },
            (payload) => {
              if (isActive) {
                logger.debug('Evento realtime recebido para listas', { event: payload.eventType });
                // Debounce the reload to avoid too frequent updates
                setTimeout(() => {
                  if (isActive) {
                    carregarCount(true);
                  }
                }, 500);
              }
            }
          )
          .subscribe((status) => {
            logger.debug('Status da subscription de listas', { status });
          });
      } catch (error) {
        logger.error('Erro ao configurar subscription realtime', error);
      }
    };

    setupSubscription();

    return () => {
      isActive = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [user, carregarCount]);

  const retry = useCallback(() => {
    retryCountRef.current = 0;
    carregarCount();
  }, [carregarCount]);

  return { 
    totalListas, 
    isLoading, 
    error, 
    retry 
  };
}