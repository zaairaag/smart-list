import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { logger } from '@/utils/logger';
import { trialService } from './trialService';
import { TrialResourceType } from '@/types/trial';

export interface ItemLista {
  id: string;
  lista_id: string;
  nome_produto: string;
  categoria?: string;
  quantidade: number;
  unidade: string;
  preco_oferta?: number;      // Preço com desconto (novo campo)
  preco_original?: number;    // Preço sem desconto (novo campo)
  comprado: boolean;
  supermercado?: string;
  observacoes?: string;
  // Campos deprecated mantidos para compatibilidade
  preco_estimado?: number;
  preco_pago?: number;
}

export interface ListaCompras {
  id: string;
  nome: string;
  descricao?: string;
  data_criacao: string;
  data_compra?: string;
  concluida: boolean;
  total_estimado?: number;
  total_gasto?: number;
  total_economia?: number;
  compartilhada: boolean;
  codigo_compartilhamento?: string;
  itens?: ItemLista[];
}

class ListaService extends ServiceBase {
  async buscarListaDoDia(): Promise<ServiceResult<ListaCompras | null>> {
    return this.executeQuery(async () => {
      logger.database.query('📋 Buscando lista do dia (com fuso horário correto)');

      // Gerar nome esperado da lista do dia no fuso horário do Mato Grosso
      const agora = new Date();
      const hojeMatoGrosso = new Date(agora.toLocaleString("en-US", {timeZone: "America/Cuiaba"}));
      
      const formatador = new Intl.DateTimeFormat('pt-BR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'America/Cuiaba'
      });
      const nomeEsperado = `Lista de ${formatador.format(hojeMatoGrosso)}`;

      logger.debug('🔍 Procurando lista com nome:', { 
        nomeEsperado,
        timeZone: 'America/Cuiaba',
        dataAtual: hojeMatoGrosso.toISOString()
      });

      // Buscar primeiro por nome exato da lista do dia atual
      let result = await supabase
        .from('listas_compras')
        .select(`
          *,
          itens:itens_lista(*)
        `)
        .eq('concluida', false)
        .eq('nome', nomeEsperado)
        .order('data_criacao', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Se não encontrou por nome exato, buscar de forma mais flexível
      if (!result.data) {
        logger.debug('🔍 Buscando de forma flexível por nome contendo "Lista de"');
        
        result = await supabase
          .from('listas_compras')
          .select(`
            *,
            itens:itens_lista(*)
          `)
          .eq('concluida', false)
          .ilike('nome', `%Lista de%`)
          .order('data_criacao', { ascending: false })
          .limit(1)
          .maybeSingle();
      }

      logger.database.query('✅ Query lista do dia executada', { 
        nomeEsperado,
        encontrou: !!result.data,
        nomeEncontrado: result.data?.nome,
        timeZone: 'America/Cuiaba'
      });

      return result;
    }, 'buscarListaDoDia');
  }

  async criarLista(lista: Omit<ListaCompras, 'id' | 'data_criacao'>): Promise<ServiceResult<ListaCompras>> {
    return this.executeQuery(async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      logger.database.query('Criando nova lista de compras', { nome: lista.nome });

      // Validar limite de trial antes de criar - implementação básica
      // TODO: Implementar validação real quando trialService estiver pronto

      // Criar a lista
      const result = await supabase
        .from('listas_compras')
        .insert({
          ...lista,
          user_id: user.id
        })
        .select()
        .single();

      // Se criou com sucesso, incrementar uso
      if (result.data) {
        await trialService.incrementResourceUsage(user.id, TrialResourceType.LISTS, 1);
      }

      return result;
    }, 'criarLista');
  }

  async buscarListas(): Promise<ServiceResult<ListaCompras[]>> {
    return this.executeQuery(async () => {
      logger.database.query('Buscando listas de compras do usuário');

      return await supabase
        .from('listas_compras')
        .select(`
          *,
          itens:itens_lista(*)
        `)
        .order('data_criacao', { ascending: false });
    }, 'buscarListas');
  }

  async buscarListasAnteriores(offset: number = 0, limit: number = 6): Promise<ServiceResult<ListaCompras[]>> {
    return this.executeQuery(async () => {
      logger.database.query('Buscando listas anteriores', { offset, limit });

      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      return await supabase
        .from('listas_compras')
        .select(`
          *,
          itens:itens_lista(*)
        `)
        .lt('data_criacao', hoje.toISOString())
        .order('data_criacao', { ascending: false })
        .range(offset, offset + limit - 1);
    }, 'buscarListasAnteriores');
  }

  async contarListasAnteriores(): Promise<ServiceResult<number>> {
    return this.executeQuery(async () => {
      logger.database.query('Contando listas anteriores');

      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      const result = await supabase
        .from('listas_compras')
        .select('id', { count: 'exact', head: true })
        .lt('data_criacao', hoje.toISOString());

      return { data: result.count || 0, error: result.error };
    }, 'contarListasAnteriores');
  }

  async buscarLista(id: string): Promise<ServiceResult<ListaCompras>> {
    return this.executeQuery(async () => {
      logger.database.query('Buscando lista específica', { id });

      return await supabase
        .from('listas_compras')
        .select(`
          *,
          itens:itens_lista(*)
        `)
        .eq('id', id)
        .single();
    }, 'buscarLista');
  }

  async adicionarItem(listaId: string, item: Omit<ItemLista, 'id' | 'lista_id'>): Promise<ServiceResult<ItemLista>> {
    return this.executeQuery(async () => {
      logger.database.query('Adicionando item à lista', { listaId, produto: item.nome_produto });

      // Preparar dados usando novos campos com nomes corretos
      const itemData = {
        ...item,
        lista_id: listaId,
        // Usar novos campos primeiro
        preco_oferta: item.preco_oferta || item.preco_estimado,
        preco_original: item.preco_original || item.preco_pago,
        // Manter campos antigos para compatibilidade durante transição
        preco_estimado: item.preco_oferta || item.preco_estimado,
        preco_pago: item.preco_original || item.preco_pago
      };

      return await supabase
        .from('itens_lista')
        .insert(itemData)
        .select()
        .single();
    }, 'adicionarItem');
  }

  async atualizarItem(itemId: string, updates: Partial<ItemLista>): Promise<ServiceResult<ItemLista>> {
    return this.executeQuery(async () => {
      logger.database.query('Atualizando item da lista', { itemId, updates });

      // Preparar atualizações usando novos campos
      const updateData = { ...updates };
      
      // Se atualizando preços, usar novos campos e manter compatibilidade
      if (updates.preco_oferta !== undefined) {
        updateData.preco_estimado = updates.preco_oferta;
      }
      if (updates.preco_original !== undefined) {
        updateData.preco_pago = updates.preco_original;
      }
      
      return await supabase
        .from('itens_lista')
        .update(updateData)
        .eq('id', itemId)
        .select()
        .single();
    }, 'atualizarItem');
  }

  async removerItem(itemId: string): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      logger.database.query('Removendo item da lista', { itemId });

      const result = await supabase
        .from('itens_lista')
        .delete()
        .eq('id', itemId);

      return { data: null, error: result.error };
    }, 'removerItem');
  }

  async marcarItemComprado(itemId: string, comprado: boolean, precoFinal?: number): Promise<ServiceResult<ItemLista>> {
    return this.executeQuery(async () => {
      const updates: any = { comprado };
      
      // Se fornecido preço final, usar novos campos
      if (precoFinal !== undefined) {
        updates.preco_original = precoFinal;
        updates.preco_pago = precoFinal; // Manter compatibilidade
      }

      logger.database.query('Marcando item como comprado', { itemId, comprado, precoFinal });

      return await supabase
        .from('itens_lista')
        .update(updates)
        .eq('id', itemId)
        .select()
        .single();
    }, 'marcarItemComprado');
  }

  async finalizarCompras(listaId: string): Promise<ServiceResult<ListaCompras>> {
    return this.executeQuery(async () => {
      logger.database.query('Finalizando compras da lista', { listaId });

      // Buscar itens com novos campos (fallback para antigos)
      const { data: itens } = await supabase
        .from('itens_lista')
        .select('preco_original, preco_oferta, preco_pago, preco_estimado')
        .eq('lista_id', listaId)
        .eq('comprado', true);

      // Calcular totais usando novos campos com fallback
      const totalGasto = itens?.reduce((sum, item) => {
        const precoFinal = item.preco_original || item.preco_pago || 0;
        return sum + precoFinal;
      }, 0) || 0;

      const totalEstimado = itens?.reduce((sum, item) => {
        const precoOferta = item.preco_oferta || item.preco_estimado || 0;
        return sum + precoOferta;
      }, 0) || 0;

      const totalEconomia = totalGasto - totalEstimado;

      const result = await supabase
        .from('listas_compras')
        .update({
          concluida: true,
          data_compra: new Date().toISOString(),
          total_gasto: totalGasto,
          total_estimado: totalEstimado,
          total_economia: totalEconomia
        })
        .eq('id', listaId)
        .select()
        .single();

      // Salvar no histórico (sem aguardar para não bloquear o retorno)
      this.salvarHistorico(listaId, totalGasto, totalEconomia);
      
      return result;
    }, 'finalizarCompras');
  }

  async salvarHistorico(listaId: string, totalGasto: number, totalEconomia: number): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      logger.database.query('Salvando histórico de compras', { listaId, totalGasto, totalEconomia });

      const { error } = await supabase
        .from('historico_compras')
        .insert({
          user_id: user.id,
          lista_id: listaId,
          total_gasto: totalGasto,
          total_economia: totalEconomia
        });

      if (error) logger.database.error('Erro ao salvar histórico', error);
    } catch (error) {
      logger.database.error('Erro inesperado ao salvar histórico', error);
    }
  }

  async deletarLista(id: string): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      logger.database.query('Deletando lista de compras', { id });

      // Primeiro, deletar todos os itens da lista
      const itemsResult = await supabase
        .from('itens_lista')
        .delete()
        .eq('lista_id', id);

      if (itemsResult.error) {
        throw itemsResult.error;
      }

      // Depois, deletar a lista
      const listaResult = await supabase
        .from('listas_compras')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      // Se deletou com sucesso, decrementar uso de trial
      if (!listaResult.error) {
        await trialService.incrementResourceUsage(user.id, TrialResourceType.LISTS, -1);
      }

      return { data: null, error: listaResult.error };
    }, 'deletarLista');
  }
}

export const listaService = new ListaService();
