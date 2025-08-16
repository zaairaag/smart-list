import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { logger } from '@/utils/logger';

export interface Produto {
  id: string;
  nome: string;
  categoria: string;
  subcategoria?: string;
  unidade: string;
  marca?: string;
  imagem_url?: string;
  codigo_barras?: string;
  grupo_comparacao?: string;
  permite_comparacao?: boolean;
}

export interface Oferta {
  id: string;
  produto_id: string;
  supermercado_id: string;
  preco_original: number;
  preco_oferta: number;
  desconto_percentual: number;
  data_fim?: string;
  destaque?: boolean;
  produtos: Produto;
  supermercados: {
    id: string;
    nome: string;
    logo_url?: string;
  };
}

interface FiltrosOfertas {
  categoria?: string;
  supermercado?: string;
  ordenacao?: 'preco' | 'desconto' | 'nome' | 'relevancia';
  busca?: string;
  precoMin?: number;
  precoMax?: number;
  apenasDestaque?: boolean;
  apenasPromocoes?: boolean;
  apenasProximosVencimento?: boolean;
  supermercados?: string[];
  limite?: number;
  offset?: number;
}

class ProdutoService extends ServiceBase {
  async criarProduto(produto: Omit<Produto, 'id'>): Promise<ServiceResult<Produto>> {
    return this.executeQuery(async () => {
      logger.database.query('Criando novo produto', { nome: produto.nome, categoria: produto.categoria });

      return await supabase
        .from('produtos')
        .insert([produto])
        .select()
        .single();
    }, 'criarProduto');
  }

  async buscarOfertas(filtros?: FiltrosOfertas): Promise<ServiceResult<Oferta[]>> {
    return this.executeQuery(async () => {
      logger.database.query('Buscando ofertas com filtros', { 
        categoria: filtros?.categoria,
        ordenacao: filtros?.ordenacao,
        limite: filtros?.limite,
        offset: filtros?.offset
      });

      let query = supabase
        .from('ofertas')
        .select(`
          *,
          produtos!inner(*),
          supermercados!inner(id, nome, logo_url)
        `)
        .eq('ativo', true)
        .eq('produtos.ativo', true) // Garantir que o produto também esteja ativo
        .or('data_fim.is.null,data_fim.gt.now()'); // Apenas ofertas válidas

      // Filtros de categoria
      if (filtros?.categoria && filtros.categoria !== 'Todas') {
        query = query.eq('produtos.categoria', filtros.categoria);
      }

      // Filtros de supermercado
      if (filtros?.supermercado) {
        query = query.eq('supermercado_id', filtros.supermercado);
      }

      if (filtros?.supermercados?.length) {
        query = query.in('supermercado_id', filtros.supermercados);
      }

      // Filtro de busca melhorado - busca em nome do produto, marca e supermercado
      if (filtros?.busca) {
        const searchTerm = `%${filtros.busca}%`;
        query = query.or(`produtos.nome.ilike.${searchTerm},produtos.marca.ilike.${searchTerm},supermercados.nome.ilike.${searchTerm}`);
      }

      // Filtros de preço
      if (filtros?.precoMin !== undefined) {
        query = query.gte('preco_oferta', filtros.precoMin);
      }
      if (filtros?.precoMax !== undefined) {
        query = query.lte('preco_oferta', filtros.precoMax);
      }

      // Filtros especiais
      if (filtros?.apenasDestaque) {
        query = query.eq('destaque', true);
      }

      if (filtros?.apenasPromocoes) {
        query = query.gt('desconto_percentual', 0);
      }

      if (filtros?.apenasProximosVencimento) {
        const proximoVencimento = new Date();
        proximoVencimento.setDate(proximoVencimento.getDate() + 7); // 7 dias
        query = query.lte('data_fim', proximoVencimento.toISOString());
      }

      // Ordenação
      switch (filtros?.ordenacao) {
        case 'preco':
          query = query.order('preco_oferta', { ascending: true });
          break;
        case 'desconto':
          query = query.order('desconto_percentual', { ascending: false });
          break;
        case 'nome':
          query = query.order('produtos.nome', { ascending: true });
          break;
        case 'relevancia':
        default:
          query = query.order('destaque', { ascending: false })
                     .order('desconto_percentual', { ascending: false })
                     .order('created_at', { ascending: false });
      }

      // Paginação correta
      if (filtros?.limite) {
        query = query.limit(filtros.limite);
      }
      
      if (filtros?.offset !== undefined && filtros?.offset > 0) {
        query = query.range(filtros.offset, filtros.offset + (filtros.limite || 50) - 1);
      }

      const result = await query;
      
      logger.database.query('Ofertas encontradas', { 
        count: result.data?.length || 0,
        hasMore: (result.data?.length || 0) === (filtros?.limite || 50)
      });

      return result;
    }, 'buscarOfertas');
  }

  async buscarCategorias(): Promise<ServiceResult<string[]>> {
    return this.executeQuery(async () => {
      logger.database.query('Buscando categorias de produtos');

      const result = await supabase
        .from('produtos')
        .select('categoria')
        .eq('ativo', true);
      
      if (result.error) {
        throw new Error(`Erro ao carregar categorias: ${result.error.message}`);
      }
      
      const categorias = [...new Set(result.data?.map(p => p.categoria) || [])];
      logger.database.query('Categorias encontradas', { count: categorias.length });
      
      return { data: categorias, error: null };
    }, 'buscarCategorias');
  }

  async buscarProdutos(busca?: string, categoria?: string): Promise<ServiceResult<Produto[]>> {
    return this.executeQuery(async () => {
      logger.database.query('Buscando produtos', { busca, categoria });

      let query = supabase
        .from('produtos')
        .select('*')
        .eq('ativo', true);

      if (busca) {
        query = query.ilike('nome', `%${busca}%`);
      }

      if (categoria) {
        query = query.eq('categoria', categoria);
      }

      return await query.order('nome');
    }, 'buscarProdutos');
  }

  async atualizarProduto(id: string, produto: Partial<Produto>): Promise<ServiceResult<Produto>> {
    return this.executeQuery(async () => {
      logger.database.query('Atualizando produto', { id, updates: produto });

      return await supabase
        .from('produtos')
        .update(produto)
        .eq('id', id)
        .select()
        .single();
    }, 'atualizarProduto');
  }

  // Função para comparar mudanças no produto
  compararProduto(original: Produto, modificado: Partial<Produto>) {
    const mudancas: { campo: string; valorOriginal: any; valorNovo: any }[] = [];
    
    const campos = ['nome', 'categoria', 'unidade', 'marca', 'codigo_barras'] as const;
    
    campos.forEach(campo => {
      if (modificado[campo] !== undefined && original[campo] !== modificado[campo]) {
        mudancas.push({
          campo,
          valorOriginal: original[campo],
          valorNovo: modificado[campo]
        });
      }
    });
    
    return mudancas;
  }

  // Verificar se mudanças no produto afetam outras ofertas
  async verificarImpactoMudancas(produtoId: string): Promise<ServiceResult<any[]>> {
    return this.executeQuery(async () => {
      logger.database.query('Verificando impacto de mudanças no produto', { produtoId });

      return await supabase
        .from('ofertas')
        .select('id, supermercados(nome)')
        .eq('produto_id', produtoId)
        .eq('ativo', true);
    }, 'verificarImpactoMudancas');
  }
}

export const produtoService = new ProdutoService();
