import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { logger } from '@/utils/logger';

export interface OfertaAdmin {
  id?: string;
  produto_id: string;
  supermercado_id: string;
  preco_original: number;
  preco_oferta: number;
  data_inicio: string;
  data_fim?: string;
  destaque?: boolean;
  ativo?: boolean;
  quantidade_disponivel?: number;
  imagem_url?: string;
}

export interface OfertaCompleta extends OfertaAdmin {
  produtos: {
    id: string;
    nome: string;
    categoria: string;
    unidade: string;
    marca?: string;
    codigo_barras?: string;
  };
  supermercados: {
    id: string;
    nome: string;
    logo_url?: string;
  };
  desconto_percentual: number; // Mantido para exibição, calculado pelo banco
  created_at: string;
  updated_at: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

class OfertaService extends ServiceBase {
  // Listar todas as ofertas (admin) com paginação
  async listarOfertas(filtros?: {
    busca?: string;
    supermercado_id?: string;
    categoria?: string;
    ativo?: boolean;
    destaque?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<ServiceResult<PaginatedResult<OfertaCompleta>>> {
    return this.executeQuery(async () => {

      
      const page = filtros?.page || 1;
      const pageSize = filtros?.pageSize || 20;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      
      // Query para contar total de registros (simples, sem joins)
      let countQuery = supabase
        .from('ofertas')
        .select('*', { count: 'exact', head: true });

      // Query principal para os dados com join otimizado
      let dataQuery = supabase
        .from('ofertas')
        .select(`
          id,
          produto_id,
          supermercado_id,
          preco_original,
          preco_oferta,
          data_inicio,
          data_fim,
          ativo,
          destaque,
          desconto_percentual,
          created_at,
          updated_at,
          quantidade_disponivel,
          imagem_url,
          produtos!inner(id, nome, categoria, unidade, marca, codigo_barras),
          supermercados!inner(id, nome, logo_url)
        `);

      // Aplicar filtros simples (sem busca por texto para evitar erros de sintaxe)
      if (filtros?.busca) {
        // Para busca por texto, aplicar apenas na data query
        dataQuery = dataQuery.or(`produtos.nome.ilike.%${filtros.busca}%,produtos.marca.ilike.%${filtros.busca}%,supermercados.nome.ilike.%${filtros.busca}%`);
        // Para count query com busca, usar contagem aproximada
        countQuery = null; // Será tratado abaixo
      }

      if (filtros?.supermercado_id) {
        if (countQuery) countQuery = countQuery.eq('supermercado_id', filtros.supermercado_id);
        dataQuery = dataQuery.eq('supermercado_id', filtros.supermercado_id);
      }

      if (filtros?.categoria) {
        // Para categoria, só aplicar na data query pois precisa de JOIN
        dataQuery = dataQuery.eq('produtos.categoria', filtros.categoria);
      }

      if (filtros?.ativo !== undefined) {
        if (countQuery) countQuery = countQuery.eq('ativo', filtros.ativo);
        dataQuery = dataQuery.eq('ativo', filtros.ativo);
      }

      if (filtros?.destaque !== undefined) {
        if (countQuery) countQuery = countQuery.eq('destaque', filtros.destaque);
        dataQuery = dataQuery.eq('destaque', filtros.destaque);
      }

      // Executar queries - com tratamento especial para busca
      let total = 0;
      let dataResult;

      if (countQuery) {
        // Query normal - executar em paralelo
        const [countResult, dataRes] = await Promise.all([
          countQuery,
          dataQuery
            .order('created_at', { ascending: false })
            .range(from, to)
        ]);
        
        if (countResult.error) {
          throw new Error(`Erro ao contar ofertas: ${countResult.error.message}`);
        }

        if (dataRes.error) {
          throw new Error(`Erro ao carregar ofertas: ${dataRes.error.message}`);
        }
        
        total = countResult.count || 0;
        dataResult = dataRes;
      } else {
        // Para busca - apenas executar data query e usar estimativa
        dataResult = await dataQuery
          .order('created_at', { ascending: false })
          .range(from, to);

        if (dataResult.error) {
          throw new Error(`Erro ao carregar ofertas: ${dataResult.error.message}`);
        }

        // Para busca, usar estimativa baseada nos resultados
        total = dataResult.data.length === pageSize ? (page * pageSize) + 1 : (page - 1) * pageSize + dataResult.data.length;
      }
      const totalPages = Math.ceil(total / pageSize);
      
      const result: PaginatedResult<OfertaCompleta> = {
        data: dataResult.data as OfertaCompleta[] || [],
        total,
        page,
        pageSize,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      };
      
      logger.debug('Ofertas carregadas', {
        total,
        currentPage: page,
        totalPages,
        itemsLoaded: result.data.length
      });
      
      return { data: result };
    }, 'listarOfertas');
  }

  // Buscar oferta por ID
  async buscarOferta(id: string): Promise<ServiceResult<OfertaCompleta>> {
    return this.executeQuery(async () => {
      const result = await supabase
        .from('ofertas')
        .select(`
          *,
          produtos(id, nome, categoria, unidade, marca, codigo_barras),
          supermercados(id, nome, logo_url)
        `)
        .eq('id', id)
        .single();

      return { data: result.data as OfertaCompleta };
    }, 'buscarOferta');
  }

  // Criar nova oferta
  async criarOferta(oferta: OfertaAdmin): Promise<ServiceResult<any>> {
    return this.executeQuery(async () => {
      const result = await supabase
        .from('ofertas')
        .insert({
          ...oferta,
          ativo: true
        })
        .select()
        .single();

      return { data: result.data };
    }, 'criarOferta');
  }

  // Atualizar oferta
  async atualizarOferta(id: string, oferta: Partial<OfertaAdmin> & { desconto_percentual?: number }): Promise<ServiceResult<any>> {
    return this.executeQuery(async () => {
      // Remover desconto_percentual para que seja calculado pelo trigger
      const { desconto_percentual, ...dadosOferta } = oferta;
      
      const result = await supabase
        .from('ofertas')
        .update(dadosOferta)
        .eq('id', id)
        .select()
        .single();

      return { data: result.data };
    }, 'atualizarOferta');
  }

  // Deletar oferta
  async deletarOferta(id: string): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      await supabase
        .from('ofertas')
        .delete()
        .eq('id', id);

      return { data: undefined };
    }, 'deletarOferta');
  }

  // Alternar status da oferta
  async alternarStatus(id: string, ativo: boolean): Promise<ServiceResult<any>> {
    return this.executeQuery(async () => {
      const result = await supabase
        .from('ofertas')
        .update({ ativo })
        .eq('id', id)
        .select()
        .single();

      return { data: result.data };
    }, 'alternarStatus');
  }

  // Alternar destaque da oferta
  async alternarDestaque(id: string, destaque: boolean): Promise<ServiceResult<any>> {
    return this.executeQuery(async () => {
      const result = await supabase
        .from('ofertas')
        .update({ destaque })
        .eq('id', id)
        .select()
        .single();

      return { data: result.data };
    }, 'alternarDestaque');
  }

  // Estatísticas das ofertas
  async obterEstatisticas(): Promise<ServiceResult<{ total: number, ativas: number, destaque: number, inativas: number }>> {
    return this.executeQuery(async () => {
      const [ativasResult, destaqueResult, totalResult] = await Promise.all([
        supabase.from('ofertas').select('id').eq('ativo', true),
        supabase.from('ofertas').select('id').eq('destaque', true).eq('ativo', true),
        supabase.from('ofertas').select('id')
      ]);

      const stats = {
        total: totalResult.data?.length || 0,
        ativas: ativasResult.data?.length || 0,
        destaque: destaqueResult.data?.length || 0,
        inativas: (totalResult.data?.length || 0) - (ativasResult.data?.length || 0)
      };

      return { data: stats };
    }, 'obterEstatisticas');
  }
}

export const ofertaService = new OfertaService();