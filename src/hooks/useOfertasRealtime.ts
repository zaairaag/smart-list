import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { OfertaCompleta } from '@/services/ofertaService';

interface OfertasRealtimeCallbacks {
  onOfertaCreated?: (oferta: OfertaCompleta) => void;
  onOfertaUpdated?: (oferta: OfertaCompleta) => void;
  onOfertaDeleted?: (ofertaId: string) => void;
}

export function useOfertasRealtime(callbacks: OfertasRealtimeCallbacks) {
  const { onOfertaCreated, onOfertaUpdated, onOfertaDeleted } = callbacks;

  const handleRealtimeEvent = useCallback(async (payload: any) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    switch (eventType) {
      case 'INSERT':
        if (onOfertaCreated && newRecord) {
          // Buscar dados completos da oferta com joins
          const { data: ofertaCompleta, error } = await supabase
            .from('ofertas')
            .select(`
              *,
              produtos!inner(id, nome, marca, categoria, subcategoria, unidade, imagem_url),
              supermercados!inner(id, nome, endereco, cidade, logo_url)
            `)
            .eq('id', newRecord.id)
            .single();

          if (ofertaCompleta && !error) {
            // Calcular desconto percentual
            const ofertaComDesconto = {
              ...ofertaCompleta,
              desconto_percentual: ofertaCompleta.preco_original > 0 
                ? Math.round(((ofertaCompleta.preco_original - ofertaCompleta.preco_oferta) / ofertaCompleta.preco_original) * 100)
                : 0
            };
            onOfertaCreated(ofertaComDesconto);
          }
        }
        break;

      case 'UPDATE':
        if (onOfertaUpdated && newRecord) {
          // Buscar dados completos da oferta atualizada
          const { data: ofertaCompleta, error } = await supabase
            .from('ofertas')
            .select(`
              *,
              produtos!inner(id, nome, marca, categoria, subcategoria, unidade, imagem_url),
              supermercados!inner(id, nome, endereco, cidade, logo_url)
            `)
            .eq('id', newRecord.id)
            .single();

          if (ofertaCompleta && !error) {
            // Calcular desconto percentual
            const ofertaComDesconto = {
              ...ofertaCompleta,
              desconto_percentual: ofertaCompleta.preco_original > 0 
                ? Math.round(((ofertaCompleta.preco_original - ofertaCompleta.preco_oferta) / ofertaCompleta.preco_original) * 100)
                : 0
            };
            onOfertaUpdated(ofertaComDesconto);
          }
        }
        break;

      case 'DELETE':
        if (onOfertaDeleted && oldRecord) {
          onOfertaDeleted(oldRecord.id);
        }
        break;
    }
  }, [onOfertaCreated, onOfertaUpdated, onOfertaDeleted]);

  useEffect(() => {
    const channel = supabase
      .channel('ofertas-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ofertas'
        },
        handleRealtimeEvent
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [handleRealtimeEvent]);

  return {
    // Função para invalidar cache e forçar recarregamento
    invalidateOfertasCache: useCallback(() => {
      // Esta função pode ser usada para invalidar cache local se necessário
    }, [])
  };
}