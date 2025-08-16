-- FASE 1: Otimização de Database - View Materializada para Similaridades
-- Esta view vai acelerar drasticamente as consultas de grupos de similaridade

-- Criar view materializada que une todos os grupos de similaridade
CREATE MATERIALIZED VIEW IF NOT EXISTS public.grupos_similaridade AS
WITH grupos_recursivos AS (
  -- Produtos que têm similaridades diretas
  SELECT DISTINCT
    ps1.produto_principal_id as produto_id,
    array_agg(DISTINCT ps2.produto_similar_id) OVER (PARTITION BY ps1.produto_principal_id) as grupo_produtos
  FROM produtos_similares ps1
  JOIN produtos_similares ps2 ON ps1.produto_principal_id = ps2.produto_principal_id
  
  UNION
  
  -- Produtos que são similares a outros (relação inversa)
  SELECT DISTINCT
    ps1.produto_similar_id as produto_id,
    array_agg(DISTINCT ps2.produto_principal_id) OVER (PARTITION BY ps1.produto_similar_id) as grupo_produtos
  FROM produtos_similares ps1
  JOIN produtos_similares ps2 ON ps1.produto_similar_id = ps2.produto_similar_id
),
grupos_expandidos AS (
  -- Expandir grupos para incluir conexões transitivas
  SELECT 
    produto_id,
    array_agg(DISTINCT unnested_produto) as grupo_completo
  FROM (
    SELECT 
      produto_id,
      unnest(grupo_produtos || ARRAY[produto_id]) as unnested_produto
    FROM grupos_recursivos
  ) expanded
  GROUP BY produto_id
)
SELECT 
  produto_id,
  grupo_completo,
  array_to_string(array(SELECT unnest(grupo_completo) ORDER BY 1), ',') as chave_grupo,
  array_length(grupo_completo, 1) as tamanho_grupo
FROM grupos_expandidos;

-- Criar índices para performance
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
  -- Usar NOTIFY para atualizar em background
  PERFORM pg_notify('refresh_grupos_similaridade', '');
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Criar triggers para atualização automática
DROP TRIGGER IF EXISTS refresh_grupos_similaridade_insert ON public.produtos_similares;
CREATE TRIGGER refresh_grupos_similaridade_insert
  AFTER INSERT ON public.produtos_similares
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_refresh_grupos_similaridade();

DROP TRIGGER IF EXISTS refresh_grupos_similaridade_update ON public.produtos_similares;
CREATE TRIGGER refresh_grupos_similaridade_update
  AFTER UPDATE ON public.produtos_similares
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_refresh_grupos_similaridade();

DROP TRIGGER IF EXISTS refresh_grupos_similaridade_delete ON public.produtos_similares;
CREATE TRIGGER refresh_grupos_similaridade_delete
  AFTER DELETE ON public.produtos_similares
  FOR EACH ROW
  EXECUTE FUNCTION public.trigger_refresh_grupos_similaridade();

-- Popular a view materializada inicial
REFRESH MATERIALIZED VIEW public.grupos_similaridade;