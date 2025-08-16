-- FASE 1: Recriar view materializada para grupos de similaridade otimizada
-- Esta view vai acelerar drasticamente as consultas de grupos de similaridade

-- Criar view materializada simplificada que une todos os grupos de similaridade
CREATE MATERIALIZED VIEW IF NOT EXISTS public.grupos_similaridade AS
WITH grupos_bidirecionais AS (
  -- União de todas as relações de similaridade (bidirecionais)
  SELECT produto_principal_id as produto_id, produto_similar_id as similar_id
  FROM produtos_similares
  UNION
  SELECT produto_similar_id as produto_id, produto_principal_id as similar_id
  FROM produtos_similares
),
grupos_agrupados AS (
  -- Agrupar produtos similares por produto
  SELECT 
    produto_id,
    array_agg(DISTINCT similar_id ORDER BY similar_id) as similares_ids
  FROM grupos_bidirecionais
  GROUP BY produto_id
),
grupos_completos AS (
  -- Incluir o próprio produto no grupo e criar chave única
  SELECT 
    produto_id,
    similares_ids || ARRAY[produto_id] as grupo_completo
  FROM grupos_agrupados
  
  UNION ALL
  
  -- Incluir produtos que não têm similaridades
  SELECT 
    p.id as produto_id,
    ARRAY[p.id] as grupo_completo
  FROM produtos p
  WHERE p.id NOT IN (
    SELECT DISTINCT produto_principal_id FROM produtos_similares
    UNION
    SELECT DISTINCT produto_similar_id FROM produtos_similares
  )
)
SELECT 
  produto_id,
  array(SELECT unnest(grupo_completo) ORDER BY 1) as grupo_completo,
  array_to_string(array(SELECT unnest(grupo_completo) ORDER BY 1), ',') as chave_grupo,
  array_length(grupo_completo, 1) as tamanho_grupo
FROM grupos_completos;

-- Criar índices para performance máxima
CREATE UNIQUE INDEX IF NOT EXISTS idx_grupos_similaridade_produto_id 
ON public.grupos_similaridade(produto_id);

CREATE INDEX IF NOT EXISTS idx_grupos_similaridade_chave_grupo 
ON public.grupos_similaridade(chave_grupo);

CREATE INDEX IF NOT EXISTS idx_grupos_similaridade_tamanho 
ON public.grupos_similaridade(tamanho_grupo);

-- Função para atualizar a view materializada
CREATE OR REPLACE FUNCTION public.refresh_grupos_similaridade()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY public.grupos_similaridade;
END;
$$ LANGUAGE plpgsql;

-- Trigger para atualizar automaticamente quando produtos_similares mudar
CREATE OR REPLACE FUNCTION public.trigger_refresh_grupos_similaridade()
RETURNS trigger AS $$
BEGIN
  -- Refresh imediato para consistência
  REFRESH MATERIALIZED VIEW public.grupos_similaridade;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Remover triggers antigos se existirem
DROP TRIGGER IF EXISTS refresh_grupos_similaridade_insert ON public.produtos_similares;
DROP TRIGGER IF EXISTS refresh_grupos_similaridade_update ON public.produtos_similares;
DROP TRIGGER IF EXISTS refresh_grupos_similaridade_delete ON public.produtos_similares;

-- Criar triggers para atualização automática
CREATE TRIGGER refresh_grupos_similaridade_insert
  AFTER INSERT ON public.produtos_similares
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_grupos_similaridade();

CREATE TRIGGER refresh_grupos_similaridade_update
  AFTER UPDATE ON public.produtos_similares
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_grupos_similaridade();

CREATE TRIGGER refresh_grupos_similaridade_delete
  AFTER DELETE ON public.produtos_similares
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.trigger_refresh_grupos_similaridade();

-- Popular a view materializada inicial
REFRESH MATERIALIZED VIEW public.grupos_similaridade;