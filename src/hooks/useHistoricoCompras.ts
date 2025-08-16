
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/providers/AuthProvider';

export interface HistoricoCompra {
  id: string;
  data_compra: string;
  total_gasto: number | null;
  total_economia: number | null;
  supermercados_utilizados: string[] | null;
  lista_id: string;
  lista_nome?: string;
}

export function useHistoricoCompras() {
  const { user } = useAuth();
  const [historico, setHistorico] = useState<HistoricoCompra[]>([]);
  const [loading, setLoading] = useState(false);

  const carregarHistorico = async () => {
    if (!user) return;
    
    setLoading(true);
    try {

      
      const { data, error } = await supabase
        .from('historico_compras')
        .select(`
          *,
          listas_compras!inner(nome)
        `)
        .eq('user_id', user.id)
        .order('data_compra', { ascending: false });

      if (error) {
        console.error('❌ Erro ao carregar histórico:', error);
        throw error;
      }
      

      
      const historicoFormatado = data && Array.isArray(data) ? data.map(item => {
        if (item && typeof item === 'object') {
          return {
            ...item,
            lista_nome: (item as any).listas_compras?.nome
          };
        }
        return item;
      }) : [];
      
      setHistorico(historicoFormatado);
    } catch (error) {
      console.error('❌ Erro ao carregar histórico:', error);
    } finally {
      setLoading(false);
    }
  };

  const salvarCompra = async (
    listaId: string, 
    totalGasto: number, 
    totalEconomia: number,
    supermercados: string[]
  ) => {
    if (!user) return;

    try {
      console.log('💾 Salvando compra:', {
        listaId,
        totalGasto,
        totalEconomia,
        supermercados,
        userId: user.id
      });

      const { error } = await supabase
        .from('historico_compras')
        .insert({
          user_id: user.id,
          lista_id: listaId,
          total_gasto: totalGasto,
          total_economia: totalEconomia,
          supermercados_utilizados: supermercados,
          data_compra: new Date().toISOString()
        });

      if (error) {
        console.error('❌ Erro ao salvar compra:', error);
        throw error;
      }


      carregarHistorico();
    } catch (error) {
      console.error('❌ Erro ao salvar compra:', error);
      throw error;
    }
  };

  const getEstatisticas = () => {
    const totalGasto = historico.reduce((acc, h) => acc + (h.total_gasto || 0), 0);
    const totalEconomia = historico.reduce((acc, h) => acc + (h.total_economia || 0), 0);
    const totalCompras = historico.length;
    
    const supermercadosUnicos = new Set();
    historico.forEach(h => {
      h.supermercados_utilizados?.forEach(s => supermercadosUnicos.add(s));
    });

    const stats = {
      totalGasto,
      totalEconomia,
      totalCompras,
      supermercadosUsados: supermercadosUnicos.size
    };


    return stats;
  };

  useEffect(() => {
    carregarHistorico();
  }, [user]);

  return {
    historico,
    loading,
    carregarHistorico,
    salvarCompra,
    estatisticas: getEstatisticas()
  };
}
