
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Oferta } from '@/services/produtoService';
import { produtoSimilaridadeService } from '@/services/produtoSimilaridadeService';
import { supabase } from '@/integrations/supabase/client';

interface GrupoSimilaridade {
  chaveGrupo: string;
  ofertas: Oferta[];
  produtoIds: string[];
}

export function useOfertasSimilares(ofertas: Oferta[], termoBusca?: string) {
  const [gruposSimilaridade, setGruposSimilaridade] = useState<Map<string, string[]>>(new Map());
  const [loading, setLoading] = useState(false);
  const [ofertasAdicionais, setOfertasAdicionais] = useState<Oferta[]>([]);

  // Cache para evitar consultas repetidas
  const [cacheGrupos, setCacheGrupos] = useState<Map<string, string[]>>(new Map());

  const buscarGruposSimilaridade = useCallback(async () => {
    if (ofertas.length === 0) return;

    // Só mostrar loading na primeira busca
    if (gruposSimilaridade.size === 0) {
      setLoading(true);
    }
    try {
      const produtoIds = [...new Set(ofertas.map(oferta => oferta.produto_id))];
      const novosGrupos = new Map<string, string[]>();

      // Buscar em lote usando a view materializada otimizada
      // Reduz de N consultas para 1 única consulta
      const { data: gruposSimilares, error } = await supabase
        .from('grupos_similaridade')
        .select('produto_id, grupo_completo')
        .in('produto_id', produtoIds);

      if (error) {
        console.error('Erro ao buscar grupos de similaridade:', error);
        // Fallback: cada produto é seu próprio grupo
        produtoIds.forEach(produtoId => {
          novosGrupos.set(produtoId, [produtoId]);
        });
      } else if (gruposSimilares) {
        // Processar resultados da view materializada
        gruposSimilares.forEach(grupo => {
          if (grupo && typeof grupo === 'object' && 'produto_id' in grupo) {
            novosGrupos.set(grupo.produto_id, grupo.grupo_completo || [grupo.produto_id]);
            // Atualizar cache
            setCacheGrupos(prev => new Map(prev).set(grupo.produto_id, grupo.grupo_completo || [grupo.produto_id]));
          }
        });

        // Para produtos não encontrados, usar fallback
        produtoIds.forEach(produtoId => {
          if (!novosGrupos.has(produtoId)) {
            novosGrupos.set(produtoId, [produtoId]);
          }
        });
      }

      setGruposSimilaridade(novosGrupos);
    } catch (error) {
      console.error('Erro ao buscar grupos de similaridade:', error);
      // Fallback em caso de erro
      const produtoIds = [...new Set(ofertas.map(oferta => oferta.produto_id))];
      const fallbackGrupos = new Map<string, string[]>();
      produtoIds.forEach(produtoId => {
        fallbackGrupos.set(produtoId, [produtoId]);
      });
      setGruposSimilaridade(fallbackGrupos);
    } finally {
      setLoading(false);
    }
  }, [ofertas, setCacheGrupos]);

  // Buscar ofertas adicionais do grupo de similaridade sempre
  const buscarOfertasAdicionais = useCallback(async () => {
    if (gruposSimilaridade.size === 0) {
      setOfertasAdicionais([]);
      return;
    }

    try {
      // Encontrar todos os grupos de similaridade dos produtos atuais
      const gruposEncontrados = new Set<string>();
      ofertas.forEach(oferta => {
        const grupo = gruposSimilaridade.get(oferta.produto_id);
        if (grupo && grupo.length > 1) {
          grupo.forEach(produtoId => gruposEncontrados.add(produtoId));
        }
      });

      if (gruposEncontrados.size === 0) {
        setOfertasAdicionais([]);
        return;
      }

      // Buscar ofertas de todos os produtos do grupo que não estão nas ofertas atuais
      const produtosJaPresentes = new Set(ofertas.map(o => o.produto_id));
      const produtosParaBuscar = Array.from(gruposEncontrados).filter(id => !produtosJaPresentes.has(id));

      if (produtosParaBuscar.length === 0) {
        setOfertasAdicionais([]);
        return;
      }

      const { data: novasOfertas, error } = await supabase
        .from('ofertas')
        .select(`
          *,
          produtos!inner(
            id,
            nome,
            marca,
            categoria,
            unidade,
            permite_comparacao
          ),
          supermercados!inner(
            id,
            nome,
            logo_url
          )
        `)
        .in('produto_id', produtosParaBuscar)
        .eq('ativo', true)
        .or('data_fim.is.null,data_fim.gt.now()');

      if (error) {
        console.error('Erro ao buscar ofertas adicionais:', error);
        setOfertasAdicionais([]);
        return;
      }

      if (novasOfertas && Array.isArray(novasOfertas)) {
        setOfertasAdicionais(novasOfertas);
      } else {
        setOfertasAdicionais([]);
      }
    } catch (error) {
      console.error('Erro ao buscar ofertas adicionais:', error);
      setOfertasAdicionais([]);
    }
  }, [gruposSimilaridade, ofertas]);

  useEffect(() => {
    buscarGruposSimilaridade();
  }, [buscarGruposSimilaridade]);

  useEffect(() => {
    buscarOfertasAdicionais();
  }, [buscarOfertasAdicionais]);

  const ofertasAgrupadasPorSimilaridade = useMemo(() => {
    // Combinar ofertas originais com ofertas adicionais
    const todasOfertas = [...ofertas, ...ofertasAdicionais];
    
    if (todasOfertas.length === 0 || gruposSimilaridade.size === 0) {
      // Fallback: agrupar apenas por produto_id
      const grupos = new Map<string, Oferta[]>();
      todasOfertas.forEach(oferta => {
        const chave = oferta.produto_id;
        if (!grupos.has(chave)) {
          grupos.set(chave, []);
        }
        grupos.get(chave)!.push(oferta);
      });
      
      return Array.from(grupos.values()).map(grupo => ({
        ofertaPrincipal: grupo[0],
        todasOfertas: grupo,
        quantidadeSupermercados: grupo.length,
        tipoGrupo: 'produto' as const
      }));
    }

    // Criar grupos baseados em similaridade
    const gruposProcessados = new Set<string>();
    const gruposFinais = new Map<string, GrupoSimilaridade>();

    todasOfertas.forEach(oferta => {
      const grupoSimilaridade = gruposSimilaridade.get(oferta.produto_id) || [oferta.produto_id];
      const chaveGrupo = grupoSimilaridade.sort().join(',');

      if (!gruposProcessados.has(chaveGrupo)) {
        gruposProcessados.add(chaveGrupo);
        gruposFinais.set(chaveGrupo, {
          chaveGrupo,
          ofertas: [],
          produtoIds: grupoSimilaridade
        });
      }

      gruposFinais.get(chaveGrupo)!.ofertas.push(oferta);
    });

    return Array.from(gruposFinais.values()).map(grupo => {
      // Ordenar ofertas dentro do grupo por preço
      const ofertasOrdenadas = grupo.ofertas.sort((a, b) => a.preco_oferta - b.preco_oferta);
      
      // Se há um termo de busca, priorizar produtos que contenham o termo
      let ofertaPrincipal = ofertasOrdenadas[0];
      if (termoBusca && termoBusca.trim()) {
        const ofertaBuscada = ofertasOrdenadas.find(oferta => 
          oferta.produtos.nome.toLowerCase().includes(termoBusca.toLowerCase())
        );
        if (ofertaBuscada) {
          ofertaPrincipal = ofertaBuscada;
        }
      }
      
      return {
        ofertaPrincipal,
        todasOfertas: ofertasOrdenadas,
        quantidadeSupermercados: ofertasOrdenadas.length,
        tipoGrupo: grupo.produtoIds.length > 1 ? 'similar' as const : 'produto' as const,
        produtosSimilares: grupo.produtoIds.length
      };
    });
  }, [ofertas, ofertasAdicionais, gruposSimilaridade, termoBusca]);

  return {
    ofertasAgrupadasPorSimilaridade,
    gruposSimilaridade, // Expor grupos para busca inteligente
    loading,
    recarregarGrupos: buscarGruposSimilaridade
  };
}
