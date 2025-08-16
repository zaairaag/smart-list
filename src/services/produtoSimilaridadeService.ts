import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { logger } from '@/utils/logger';

export interface ProdutoSimilaridade {
  id: string;
  produto_principal_id: string;
  produto_similar_id: string;
  created_at: string;
  created_by?: string;
}

export interface ProdutoComSimilares {
  id: string;
  nome: string;
  categoria: string;
  marca?: string;
  unidade: string;
  supermercado_nome?: string;
  preco_oferta?: number;
  preco_original?: number;
  similares?: ProdutoComSimilares[];
}

class ProdutoSimilaridadeService extends ServiceBase {
  /**
   * Busca todos os produtos similares a um produto específico
   */
  async buscarSimilares(produtoId: string): Promise<ServiceResult<string[]>> {
    return this.executeQuery(async () => {
      const result = await supabase
        .from('produtos_similares')
        .select('produto_similar_id')
        .eq('produto_principal_id', produtoId);

      const similares = result.data?.map(item => item.produto_similar_id) || [];
      return { data: similares };
    }, 'buscarSimilares');
  }

  /**
   * Busca todos os produtos que consideram este produto como similar (relação inversa)
   */
  async buscarQuemConsideraSimilar(produtoId: string): Promise<ServiceResult<string[]>> {
    return this.executeQuery(async () => {
      const result = await supabase
        .from('produtos_similares')
        .select('produto_principal_id')
        .eq('produto_similar_id', produtoId);

      const similares = result.data?.map(item => item.produto_principal_id) || [];
      return { data: similares };
    }, 'buscarQuemConsideraSimilar');
  }

  /**
   * Busca todos os produtos do grupo de similaridade (transitivo)
   */
  async buscarGrupoCompleto(produtoId: string): Promise<ServiceResult<string[]>> {
    return this.executeQuery(async () => {
      // Usar a view materializada otimizada para busca ultra-rápida
      const result = await supabase
        .from('grupos_similaridade')
        .select('grupo_completo')
        .eq('produto_id', produtoId)
        .single();

      if (result.error || !result.data?.grupo_completo) {
        return { data: [produtoId] };
      }

      return { data: result.data.grupo_completo };
    }, 'buscarGrupoCompleto');
  }

  /**
   * Adiciona uma relação de similaridade bidirecional
   */
  async adicionarSimilaridade(produtoPrincipalId: string, produtoSimilarId: string): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      // Adiciona ambas as direções da relação
      const relacoes = [
        {
          produto_principal_id: produtoPrincipalId,
          produto_similar_id: produtoSimilarId
        },
        {
          produto_principal_id: produtoSimilarId,
          produto_similar_id: produtoPrincipalId
        }
      ];

      await supabase
        .from('produtos_similares')
        .upsert(relacoes, { 
          onConflict: 'produto_principal_id,produto_similar_id',
          ignoreDuplicates: true 
        });

      return { data: undefined };
    }, 'adicionarSimilaridade');
  }

  /**
   * Remove uma relação de similaridade bidirecional
   */
  async removerSimilaridade(produtoPrincipalId: string, produtoSimilarId: string): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      // Remove ambas as direções da relação
      await supabase
        .from('produtos_similares')
        .delete()
        .or(`and(produto_principal_id.eq.${produtoPrincipalId},produto_similar_id.eq.${produtoSimilarId}),and(produto_principal_id.eq.${produtoSimilarId},produto_similar_id.eq.${produtoPrincipalId})`);

      return { data: undefined };
    }, 'removerSimilaridade');
  }

  /**
   * Define todos os produtos similares a um produto específico
   */
  async definirSimilaridades(produtoPrincipalId: string, produtosSimilaresIds: string[]): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      // Remove todas as relações existentes primeiro
      await supabase
        .from('produtos_similares')
        .delete()
        .or(`produto_principal_id.eq.${produtoPrincipalId},produto_similar_id.eq.${produtoPrincipalId}`);

      // Adiciona as novas relações
      if (produtosSimilaresIds.length > 0) {
        const relacoes: any[] = [];
        
        produtosSimilaresIds.forEach(similarId => {
          // Adiciona relação principal -> similar
          relacoes.push({
            produto_principal_id: produtoPrincipalId,
            produto_similar_id: similarId
          });
          
          // Adiciona relação similar -> principal
          relacoes.push({
            produto_principal_id: similarId,
            produto_similar_id: produtoPrincipalId
          });
        });

        await supabase
          .from('produtos_similares')
          .upsert(relacoes, { 
            onConflict: 'produto_principal_id,produto_similar_id',
            ignoreDuplicates: true 
          });
      }

      return { data: undefined };
    }, 'definirSimilaridades');
  }

  /**
   * Busca produtos para seleção com filtros
   */
  async buscarProdutosParaSelecao(busca?: string, categoria?: string, excluirId?: string): Promise<ServiceResult<ProdutoComSimilares[]>> {
    return this.executeQuery(async () => {
      let query = supabase
        .from('produtos')
        .select(`
          id, 
          nome, 
          categoria, 
          marca, 
          unidade,
          ofertas!inner(
            preco_oferta,
            preco_original,
            supermercados!inner(
              nome
            )
          )
        `)
        .eq('ativo', true)
        .eq('ofertas.ativo', true)
        .order('nome');

      if (excluirId) {
        query = query.neq('id', excluirId);
      }

      if (categoria) {
        query = query.eq('categoria', categoria);
      }

      if (busca) {
        query = query.or(`nome.ilike.%${busca}%,marca.ilike.%${busca}%`);
      }

      const result = await query.limit(50);

      // Transformar os dados para incluir informações do supermercado
      const produtosFormatados = result.data?.map(produto => ({
        id: produto.id,
        nome: produto.nome,
        categoria: produto.categoria,
        marca: produto.marca,
        unidade: produto.unidade,
        supermercado_nome: produto.ofertas[0]?.supermercados?.nome,
        preco_oferta: produto.ofertas[0]?.preco_oferta,
        preco_original: produto.ofertas[0]?.preco_original
      })) || [];

      return { data: produtosFormatados };
    }, 'buscarProdutosParaSelecao');
  }
}

export const produtoSimilaridadeService = new ProdutoSimilaridadeService();