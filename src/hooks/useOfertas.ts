import { useState, useEffect, useCallback, useMemo } from 'react';
import { produtoService, Oferta } from '@/services/produtoService';
import { toast } from '@/hooks/use-toast';
import { useCache } from './useCache';
import { useDebounce } from './useDebounce';
import { useOfertasSimilares } from './useOfertasSimilares';
import { useOfertasRealtime } from './useOfertasRealtime';
import { useProdutosRealtime } from './useProdutosRealtime';

interface FiltrosOferta {
  categoria: string;
  supermercado: string;
  ordenacao: 'preco' | 'desconto' | 'nome' | 'relevancia';
  busca: string;
  precoMin?: number;
  precoMax?: number;
  apenasDestaque?: boolean;
  apenasPromocoes?: boolean;
  apenasProximosVencimento?: boolean;
  supermercados?: string[];
}

export function useOfertas() {
  const [ofertas, setOfertas] = useState<Oferta[]>([]);
  const [categorias, setCategorias] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [hasMoreData, setHasMoreData] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [filtros, setFiltros] = useState<FiltrosOferta>({
    categoria: 'Todas',
    supermercado: '',
    ordenacao: 'desconto',
    busca: '',
    precoMin: 0,
    precoMax: 1000,
    apenasDestaque: false,
    apenasPromocoes: false,
    apenasProximosVencimento: false,
    supermercados: []
  });

  const cache = useCache<Oferta[]>(10 * 60 * 1000); // 10 minutes cache
  const categoriasCache = useCache<string[]>(30 * 60 * 1000); // 30 minutes cache
  const debouncedBusca = useDebounce(filtros.busca, 500); // 500ms debounce

  // Hook para agrupamento por similaridade
  const { 
    ofertasAgrupadasPorSimilaridade, 
    loading: loadingSimilaridade 
  } = useOfertasSimilares(ofertas, debouncedBusca);

  // Configurar realtime para sincronização automática
  useOfertasRealtime({
    onOfertaCreated: (novaOferta) => {
      // Verificar se a nova oferta atende aos filtros atuais
      const atendeFiltroCat = filtros.categoria === 'Todas' || novaOferta.produtos?.categoria === filtros.categoria;
      const atendeFiltrSuper = !filtros.supermercado || novaOferta.supermercado_id === filtros.supermercado;
      const atendeFiltrPromocao = !filtros.apenasPromocoes || novaOferta.destaque;
      
      if (atendeFiltroCat && atendeFiltrSuper && atendeFiltrPromocao && novaOferta.ativo) {
        setOfertas(prev => [novaOferta as Oferta, ...prev]);
        // Invalidar cache para próxima busca
        invalidateCache();
      }
    },
    onOfertaUpdated: (ofertaAtualizada) => {
      setOfertas(prev => {
        const index = prev.findIndex(o => o.id === ofertaAtualizada.id);
        if (index >= 0) {
          // Verificar se ainda atende aos filtros
          const atendeFiltroCat = filtros.categoria === 'Todas' || ofertaAtualizada.produtos?.categoria === filtros.categoria;
          const atendeFiltrSuper = !filtros.supermercado || ofertaAtualizada.supermercado_id === filtros.supermercado;
          const atendeFiltrPromocao = !filtros.apenasPromocoes || ofertaAtualizada.destaque;
          
          if (atendeFiltroCat && atendeFiltrSuper && atendeFiltrPromocao && ofertaAtualizada.ativo) {
            // Atualizar oferta existente
            const newOfertas = [...prev];
            newOfertas[index] = ofertaAtualizada as Oferta;
            return newOfertas;
          } else {
            // Remover oferta que não atende mais aos filtros
            return prev.filter(o => o.id !== ofertaAtualizada.id);
          }
        } else if (ofertaAtualizada.ativo) {
          // Adicionar nova oferta se não existia e atende aos filtros
          const atendeFiltroCat = filtros.categoria === 'Todas' || ofertaAtualizada.produtos?.categoria === filtros.categoria;
          const atendeFiltrSuper = !filtros.supermercado || ofertaAtualizada.supermercado_id === filtros.supermercado;
          const atendeFiltrPromocao = !filtros.apenasPromocoes || ofertaAtualizada.destaque;
          
          if (atendeFiltroCat && atendeFiltrSuper && atendeFiltrPromocao) {
            return [ofertaAtualizada as Oferta, ...prev];
          }
        }
        return prev;
      });
    },
    onOfertaDeleted: (ofertaId) => {
      setOfertas(prev => prev.filter(oferta => oferta.id !== ofertaId));
    }
  });

  // Configurar realtime para produtos - sincronizar mudanças de nome
  useProdutosRealtime({
    onProdutoUpdated: (produtoAtualizado) => {
      setOfertas(prev => prev.map(oferta => 
        oferta.produto_id === produtoAtualizado.id 
          ? { ...oferta, produtos: { ...oferta.produtos, ...produtoAtualizado } }
          : oferta
      ));
    }
  });

  // Função para carregar todas as ofertas de uma vez (carregamento inicial)
  const carregarTodasOfertas = useCallback(async () => {
    try {
      setIsLoading(true);
      
      // Carregar categorias com cache (apenas uma vez)
      if (categorias.length === 0) {
        const cacheKey = 'categorias';
        let categoriasData = categoriasCache.get(cacheKey);
        
        if (!categoriasData) {
          const result = await produtoService.buscarCategorias();
          categoriasData = result.error ? [] : result.data;
          if (!result.error) {
            categoriasCache.set(cacheKey, categoriasData);
          }
        }
        
        setCategorias(['Todas', ...categoriasData]);
      }

      // Configurar filtros da query para carregar TODAS as ofertas iniciais
      const filtrosQuery = {
        categoria: filtros.categoria !== 'Todas' ? filtros.categoria : undefined,
        supermercado: filtros.supermercado || undefined,
        ordenacao: filtros.ordenacao,
        busca: debouncedBusca || undefined,
        precoMin: filtros.precoMin,
        precoMax: filtros.precoMax,
        apenasDestaque: filtros.apenasDestaque,
        apenasPromocoes: filtros.apenasPromocoes,
        apenasProximosVencimento: filtros.apenasProximosVencimento,
        supermercados: filtros.supermercados?.length ? filtros.supermercados : undefined,
        limite: 1000, // Carregar todas as ofertas disponíveis
        offset: 0
      };

      const cacheKey = `ofertas-all-${JSON.stringify(filtrosQuery)}`;
      let ofertasData = cache.get(cacheKey);

      if (!ofertasData) {

        const result = await produtoService.buscarOfertas(filtrosQuery);
        ofertasData = result.error ? [] : result.data;
        if (!result.error) {
          cache.set(cacheKey, ofertasData, { ttl: 5 * 60 * 1000 }); // 5 minutes cache para dados completos
        }
      }


      
      setOfertas(ofertasData);
      setHasMoreData(false); // Não há mais dados para carregar pois carregamos tudo
      setCurrentPage(0);

    } catch (error) {
      console.error('❌ Erro ao carregar ofertas:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as ofertas.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setIsInitialLoading(false);
    }
  }, [filtros, categorias.length, debouncedBusca, cache, categoriasCache]);

  // Função para paginação incremental (quando usuário solicita mais)
  const carregarMaisDados = useCallback(async () => {
    if (!hasMoreData || isLoading) return;

    try {
      setIsLoading(true);
      const nextPage = currentPage + 1;
      
      const filtrosQuery = {
        categoria: filtros.categoria !== 'Todas' ? filtros.categoria : undefined,
        supermercado: filtros.supermercado || undefined,
        ordenacao: filtros.ordenacao,
        busca: debouncedBusca || undefined,
        precoMin: filtros.precoMin,
        precoMax: filtros.precoMax,
        apenasDestaque: filtros.apenasDestaque,
        apenasPromocoes: filtros.apenasPromocoes,
        apenasProximosVencimento: filtros.apenasProximosVencimento,
        supermercados: filtros.supermercados?.length ? filtros.supermercados : undefined,
        limite: 50,
        offset: nextPage * 50
      };

      const result = await produtoService.buscarOfertas(filtrosQuery);
      const novasOfertas = result.error ? [] : result.data;
      
      if (novasOfertas.length > 0) {
        setOfertas(prev => [...prev, ...novasOfertas]);
        setCurrentPage(nextPage);
        setHasMoreData(novasOfertas.length === 50);
      } else {
        setHasMoreData(false);
      }

    } catch (error) {
      console.error('❌ Erro ao carregar mais ofertas:', error);
    } finally {
      setIsLoading(false);
    }
  }, [hasMoreData, isLoading, currentPage, filtros, debouncedBusca]);

  // Carregar todas as ofertas quando filtros mudarem
  useEffect(() => {
    carregarTodasOfertas();
  }, [filtros, debouncedBusca]);

  const atualizarFiltros = useCallback((novosFiltros: Partial<FiltrosOferta>) => {
    setFiltros(prev => ({ ...prev, ...novosFiltros }));
    // Clear cache when filters change
    cache.clear();
  }, [cache]);

  const filtrarOfertas = useCallback((termoBusca: string) => {
    return ofertas.filter(oferta => 
      oferta.produtos.nome.toLowerCase().includes(termoBusca.toLowerCase()) ||
      oferta.supermercados.nome.toLowerCase().includes(termoBusca.toLowerCase())
    );
  }, [ofertas]);

  // Manter compatibilidade com código existente - agrupamento simples
  const agruparOfertasPorProduto = useCallback(() => {
    const grupos = new Map<string, Oferta[]>();
    ofertas.forEach(oferta => {
      const chaveGrupo = oferta.produto_id;
      
      if (!grupos.has(chaveGrupo)) {
        grupos.set(chaveGrupo, []);
      }
      grupos.get(chaveGrupo)!.push(oferta);
    });
    return grupos;
  }, [ofertas]);

  const ofertasAgrupadas = useMemo(() => agruparOfertasPorProduto(), [agruparOfertasPorProduto]);

  const invalidateCache = useCallback(() => {
    cache.clear();
    categoriasCache.clear();
  }, [cache, categoriasCache]);

  return {
    ofertas,
    categorias,
    isLoading,
    isInitialLoading,
    loadingSimilaridade,
    hasMoreData,
    filtros,
    atualizarFiltros,
    filtrarOfertas,
    recarregar: () => carregarTodasOfertas(),
    carregarMaisDados,
    ofertasAgrupadas, // Agrupamento simples (compatibilidade)
    ofertasAgrupadasPorSimilaridade, // Novo agrupamento inteligente
    invalidateCache
  };
}
