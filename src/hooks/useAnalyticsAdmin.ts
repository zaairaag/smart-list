
import { useState, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { analyticsService, DashboardStats } from '@/services/analyticsService';
import { useToast } from '@/hooks/use-toast';
import { useRealtimeAnalytics } from './useRealtimeAnalytics';

interface AnalyticsFilters {
  periodo: '7d' | '30d' | '90d' | '6m';
  supermercado?: string;
  categoria?: string;
}

export function useAnalyticsAdmin() {
  const [filters, setFilters] = useState<AnalyticsFilters>({ periodo: '30d' });
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Ativar realtime para invalidação pontual
  const { invalidateAnalytics } = useRealtimeAnalytics();

  // Query principal com configurações otimizadas
  const { 
    data: stats, 
    isLoading: loading, 
    error, 
    refetch,
    isFetching 
  } = useQuery({
    queryKey: ['dashboard-stats', filters],
    queryFn: async () => {


      
      const data = await analyticsService.getDashboardStats();

      
      setLastUpdated(new Date());
      
      return data;
    },
    staleTime: 30000, // 30 segundos
    gcTime: 300000, // 5 minutos
    refetchOnWindowFocus: false, // Desabilitar durante desenvolvimento
    retry: 2,
    retryDelay: 1000,
  });

  // Handle errors
  useEffect(() => {
    if (error) {
      console.error('❌ [DEBUG] Erro ao carregar estatísticas:', error);
      toast({
        title: "Erro ao carregar dados",
        description: "Tentando novamente...",
        variant: "destructive",
      });
    }
  }, [error, toast]);

  // Toast de sucesso apenas quando dados chegam
  useEffect(() => {
    if (stats && !loading && !isFetching) {
      const economiaFormatada = new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
      }).format(stats.usuarios.economiaTotal || 0);
      
      toast({
        title: "Dashboard atualizado",
        description: `Economia total: ${economiaFormatada}`,
      });
    }
  }, [stats, loading, isFetching, toast]);

  const exportData = useCallback(async (format: 'csv' | 'json' = 'json') => {
    try {

      
      const data = await analyticsService.exportData(format);
      
      const blob = new Blob([data], { 
        type: format === 'csv' ? 'text/csv' : 'application/json' 
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Sucesso",
        description: `Relatório exportado em ${format.toUpperCase()}.`,
      });
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao exportar:', error);
      toast({
        title: "Erro na exportação",
        description: "Tente novamente.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const updateFilters = useCallback((newFilters: Partial<AnalyticsFilters>) => {

    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  const refreshStats = useCallback(async () => {
    if (isRefreshing) return; // Evitar múltiplos refreshs
    
    setIsRefreshing(true);

    
    try {
      // Invalidar cache e refetch
      await queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      await refetch();
      
      toast({
        title: "Dados atualizados",
        description: "Dashboard atualizado com sucesso.",
      });
    } catch (error) {
      console.error('❌ [DEBUG] Erro no refresh:', error);
      toast({
        title: "Erro na atualização",
        description: "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [refetch, queryClient, toast, isRefreshing]);

  // Dados padrão
  const defaultStats: DashboardStats = {
    ofertas: {
      totalOfertas: 0,
      ofertasAtivas: 0,
      ofertasDestaque: 0,
      ofertasExpiradas: 0,
      descontoMedio: 0,
      economiaTotal: 0
    },
    usuarios: {
      totalUsuarios: 0,
      usuariosAtivos: 0,
      listasCreated: 0,
      gastoTotal: 0,
      economiaTotal: 0
    },
    supermercados: [],
    categorias: [],
    timeline: []
  };

  // Métricas computadas
  const computedMetrics = (stats || defaultStats) ? {
    taxaConversaoOfertas: (stats || defaultStats).ofertas.totalOfertas > 0 ? 
      ((stats || defaultStats).ofertas.ofertasAtivas / (stats || defaultStats).ofertas.totalOfertas) * 100 : 0,
    
    gastoMedioPorUsuario: (stats || defaultStats).usuarios.totalUsuarios > 0 ? 
      (stats || defaultStats).usuarios.gastoTotal / (stats || defaultStats).usuarios.totalUsuarios : 0,
    
    economiaMediaPorUsuario: (stats || defaultStats).usuarios.totalUsuarios > 0 ? 
      (stats || defaultStats).usuarios.economiaTotal / (stats || defaultStats).usuarios.totalUsuarios : 0,
    
    topSupermercados: (stats || defaultStats).supermercados
      .sort((a, b) => b.ofertasAtivas - a.ofertasAtivas)
      .slice(0, 5),
    
    topCategorias: (stats || defaultStats).categorias
      .sort((a, b) => b.totalOfertas - a.totalOfertas)
      .slice(0, 5)
  } : null;

  return {
    // Estados
    stats: stats || defaultStats,
    loading: loading || isFetching,
    error,
    filters,
    lastUpdated,
    computedMetrics,
    
    // Ações
    refreshStats,
    exportData,
    updateFilters
  };
}
