import { useState, useEffect, useCallback, useMemo } from 'react';
import { produtoSimilaridadeService, ProdutoComSimilares } from '@/services/produtoSimilaridadeService';
import { useToast } from '@/hooks/use-toast';

export function useProdutosSimilares(produtoId?: string) {
  const [produtosSimilares, setProdutosSimilares] = useState<string[]>([]);
  const [produtosDisponiveis, setProdutosDisponiveis] = useState<ProdutoComSimilares[]>([]);
  const [loading, setLoading] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const { toast } = useToast();

  const carregarSimilares = useCallback(async () => {
    if (!produtoId) return;

    setLoading(true);
    try {
      const result = await produtoSimilaridadeService.buscarSimilares(produtoId);
      if (result.error) {
        throw new Error(result.error.message);
      }
      setProdutosSimilares(result.data || []);
    } catch (error) {
      console.error('Erro ao carregar produtos similares:', error);
      setProdutosSimilares([]);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os produtos similares",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [produtoId, toast]);

  const buscarProdutosDisponiveis = useCallback(async (busca?: string, categoria?: string) => {
    if (!produtoId) return;
    
    setLoading(true);
    try {
      const result = await produtoSimilaridadeService.buscarProdutosParaSelecao(
        busca, 
        categoria, 
        produtoId
      );
      if (result.error) {
        throw new Error(result.error.message);
      }
      setProdutosDisponiveis(result.data || []);
    } catch (error) {
      console.error('Erro ao buscar produtos disponíveis:', error);
      setProdutosDisponiveis([]);
      toast({
        title: "Erro",
        description: "Não foi possível buscar os produtos",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [produtoId, toast]);

  // Carrega produtos similares quando produtoId muda
  useEffect(() => {
    if (produtoId) {
      carregarSimilares();
    } else {
      setProdutosSimilares([]);
      setProdutosDisponiveis([]);
    }
  }, [produtoId, carregarSimilares]);

  const adicionarSimilar = useCallback((produtoSimilarId: string) => {
    if (!produtosSimilares.includes(produtoSimilarId)) {
      setProdutosSimilares(prev => [...prev, produtoSimilarId]);
    }
  }, [produtosSimilares]);

  const removerSimilar = useCallback((produtoSimilarId: string) => {
    setProdutosSimilares(prev => prev.filter(id => id !== produtoSimilarId));
  }, []);

  const toggleSimilar = useCallback((produtoSimilarId: string) => {
    if (produtosSimilares.includes(produtoSimilarId)) {
      removerSimilar(produtoSimilarId);
    } else {
      adicionarSimilar(produtoSimilarId);
    }
  }, [produtosSimilares, removerSimilar, adicionarSimilar]);

  const salvarSimilaridades = useCallback(async () => {
    if (!produtoId) return;

    setSalvando(true);
    try {
      const result = await produtoSimilaridadeService.definirSimilaridades(produtoId, produtosSimilares);
      if (result.error) {
        throw new Error(result.error.message);
      }
      toast({
        title: "Sucesso",
        description: "Produtos similares salvos com sucesso!"
      });
    } catch (error) {
      console.error('Erro ao salvar similaridades:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar os produtos similares",
        variant: "destructive"
      });
      throw error;
    } finally {
      setSalvando(false);
    }
  }, [produtoId, produtosSimilares, toast]);

  return {
    produtosSimilares,
    produtosDisponiveis,
    loading,
    salvando,
    carregarSimilares,
    buscarProdutosDisponiveis,
    adicionarSimilar,
    removerSimilar,
    toggleSimilar,
    salvarSimilaridades,
    setProdutosSimilares
  };
}