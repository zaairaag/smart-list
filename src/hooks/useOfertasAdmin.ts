
import { useState, useEffect, useCallback } from 'react';
import { getServiceData } from '@/utils/serviceHelpers';
import { ofertaService, OfertaCompleta, PaginatedResult } from '@/services/ofertaService';
import { supermercadoService } from '@/services/supermercadoService';
import { produtoService } from '@/services/produtoService';
import { useToast } from '@/hooks/use-toast';
import { useOfertasRealtime } from './useOfertasRealtime';
import { useProdutosRealtime } from './useProdutosRealtime';
import { Produto } from '@/services/produtoService';

interface FiltrosOferta {
  busca?: string;
  supermercado_id?: string;
  categoria?: string;
  ativo?: boolean;
  destaque?: boolean;
  page?: number;
  pageSize?: number;
}

interface EstadisticasOfertas {
  total: number;
  ativas: number;
  destaque: number;
  inativas: number;
}

export function useOfertasAdmin() {
  const [paginatedData, setPaginatedData] = useState<PaginatedResult<OfertaCompleta>>({
    data: [],
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  });
  const [supermercados, setSupermercados] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [estatisticas, setEstatisticas] = useState<EstadisticasOfertas>({
    total: 0,
    ativas: 0,
    destaque: 0,
    inativas: 0
  });
  const [loading, setLoading] = useState(true);
  const [loadingPage, setLoadingPage] = useState(false);
  const [saving, setSaving] = useState(false);

  const { toast } = useToast();

  // Configurar realtime para sincronização
  useOfertasRealtime({
    onOfertaCreated: (novaOferta) => {
      // Atualizar estatísticas
      setEstatisticas(prev => ({
        ...prev,
        total: prev.total + 1,
        ativas: novaOferta.ativo ? prev.ativas + 1 : prev.ativas,
        destaque: novaOferta.destaque ? prev.destaque + 1 : prev.destaque
      }));
      
      toast({
        title: "Nova oferta criada",
        description: `Oferta para ${novaOferta.produtos?.nome} foi criada.`,
      });
    },
    onOfertaUpdated: (ofertaAtualizada) => {
      // Atualizar oferta na lista atual se estiver na página
      setPaginatedData(prev => ({
        ...prev,
        data: prev.data.map(oferta => 
          oferta.id === ofertaAtualizada.id ? ofertaAtualizada : oferta
        )
      }));

      toast({
        title: "Oferta atualizada",
        description: `Oferta para ${ofertaAtualizada.produtos?.nome} foi atualizada.`,
      });
    },
    onOfertaDeleted: (ofertaId) => {
      // Remover oferta da lista e atualizar estatísticas
      setPaginatedData(prev => ({
        ...prev,
        data: prev.data.filter(oferta => oferta.id !== ofertaId),
        total: prev.total - 1
      }));

      setEstatisticas(prev => ({
        ...prev,
        total: prev.total - 1,
        ativas: prev.ativas - 1
      }));

      toast({
        title: "Oferta removida",
        description: "Oferta foi removida do sistema.",
      });
    }
  });

  // Configurar realtime para produtos
  useProdutosRealtime({
    onProdutoUpdated: (produtoAtualizado) => {
      // Atualizar produtos nas ofertas que usam este produto
      setPaginatedData(prev => ({
        ...prev,
        data: prev.data.map(oferta => 
          oferta.produto_id === produtoAtualizado.id 
            ? { ...oferta, produtos: produtoAtualizado }
            : oferta
        )
      }));

      toast({
        title: "Produto atualizado",
        description: `${produtoAtualizado.nome} foi atualizado.`,
      });
    }
  });

  // Carregar dados iniciais
  const carregarDadosIniciais = useCallback(async () => {
    try {
      setLoading(true);
      // Carregando dados iniciais
      
      const [supermercadosData, categoriasData, estatisticasResult] = await Promise.all([
        supermercadoService.getAll(),
        produtoService.buscarCategorias(),
        ofertaService.obterEstatisticas()
      ]);
      
      setSupermercados(supermercadosData || []);
      setCategorias(getServiceData(categoriasData, []));
      
      if (estatisticasResult.error) {
        throw new Error(estatisticasResult.error.message);
      }
      setEstatisticas(estatisticasResult.data);
      
      // Dados iniciais carregados
    } catch (error) {
      // Erro tratado via toast
      toast({
        title: "Erro",
        description: "Erro ao carregar dados iniciais.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Carregar ofertas com filtros e paginação
  const carregarOfertas = useCallback(async (filtros?: FiltrosOferta) => {
    try {
      const isPageChange = filtros?.page && filtros.page !== 1;
      
      if (isPageChange) {
        setLoadingPage(true);
      }
      
      // Carregando ofertas
      const result = await ofertaService.listarOfertas({
        ...filtros,
        pageSize: 20
      });
      
      if (result.error) {
        throw new Error(result.error.message);
      }
      setPaginatedData(result.data);
      // Ofertas carregadas com sucesso
    } catch (error) {
      // Erro tratado via toast
      toast({
        title: "Erro",
        description: "Erro ao carregar ofertas.",
        variant: "destructive",
      });
      setPaginatedData({
        data: [],
        total: 0,
        page: 1,
        pageSize: 20,
        totalPages: 0,
        hasNext: false,
        hasPrev: false
      });
    } finally {
      setLoadingPage(false);
    }
  }, [toast]);

  // Alternar status da oferta
  const alternarStatus = useCallback(async (id: string, ativo: boolean) => {
    try {
      setSaving(true);
      await ofertaService.alternarStatus(id, ativo);
      
      // Atualizar estado local
      setPaginatedData(prev => ({
        ...prev,
        data: prev.data.map(oferta => 
          oferta.id === id ? { ...oferta, ativo } : oferta
        )
      }));
      
      toast({
        title: "Sucesso",
        description: `Oferta ${ativo ? "ativada" : "desativada"} com sucesso.`,
      });
    } catch (error) {
      // Erro tratado via toast
      toast({
        title: "Erro",
        description: "Erro ao alterar status da oferta.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }, [toast]);

  // Alternar destaque da oferta
  const alternarDestaque = useCallback(async (id: string, destaque: boolean) => {
    try {
      setSaving(true);
      await ofertaService.alternarDestaque(id, destaque);
      
      // Atualizar estado local
      setPaginatedData(prev => ({
        ...prev,
        data: prev.data.map(oferta => 
          oferta.id === id ? { ...oferta, destaque } : oferta
        )
      }));
      
      toast({
        title: "Sucesso",
        description: `Oferta ${destaque ? "destacada" : "removida do destaque"} com sucesso.`,
      });
    } catch (error) {
      // Erro tratado via toast
      toast({
        title: "Erro",
        description: "Erro ao alterar destaque da oferta.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }, [toast]);

  // Deletar oferta
  const deletarOferta = useCallback(async (id: string) => {
    try {
      setSaving(true);
      await ofertaService.deletarOferta(id);
      
      // Remover do estado local
      setPaginatedData(prev => ({
        ...prev,
        data: prev.data.filter(oferta => oferta.id !== id),
        total: prev.total - 1
      }));
      
      toast({
        title: "Sucesso",
        description: "Oferta deletada com sucesso.",
      });
    } catch (error) {
      // Erro tratado via toast
      toast({
        title: "Erro",
        description: "Erro ao deletar oferta.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }, [toast]);

  // Recarregar tudo
  const recarregar = useCallback(async (filtros?: FiltrosOferta) => {
    await carregarOfertas(filtros);
    
    const estatisticasResult = await ofertaService.obterEstatisticas();
    if (estatisticasResult.data) {
      setEstatisticas(estatisticasResult.data);
    }
  }, [carregarOfertas]);

  // Inicializar dados
  useEffect(() => {
    carregarDadosIniciais();
  }, [carregarDadosIniciais]);

  return {
    // Estados
    ofertas: paginatedData.data,
    pagination: paginatedData,
    supermercados,
    categorias,
    estatisticas,
    loading,
    loadingPage,
    saving,
    
    // Ações
    carregarOfertas,
    alternarStatus,
    alternarDestaque,
    deletarOferta,
    recarregar
  };
}
