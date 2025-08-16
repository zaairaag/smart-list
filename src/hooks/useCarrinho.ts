import { useState, useCallback, useEffect } from 'react';
import { getServiceDataOrNull } from '@/utils/serviceHelpers';
import { listaService } from '@/services/listaService';

export interface ItemCarrinho {
  id: string;
  nome: string;
  preco: number;
  precoOriginal?: number;
  quantidade: number;
  categoria: string;
  supermercado?: string;
  observacoes?: string;
  unidade?: string;
}

export function useCarrinho() {
  const [itens, setItens] = useState<ItemCarrinho[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Carregar carrinho salvo no localStorage
  useEffect(() => {
    const carrinhoSalvo = localStorage.getItem('carrinho');
    if (carrinhoSalvo) {
      try {
        setItens(JSON.parse(carrinhoSalvo));
      } catch (error) {
        console.error('Erro ao carregar carrinho:', error);
      }
    }
    setIsLoading(false);
  }, []);

  // Salvar carrinho no localStorage sempre que mudar
  useEffect(() => {
    if (!isLoading) {
      localStorage.setItem('carrinho', JSON.stringify(itens));
    }
  }, [itens, isLoading]);

  const adicionarItem = useCallback((item: Omit<ItemCarrinho, 'id'>) => {
    setItens(prev => {
      const itemExistente = prev.find(i => 
        i.nome === item.nome && i.supermercado === item.supermercado
      );

      if (itemExistente) {
        return prev.map(i => 
          i.id === itemExistente.id 
            ? { ...i, quantidade: i.quantidade + item.quantidade }
            : i
        );
      }

      return [...prev, { ...item, id: Math.random().toString(36).substr(2, 9) }];
    });
  }, []);

  const removerItem = useCallback((id: string) => {
    setItens(prev => prev.filter(item => item.id !== id));
  }, []);

  const atualizarQuantidade = useCallback((id: string, quantidade: number) => {
    setItens(prev => 
      quantidade <= 0 
        ? prev.filter(item => item.id !== id)
        : prev.map(item => item.id === id ? { ...item, quantidade } : item)
    );
  }, []);

  const limparCarrinho = useCallback(() => {
    setItens([]);
  }, []);

  const salvarComoLista = useCallback(async (nomeLista: string, descricao?: string) => {
    try {
      const listaResult = await listaService.criarLista({
        nome: nomeLista,
        descricao,
        concluida: false,
        compartilhada: false
      });

      const lista = getServiceDataOrNull(listaResult);
      if (!lista) throw new Error('Erro ao criar lista');

      // Adicionar itens à lista
      for (const item of itens) {
        await listaService.adicionarItem(lista.id, {
          nome_produto: item.nome,
          categoria: item.categoria,
          quantidade: item.quantidade,
          unidade: item.unidade || 'un',
          preco_estimado: item.preco,
          comprado: false,
          supermercado: item.supermercado,
          observacoes: item.observacoes
        });
      }

      limparCarrinho();
      return lista;
    } catch (error) {
      console.error('Erro ao salvar lista:', error);
      throw error;
    }
  }, [itens, limparCarrinho]);

  const total = itens.reduce((acc, item) => acc + (item.preco * item.quantidade), 0);
  const totalItens = itens.reduce((acc, item) => acc + item.quantidade, 0);
  const suaEconomia = itens.reduce((acc, item) => {
    if (item.precoOriginal && item.precoOriginal > item.preco) {
      return acc + ((item.precoOriginal - item.preco) * item.quantidade);
    }
    return acc;
  }, 0);

  return {
    itens,
    isLoading,
    adicionarItem,
    removerItem,
    atualizarQuantidade,
    limparCarrinho,
    salvarComoLista,
    total,
    totalItens,
    suaEconomia
  };
}