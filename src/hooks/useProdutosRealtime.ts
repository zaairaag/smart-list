import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Produto } from '@/services/produtoService';
import { logger } from '@/utils/logger';

interface ProdutosRealtimeCallbacks {
  onProdutoCreated?: (produto: Produto) => void;
  onProdutoUpdated?: (produto: Produto) => void;
  onProdutoDeleted?: (produtoId: string) => void;
}

export function useProdutosRealtime(callbacks: ProdutosRealtimeCallbacks) {
  const handleRealtimeEvent = useCallback(async (payload: any) => {
    logger.debug('Evento realtime produto recebido', { event: payload.eventType });
    
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    try {
      switch (eventType) {
        case 'INSERT':
          if (newRecord && callbacks.onProdutoCreated) {
            callbacks.onProdutoCreated(newRecord as Produto);
          }
          break;
          
        case 'UPDATE':
          if (newRecord && callbacks.onProdutoUpdated) {
            callbacks.onProdutoUpdated(newRecord as Produto);
          }
          break;
          
        case 'DELETE':
          if (oldRecord && callbacks.onProdutoDeleted) {
            callbacks.onProdutoDeleted(oldRecord.id);
          }
          break;
      }
    } catch (error) {
      logger.error('Erro ao processar evento realtime de produto', error);
    }
  }, [callbacks]);

  useEffect(() => {
    const channel = supabase
      .channel('produtos-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'produtos'
        },
        handleRealtimeEvent
      )
      .subscribe();

    return () => {
      logger.debug('Desconectando canal realtime produtos');
      supabase.removeChannel(channel);
    };
  }, [handleRealtimeEvent]);

  return {
    invalidateProdutosCache: () => {
      // Função para invalidar cache, se necessário
    }
  };
}