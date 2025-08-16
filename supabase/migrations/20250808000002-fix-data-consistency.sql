-- ========================================
-- CORREÇÃO DE CONSISTÊNCIA DE DADOS
-- Data: 2025-08-08
-- Descrição: Corrige inconsistências de dados e estrutura
-- ========================================

-- PROBLEMA 1: Dados inconsistentes em ofertas (preço_oferta > preço_original)
-- Solução: Corrigir dados onde o preço da oferta é maior que o original

UPDATE public.ofertas 
SET 
  preco_original = GREATEST(preco_original, preco_oferta),
  preco_oferta = LEAST(preco_original, preco_oferta)
WHERE preco_oferta > preco_original AND ativo = true;

-- PROBLEMA 2: Ofertas sem data_fim válida
-- Solução: Definir data_fim padrão para ofertas sem data de expiração

UPDATE public.ofertas 
SET data_fim = data_inicio + INTERVAL '30 days'
WHERE data_fim IS NULL OR data_fim <= data_inicio;

-- PROBLEMA 3: Produtos sem categoria válida
-- Solução: Definir categoria padrão para produtos sem categoria

UPDATE public.produtos 
SET categoria = 'Geral'
WHERE categoria IS NULL OR categoria = '';

-- PROBLEMA 4: Supermercados sem informações básicas
-- Solução: Garantir que supermercados tenham pelo menos nome e cidade

UPDATE public.supermercados 
SET cidade = 'Não informado'
WHERE cidade IS NULL OR cidade = '';

-- PROBLEMA 5: Perfis de usuário sem display_name
-- Solução: Gerar display_name baseado no email para perfis sem nome

UPDATE public.profiles 
SET display_name = COALESCE(
  display_name,
  split_part((SELECT email FROM auth.users WHERE id = profiles.user_id), '@', 1),
  'Usuário'
)
WHERE display_name IS NULL OR display_name = '';

-- PROBLEMA 6: Listas de compras sem nome
-- Solução: Definir nome padrão para listas sem nome

UPDATE public.listas_compras 
SET nome = 'Lista de ' || TO_CHAR(data_criacao, 'DD/MM/YYYY')
WHERE nome IS NULL OR nome = '';

-- PROBLEMA 7: Itens de lista com quantidade zero ou negativa
-- Solução: Corrigir quantidades inválidas

UPDATE public.itens_lista 
SET quantidade = 1
WHERE quantidade IS NULL OR quantidade <= 0;

-- PROBLEMA 8: Preços negativos ou zero em itens de lista
-- Solução: Corrigir preços inválidos

UPDATE public.itens_lista 
SET preco_estimado = 0.01
WHERE preco_estimado IS NOT NULL AND preco_estimado <= 0;

UPDATE public.itens_lista 
SET preco_pago = 0.01
WHERE preco_pago IS NOT NULL AND preco_pago <= 0;

UPDATE public.itens_lista 
SET preco_oferta = 0.01
WHERE preco_oferta IS NOT NULL AND preco_oferta <= 0;

UPDATE public.itens_lista 
SET preco_original = GREATEST(preco_original, preco_oferta, 0.01)
WHERE preco_original IS NOT NULL AND preco_original <= 0;

-- PROBLEMA 9: Histórico de compras com valores inconsistentes
-- Solução: Recalcular totais baseados nos itens das listas

UPDATE public.historico_compras 
SET 
  total_gasto = COALESCE((
    SELECT SUM(COALESCE(preco_pago, preco_oferta, preco_estimado, 0) * quantidade)
    FROM public.itens_lista 
    WHERE lista_id = historico_compras.lista_id
  ), 0),
  total_economia = COALESCE((
    SELECT SUM(
      CASE 
        WHEN preco_original > COALESCE(preco_pago, preco_oferta, preco_estimado, 0) 
        THEN (preco_original - COALESCE(preco_pago, preco_oferta, preco_estimado, 0)) * quantidade
        ELSE 0 
      END
    )
    FROM public.itens_lista 
    WHERE lista_id = historico_compras.lista_id
  ), 0)
WHERE lista_id IS NOT NULL;

-- PROBLEMA 10: Assinaturas com status inconsistente
-- Solução: Atualizar status de assinaturas baseado nas datas

UPDATE public.subscriptions 
SET status = 'expired'
WHERE status = 'trial' 
  AND trial_end_date IS NOT NULL 
  AND trial_end_date < NOW();

UPDATE public.subscriptions 
SET status = 'expired'
WHERE status = 'active' 
  AND current_period_end IS NOT NULL 
  AND current_period_end < NOW();

-- PROBLEMA 11: Perfis com subscription_status inconsistente
-- Solução: Sincronizar status do perfil com status da assinatura

UPDATE public.profiles 
SET subscription_status = (
  CASE 
    WHEN trial_end_date IS NOT NULL AND trial_end_date > NOW() THEN 'trial'
    WHEN EXISTS (
      SELECT 1 FROM public.subscriptions 
      WHERE user_id = profiles.user_id 
        AND status = 'active' 
        AND (current_period_end IS NULL OR current_period_end > NOW())
    ) THEN 'active'
    WHEN trial_used = true THEN 'expired'
    ELSE 'free'
  END
);

-- PROBLEMA 12: Produtos favoritos duplicados
-- Solução: Remover duplicatas mantendo o mais recente

DELETE FROM public.produtos_favoritos 
WHERE id NOT IN (
  SELECT DISTINCT ON (user_id, nome_produto) id
  FROM public.produtos_favoritos 
  ORDER BY user_id, nome_produto, created_at DESC
);

-- PROBLEMA 13: Notificações muito antigas
-- Solução: Remover notificações com mais de 90 dias

DELETE FROM public.notificacoes 
WHERE created_at < NOW() - INTERVAL '90 days';

-- PROBLEMA 14: Avaliações com notas inválidas
-- Solução: Corrigir avaliações fora do range 1-5

UPDATE public.avaliacoes_produtos 
SET avaliacao = GREATEST(1, LEAST(5, COALESCE(avaliacao, 3)))
WHERE avaliacao IS NULL OR avaliacao < 1 OR avaliacao > 5;

-- PROBLEMA 15: Ofertas expiradas ainda marcadas como ativas
-- Solução: Desativar ofertas expiradas

UPDATE public.ofertas 
SET ativo = false
WHERE ativo = true 
  AND data_fim IS NOT NULL 
  AND data_fim < NOW();

-- PROBLEMA 16: Produtos inativos com ofertas ativas
-- Solução: Desativar ofertas de produtos inativos

UPDATE public.ofertas 
SET ativo = false
WHERE ativo = true 
  AND produto_id IN (
    SELECT id FROM public.produtos WHERE ativo = false
  );

-- PROBLEMA 17: Supermercados inativos com ofertas ativas
-- Solução: Desativar ofertas de supermercados inativos

UPDATE public.ofertas 
SET ativo = false
WHERE ativo = true 
  AND supermercado_id IN (
    SELECT id FROM public.supermercados WHERE ativo = false
  );

-- PROBLEMA 18: Listas compartilhadas sem código
-- Solução: Gerar código de compartilhamento para listas marcadas como compartilhadas

UPDATE public.listas_compras 
SET codigo_compartilhamento = 'LISTA-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8))
WHERE compartilhada = true 
  AND (codigo_compartilhamento IS NULL OR codigo_compartilhamento = '');

-- PROBLEMA 19: Campos de timestamp inconsistentes
-- Solução: Garantir que updated_at seja sempre >= created_at

UPDATE public.profiles 
SET updated_at = GREATEST(updated_at, created_at);

UPDATE public.listas_compras 
SET updated_at = GREATEST(updated_at, data_criacao);

UPDATE public.itens_lista 
SET updated_at = GREATEST(updated_at, created_at);

UPDATE public.produtos 
SET updated_at = GREATEST(updated_at, created_at);

UPDATE public.supermercados 
SET updated_at = GREATEST(updated_at, created_at);

UPDATE public.ofertas 
SET updated_at = GREATEST(updated_at, created_at);

-- PROBLEMA 20: Estatísticas de uso desatualizadas
-- Solução: Criar função para recalcular estatísticas

CREATE OR REPLACE FUNCTION public.recalculate_user_stats(user_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Atualizar total de economia do usuário
  UPDATE public.profiles 
  SET 
    -- Adicionar campos de estatísticas se não existirem
    updated_at = NOW()
  WHERE user_id = user_uuid;
  
  -- Recalcular totais das listas
  UPDATE public.listas_compras 
  SET 
    total_estimado = (
      SELECT COALESCE(SUM(COALESCE(preco_estimado, preco_oferta, 0) * quantidade), 0)
      FROM public.itens_lista 
      WHERE lista_id = listas_compras.id
    ),
    total_economia = (
      SELECT COALESCE(SUM(
        CASE 
          WHEN preco_original > COALESCE(preco_oferta, preco_estimado, 0) 
          THEN (preco_original - COALESCE(preco_oferta, preco_estimado, 0)) * quantidade
          ELSE 0 
        END
      ), 0)
      FROM public.itens_lista 
      WHERE lista_id = listas_compras.id
    ),
    updated_at = NOW()
  WHERE user_id = user_uuid;
END;
$$;

-- Executar recálculo para todos os usuários (limitado para não sobrecarregar)
DO $$
DECLARE
  user_record RECORD;
  counter INTEGER := 0;
BEGIN
  FOR user_record IN 
    SELECT DISTINCT user_id FROM public.profiles LIMIT 100
  LOOP
    PERFORM public.recalculate_user_stats(user_record.user_id);
    counter := counter + 1;
    
    -- Fazer commit a cada 10 usuários para evitar locks longos
    IF counter % 10 = 0 THEN
      COMMIT;
    END IF;
  END LOOP;
END $$;

-- FINALIZAÇÃO: Atualizar estatísticas das tabelas
ANALYZE public.profiles;
ANALYZE public.listas_compras;
ANALYZE public.itens_lista;
ANALYZE public.ofertas;
ANALYZE public.produtos;
ANALYZE public.supermercados;
ANALYZE public.subscriptions;

-- Comentário da migração
COMMENT ON MIGRATION IS 'Correção de consistência de dados e recálculo de estatísticas - 2025-08-08';
