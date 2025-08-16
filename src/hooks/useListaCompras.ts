import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { listaService } from '@/services/listaService';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { calculateTotalEconomyFromHook } from '@/services/economyService';
import { getOfertaExpirationInfo } from '@/utils/ofertaUtils';
import { logger } from '@/utils/logger';
import { supabase } from '@/integrations/supabase/client';
import { useOptimizedEconomy } from './useOptimizedEconomy';
import { economyLogger } from '@/utils/economyLogger';

export interface ItemLista {
  id: string;
  nome: string;
  preco: number;           // Preço da oferta (com desconto)
  precoOriginal?: number;  // Preço original (sem desconto)
  quantidade: number;
  categoria: string;
  supermercado?: string;
  observacoes?: string;
  unidade?: string;
}

export function useListaCompras() {
  const [itens, setItens] = useState<ItemLista[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [listaAtualId, setListaAtualId] = useState<string | null>(null);
  const [economiaFromDB, setEconomiaFromDB] = useState<number>(0);
  const [isUpdatingEconomy, setIsUpdatingEconomy] = useState(false);
  const { user } = useSupabaseAuth();

  // Ref para controlar se o componente está montado
  const isMountedRef = useRef<boolean>(true);
  const subscriptionRef = useRef<any>(null);

  // Hook otimizado para economia
  const { 
    economia: suaEconomia, 
    isCalculating: isCalculatingEconomy,
    calculateEconomyOptimized,
    performanceMetrics,
    cleanup: cleanupEconomy
  } = useOptimizedEconomy({ 
    itens, 
    economiaFromDB,
    onEconomyChange: (newEconomy) => {
      if (isMountedRef.current) {
        logger.economy.result('✅ Economia local calculada', {
          economia: newEconomy,
          performance: performanceMetrics
        });
      }
    }
  });

  // Função para gerar nome da lista do dia com fuso horário do Mato Grosso
  const gerarNomeListaDoDia = () => {
    // Criar data atual no fuso horário do Mato Grosso (UTC-4)
    const agora = new Date();
    const hojeMatoGrosso = new Date(agora.toLocaleString("en-US", {timeZone: "America/Cuiaba"}));
    
    const formatador = new Intl.DateTimeFormat('pt-BR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Cuiaba'
    });
    
    const nomeListaDia = `Lista de ${formatador.format(hojeMatoGrosso)}`;
    
    return nomeListaDia;
  };

  // Cleanup function melhorada para subscriptions
  const cleanupSubscriptions = useCallback(() => {
    if (subscriptionRef.current) {
      supabase.removeChannel(subscriptionRef.current);
      subscriptionRef.current = null;

    }
  }, []);

  // Função para forçar recálculo da economia
  const forceEconomyRecalculation = useCallback(async (delay = 150) => {
    if (!listaAtualId || !isMountedRef.current) return;

    logger.economy.calculation('🔄 Forçando recálculo da economia', { listaId: listaAtualId });
    setIsUpdatingEconomy(true);

    setTimeout(async () => {
      try {
        const listaResult = await listaService.buscarLista(listaAtualId);
        if (!listaResult.error && listaResult.data && isMountedRef.current) {
          const novaEconomia = listaResult.data.total_economia || 0;
          
          logger.economy.result('💰 Economia atualizada via recálculo forçado', {
            economiaAnterior: economiaFromDB,
            economiaAtual: novaEconomia,
            diferenca: novaEconomia - economiaFromDB
          });
          
          setEconomiaFromDB(novaEconomia);
        }
      } catch (error) {
        logger.error('❌ Erro no recálculo forçado', error);
      } finally {
        if (isMountedRef.current) {
          setIsUpdatingEconomy(false);
        }
      }
    }, delay);
  }, [listaAtualId, economiaFromDB]);

  // Subscription em tempo real otimizada
  useEffect(() => {
    if (!listaAtualId || !user || !isMountedRef.current) {
      cleanupSubscriptions();
      return;
    }



    // Limpar subscription anterior
    cleanupSubscriptions();

    try {
      // Subscription UNIFICADA para mudanças nos itens E na lista
      const channel = supabase
        .channel(`lista-economia-${listaAtualId}`)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'itens_lista',
          filter: `lista_id=eq.${listaAtualId}`
        }, (payload) => {
          if (!isMountedRef.current) return;

          logger.economy.calculation('📊 Item modificado - recalculando economia', { 
            event: payload.eventType,
            item: payload.new || payload.old
          });
          
          // Recálculo imediato com delay mínimo
          setTimeout(() => {
            forceEconomyRecalculation(50);
          }, 25);
        })
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'listas_compras',
          filter: `id=eq.${listaAtualId}`
        }, (payload) => {
          if (!isMountedRef.current) return;

          logger.economy.result('💾 Lista atualizada diretamente', { 
            payload: payload.new
          });
          
          if (payload.new && typeof payload.new.total_economia === 'number') {
            setEconomiaFromDB(payload.new.total_economia);
          }
        })
        .subscribe();

      subscriptionRef.current = channel;

    } catch (error) {
      logger.error('❌ Erro ao configurar subscription', error);
      cleanupSubscriptions();
    }

    return cleanupSubscriptions;
  }, [listaAtualId, user, cleanupSubscriptions, forceEconomyRecalculation]);

  // Carregar ou criar lista do dia
  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    const carregarListaDoDia = async () => {
      try {
        setIsLoading(true);

        
        const nomeListaDoDia = gerarNomeListaDoDia();
        
        // Buscar lista do dia com query melhorada
        let listaDoDiaResult = await listaService.buscarListaDoDia();
        let listaDoDia = listaDoDiaResult.error ? null : listaDoDiaResult.data;
        
        // Se não encontrou pela query específica, buscar manualmente por nome exato
        if (!listaDoDia && isMounted) {

          
          const listasResult = await listaService.buscarListas();
          const listas = listasResult.error ? [] : listasResult.data;
          
          // Procurar lista que não esteja concluída e tenha o nome EXATO do dia
          listaDoDia = listas.find(lista => 
            !lista.concluida && lista.nome === nomeListaDoDia
          );
          
          if (listaDoDia) {
            logger.info('✅ Lista do dia encontrada por nome exato', { nome: listaDoDia.nome });
          }
        }
        
        // Se ainda não existir, criar nova lista com nome correto
        if (!listaDoDia && isMounted) {
          logger.info('➕ Criando nova lista do dia', { nome: nomeListaDoDia });
          const novaListaResult = await listaService.criarLista({
            nome: nomeListaDoDia,
            descricao: 'Lista automática para ofertas de hoje',
            concluida: false,
            compartilhada: false
          });
          listaDoDia = novaListaResult.error ? null : novaListaResult.data;
        }

        if (listaDoDia && isMounted) {
          setListaAtualId(listaDoDia.id);
          setEconomiaFromDB(listaDoDia.total_economia || 0);
          
          // Mapear itens usando novos campos com fallback para antigos
          const itensFormatados = listaDoDia.itens?.map(item => ({
            id: item.id,
            nome: item.nome_produto,
            preco: item.preco_oferta || item.preco_estimado || 0,
            precoOriginal: item.preco_original || item.preco_pago || undefined,
            quantidade: item.quantidade || 1,
            categoria: item.categoria || '',
            supermercado: item.supermercado || '',
            observacoes: item.observacoes || '',
            unidade: item.unidade || 'un'
          })) || [];
          
          setItens(itensFormatados);
        }
      } catch (error) {
        logger.error('❌ Erro ao carregar lista do dia', error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    carregarListaDoDia();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Função otimizada para invalidar cache com retry
  const invalidarCacheEconomiaComRetry = useCallback(async (tentativa = 1, maxTentativas = 2) => {
    if (!listaAtualId) return;
    
    const operationId = economyLogger.startOperation('invalidar_cache', { 
      listaId: listaAtualId, 
      tentativa 
    });

    try {

      
      const listaResult = await listaService.buscarLista(listaAtualId);
      if (!listaResult.error && listaResult.data) {
        const novaEconomia = listaResult.data.total_economia || 0;
        
        economyLogger.logEconomyUpdate('database', {
          previousEconomy: economiaFromDB,
          newEconomy: novaEconomia,
          itemsCount: itens.length
        });
        
        setEconomiaFromDB(novaEconomia);
        economyLogger.endOperation(operationId, { economia: novaEconomia });
        return;
      }
      
      // Se falhou e ainda há tentativas, retry
      if (tentativa < maxTentativas) {
        setTimeout(() => {
          invalidarCacheEconomiaComRetry(tentativa + 1, maxTentativas);
        }, 100 * tentativa);
      } else {
        economyLogger.failOperation(operationId, new Error('Max tentativas atingidas'));
      }
    } catch (error) {
      logger.error(`❌ Erro ao invalidar cache (tentativa ${tentativa})`, error);
      if (tentativa < maxTentativas) {
        setTimeout(() => {
          invalidarCacheEconomiaComRetry(tentativa + 1, maxTentativas);
        }, 100 * tentativa);
      } else {
        economyLogger.failOperation(operationId, error);
      }
    }
  }, [listaAtualId, economiaFromDB, itens.length]);

  // Função para validar e converter preço original
  const processarPrecoOriginal = (precoOriginal: any, precoOferta: number): number | null => {
    if (precoOriginal === null || precoOriginal === undefined) {
      return null;
    }
    
    let numero: number;
    
    if (typeof precoOriginal === 'number') {
      numero = precoOriginal;
    } else if (typeof precoOriginal === 'string') {
      const cleanString = precoOriginal.replace(/[^\d,.-]/g, '');
      numero = parseFloat(cleanString.replace(',', '.'));
    } else {
      return null;
    }
    
    if (isNaN(numero) || numero <= 0 || numero <= precoOferta) {
      return null;
    }
    
    return numero;
  };

  const adicionarItem = useCallback(async (item: Omit<ItemLista, 'id'> & { data_fim?: string }) => {
    if (!listaAtualId || !user) return;

    const operationId = economyLogger.startOperation('adicionar_item', { 
      produto: item.nome,
      preco: item.preco,
      precoOriginal: item.precoOriginal
    });

    // Verificar se é uma oferta expirada
    if (item.data_fim) {
      const expirationInfo = getOfertaExpirationInfo(item.data_fim);
      if (expirationInfo.isExpired) {
        logger.warn('⚠️ Tentativa de adicionar oferta expirada', { produto: item.nome });
        throw new Error('Esta oferta já expirou e não pode ser adicionada à lista.');
      }
    }

    try {
      logger.info('➕ Adicionando item à lista', { produto: item.nome });
      
      // Verificar se item já existe
      const itemExistente = itens.find(i => 
        i.nome === item.nome && i.supermercado === item.supermercado
      );

      if (itemExistente) {
        // Atualizar quantidade se já existe
        const novaQuantidade = itemExistente.quantidade + item.quantidade;
        const novosItens = itens.map(i => 
          i.id === itemExistente.id 
            ? { ...i, quantidade: novaQuantidade }
            : i
        );
        
        // Calcular preview otimizado
        const previewEconomy = calculateEconomyOptimized(novosItens);
        setItens(novosItens);
        
        await listaService.atualizarItem(itemExistente.id, {
          quantidade: novaQuantidade
        });
        
        economyLogger.endOperation(operationId, {
          tipo: 'atualizar_quantidade',
          economia: previewEconomy
        });
        

      } else {
        // Processar preço original
        const precoOriginalProcessado = processarPrecoOriginal(item.precoOriginal, item.preco);
        
        // Criar item para preview imediato
        const itemParaPreview: ItemLista = {
          id: 'preview-' + Date.now(),
          nome: item.nome,
          preco: item.preco,
          precoOriginal: precoOriginalProcessado || undefined,
          quantidade: item.quantidade,
          categoria: item.categoria,
          supermercado: item.supermercado || '',
          observacoes: item.observacoes || '',
          unidade: item.unidade || 'un'
        };
        
        // Adicionar para preview imediato
        const novosItens = [...itens, itemParaPreview];
        const previewEconomy = calculateEconomyOptimized(novosItens);
        setItens(novosItens);
        
        // Salvar no banco em paralelo
        const novoItemResult = await listaService.adicionarItem(listaAtualId, {
          nome_produto: item.nome,
          categoria: item.categoria,
          quantidade: item.quantidade,
          unidade: item.unidade || 'un',
          preco_oferta: item.preco,
          preco_original: precoOriginalProcessado,
          comprado: false,
          supermercado: item.supermercado,
          observacoes: item.observacoes
        });

        if (!novoItemResult.error) {
          const novoItem = novoItemResult.data;
          
          const itemFormatado: ItemLista = {
            id: novoItem.id,
            nome: novoItem.nome_produto,
            preco: novoItem.preco_oferta || novoItem.preco_estimado || 0,
            precoOriginal: novoItem.preco_original || novoItem.preco_pago || undefined,
            quantidade: novoItem.quantidade || 1,
            categoria: novoItem.categoria || '',
            supermercado: novoItem.supermercado || '',
            observacoes: novoItem.observacoes || '',
            unidade: novoItem.unidade || 'un'
          };
          
          // Substituir preview pelo item real
          setItens(prev => prev.map(i => 
            i.id === itemParaPreview.id ? itemFormatado : i
          ));
          
          economyLogger.endOperation(operationId, {
            tipo: 'novo_item',
            economia: previewEconomy,
            itemId: itemFormatado.id
          });
        }
      }

      // Invalidar cache otimizado
      setTimeout(() => {
        invalidarCacheEconomiaComRetry();
      }, 50);

    } catch (error) {
      economyLogger.failOperation(operationId, error);
      logger.error('❌ Erro ao adicionar item', error);
      throw error;
    }
  }, [listaAtualId, itens, user, invalidarCacheEconomiaComRetry, calculateEconomyOptimized, processarPrecoOriginal]);

  const removerItem = useCallback(async (id: string) => {
    if (!user) return;

    try {
      // Calcular preview imediato usando hook otimizado
      const novosItens = itens.filter(item => item.id !== id);
      calculateEconomyOptimized(novosItens);
      setItens(novosItens);
      
      await listaService.removerItem(id);
      
      // Invalidar cache
      setTimeout(() => {
        invalidarCacheEconomiaComRetry();
      }, 50);
    } catch (error) {
      logger.error('❌ Erro ao remover item', error);
      // Em caso de erro, forçar recálculo
      calculateEconomyOptimized(itens);
    }
  }, [user, invalidarCacheEconomiaComRetry, itens, calculateEconomyOptimized]);

  const atualizarQuantidade = useCallback(async (id: string, quantidade: number) => {
    if (!user) return;

    try {
      if (quantidade <= 0) {
        await removerItem(id);
      } else {
        // Calcular preview imediato usando hook otimizado
        const novosItens = itens.map(item => 
          item.id === id ? { ...item, quantidade } : item
        );
        calculateEconomyOptimized(novosItens);
        setItens(novosItens);
        
        await listaService.atualizarItem(id, { quantidade });
        
        // Invalidar cache
        setTimeout(() => {
          invalidarCacheEconomiaComRetry();
        }, 50);
      }
    } catch (error) {
      logger.error('❌ Erro ao atualizar quantidade', error);
      // Em caso de erro, forçar recálculo
      calculateEconomyOptimized(itens);
    }
  }, [user, removerItem, invalidarCacheEconomiaComRetry, itens, calculateEconomyOptimized]);

  const limparLista = useCallback(async () => {
    if (!user) return;

    try {
      // Preview imediato usando hook otimizado
      setItens([]);
      calculateEconomyOptimized([]);
      
      for (const item of itens) {
        await listaService.removerItem(item.id);
      }
      setEconomiaFromDB(0);
      logger.info('🧹 Lista limpa');
    } catch (error) {
      logger.error('❌ Erro ao limpar lista', error);
    }
  }, [itens, user, calculateEconomyOptimized]);

  // Cleanup completo ao desmontar
  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      cleanupSubscriptions();
      cleanupEconomy();

    };
  }, [cleanupSubscriptions, cleanupEconomy]);

  const total = itens.reduce((acc, item) => acc + (item.preco * item.quantidade), 0);
  const totalItens = itens.reduce((acc, item) => acc + item.quantidade, 0);

  return {
    itens,
    isLoading,
    listaAtualId,
    nomeListaDoDia: gerarNomeListaDoDia(),
    adicionarItem,
    removerItem,
    atualizarQuantidade,
    limparLista,
    total,
    totalItens,
    suaEconomia,
    isCalculatingEconomy: isCalculatingEconomy || isUpdatingEconomy,
    performanceMetrics
  };
}
