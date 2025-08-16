import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/providers/AuthProvider';
import { toast } from './use-toast';

export interface ProdutoFavorito {
  id: string;
  nome_produto: string;
  categoria?: string;
  supermercado_preferido?: string;
  preco_referencia?: number;
}

export function useFavoritos() {
  const { user } = useAuth();
  const [favoritos, setFavoritos] = useState<ProdutoFavorito[]>([]);
  const [loading, setLoading] = useState(false);

  const carregarFavoritos = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('produtos_favoritos')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setFavoritos((data as any[]) || []);
    } catch (error) {
      console.error('Erro ao carregar favoritos:', error);
    } finally {
      setLoading(false);
    }
  };

  const adicionarFavorito = async (produto: {
    nome: string;
    categoria?: string;
    supermercado?: string;
    preco?: number;
  }) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('produtos_favoritos')
        .insert({
          user_id: user.id,
          nome_produto: produto.nome,
          categoria: produto.categoria,
          supermercado_preferido: produto.supermercado,
          preco_referencia: produto.preco
        });

      if (error) throw error;
      
      toast({
        title: "Favorito adicionado",
        description: `${produto.nome} foi adicionado aos favoritos`,
      });
      
      // Update local state immediately for better UX
      const novoFavorito: ProdutoFavorito = {
        id: Date.now().toString(), // Temporary ID until real one is loaded
        nome_produto: produto.nome,
        categoria: produto.categoria,
        supermercado_preferido: produto.supermercado,
        preco_referencia: produto.preco
      };
      setFavoritos(prev => [...prev, novoFavorito]);
      
      // Reload to get real ID from database
      carregarFavoritos();
    } catch (error) {
      console.error('Erro ao adicionar favorito:', error);
      toast({
        title: "Erro",
        description: "Não foi possível adicionar aos favoritos",
        variant: "destructive",
      });
      // Reload on error to maintain consistency
      carregarFavoritos();
    }
  };

  const removerFavorito = async (id: string) => {
    try {
      const { error } = await supabase
        .from('produtos_favoritos')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      // Update local state immediately for better UX
      setFavoritos(prev => prev.filter(f => f.id !== id));
      
      toast({
        title: "Favorito removido",
        description: "Produto removido dos favoritos",
      });
    } catch (error) {
      console.error('Erro ao remover favorito:', error);
      toast({
        title: "Erro",
        description: "Não foi possível remover dos favoritos",
        variant: "destructive",
      });
      // Reload on error to maintain consistency
      carregarFavoritos();
    }
  };

  const removerFavoritoPorNome = async (nomeProduto: string) => {
    const favorito = favoritos.find(f => f.nome_produto === nomeProduto);
    if (favorito) {
      await removerFavorito(favorito.id);
    }
  };

  const isFavorito = (nomeProduto: string) => {
    return favoritos.some(f => f.nome_produto === nomeProduto);
  };

  useEffect(() => {
    carregarFavoritos();
  }, [user]);

  const getFavoritosPorCategoria = () => {
    const grupos: { [key: string]: ProdutoFavorito[] } = {};
    favoritos.forEach(favorito => {
      const categoria = favorito.categoria || 'Outros';
      if (!grupos[categoria]) {
        grupos[categoria] = [];
      }
      grupos[categoria].push(favorito);
    });
    return grupos;
  };

  return {
    favoritos,
    loading,
    adicionarFavorito,
    removerFavorito,
    removerFavoritoPorNome,
    isFavorito,
    carregarFavoritos,
    favoritosPorCategoria: getFavoritosPorCategoria()
  };
}