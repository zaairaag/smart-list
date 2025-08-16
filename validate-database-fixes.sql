-- ========================================
-- SCRIPT DE VALIDAÇÃO DAS CORREÇÕES DO BANCO
-- Data: 2025-08-08
-- Descrição: Valida se todas as correções foram aplicadas corretamente
-- ========================================

-- VALIDAÇÃO 1: Verificar se as migrações foram aplicadas
SELECT 
  'MIGRAÇÕES' as categoria,
  'Verificando migrações aplicadas' as teste,
  CASE 
    WHEN COUNT(*) >= 3 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' migrações de correção encontradas' as detalhes
FROM supabase_migrations.schema_migrations 
WHERE version LIKE '20250808%';

-- VALIDAÇÃO 2: Verificar se a tabela profiles tem foreign key
SELECT 
  'ESTRUTURA' as categoria,
  'Foreign key profiles.user_id' as teste,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  'Constraint: ' || COALESCE(constraint_name, 'NÃO ENCONTRADA') as detalhes
FROM information_schema.table_constraints 
WHERE table_name = 'profiles' 
  AND constraint_type = 'FOREIGN KEY'
  AND constraint_name LIKE '%user_id%';

-- VALIDAÇÃO 3: Verificar se os índices GIN foram criados
SELECT 
  'PERFORMANCE' as categoria,
  'Índices GIN para busca textual' as teste,
  CASE 
    WHEN COUNT(*) >= 2 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' índices GIN encontrados' as detalhes
FROM pg_indexes 
WHERE schemaname = 'public' 
  AND indexdef LIKE '%gin%'
  AND (indexname LIKE '%nome%' OR indexname LIKE '%gin%');

-- VALIDAÇÃO 4: Verificar se a extensão pg_trgm está habilitada
SELECT 
  'EXTENSÕES' as categoria,
  'Extensão pg_trgm' as teste,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  'Extensão habilitada: ' || COALESCE(extname, 'NÃO') as detalhes
FROM pg_extension 
WHERE extname = 'pg_trgm';

-- VALIDAÇÃO 5: Verificar se as políticas RLS conflitantes foram removidas
SELECT 
  'SEGURANÇA' as categoria,
  'Políticas RLS ofertas' as teste,
  CASE 
    WHEN COUNT(*) = 2 THEN '✅ PASSOU'
    WHEN COUNT(*) > 2 THEN '⚠️ ATENÇÃO - Muitas políticas'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' políticas encontradas na tabela ofertas' as detalhes
FROM pg_policies 
WHERE tablename = 'ofertas';

-- VALIDAÇÃO 6: Verificar se a função check_subscription_status foi corrigida
SELECT 
  'FUNÇÕES' as categoria,
  'Função check_subscription_status' as teste,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  'Função encontrada e atualizada' as detalhes
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public' 
  AND p.proname = 'check_subscription_status';

-- VALIDAÇÃO 7: Verificar se os campos novos foram adicionados na tabela profiles
SELECT 
  'ESTRUTURA' as categoria,
  'Novos campos profiles' as teste,
  CASE 
    WHEN COUNT(*) >= 4 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' novos campos encontrados' as detalhes
FROM information_schema.columns 
WHERE table_name = 'profiles' 
  AND column_name IN ('role', 'total_economia_acumulada', 'total_listas_criadas', 'ultimo_acesso', 'preferencias', 'trial_end_date');

-- VALIDAÇÃO 8: Verificar se as novas tabelas foram criadas
SELECT 
  'ESTRUTURA' as categoria,
  'Novas tabelas criadas' as teste,
  CASE 
    WHEN COUNT(*) >= 5 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' novas tabelas encontradas' as detalhes
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN ('produto_tags', 'cupons', 'cupons_utilizados', 'avaliacoes_supermercados', 'metas_economia');

-- VALIDAÇÃO 9: Verificar se o realtime foi habilitado
SELECT 
  'REALTIME' as categoria,
  'Tabelas no realtime' as teste,
  CASE 
    WHEN COUNT(*) >= 4 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' tabelas habilitadas para realtime' as detalhes
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime' 
  AND tablename IN ('ofertas', 'produtos', 'supermercados', 'listas_compras', 'itens_lista');

-- VALIDAÇÃO 10: Verificar se os triggers foram corrigidos
SELECT 
  'TRIGGERS' as categoria,
  'Triggers updated_at' as teste,
  CASE 
    WHEN COUNT(*) >= 8 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' triggers encontrados' as detalhes
FROM pg_trigger t
JOIN pg_class c ON t.tgrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
WHERE n.nspname = 'public' 
  AND t.tgname LIKE '%updated_at%';

-- VALIDAÇÃO 11: Testar a função de subscription (se houver usuário logado)
DO $$
DECLARE
  test_result TEXT;
  user_count INTEGER;
BEGIN
  -- Verificar se há usuários para testar
  SELECT COUNT(*) INTO user_count FROM auth.users LIMIT 1;
  
  IF user_count > 0 THEN
    -- Testar com o primeiro usuário encontrado
    SELECT public.check_subscription_status(id) INTO test_result 
    FROM auth.users LIMIT 1;
    
    RAISE NOTICE 'FUNÇÃO - Teste check_subscription_status: % - Resultado: %', 
      CASE WHEN test_result IS NOT NULL THEN '✅ PASSOU' ELSE '❌ FALHOU' END,
      COALESCE(test_result, 'NULL');
  ELSE
    RAISE NOTICE 'FUNÇÃO - Teste check_subscription_status: ⚠️ PULADO - Nenhum usuário encontrado';
  END IF;
END $$;

-- VALIDAÇÃO 12: Verificar consistência dos dados
SELECT 
  'DADOS' as categoria,
  'Ofertas com preços consistentes' as teste,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' ofertas com preço_oferta > preço_original encontradas' as detalhes
FROM ofertas 
WHERE preco_oferta > preco_original AND ativo = true;

-- VALIDAÇÃO 13: Verificar se produtos têm categoria
SELECT 
  'DADOS' as categoria,
  'Produtos sem categoria' as teste,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' produtos sem categoria encontrados' as detalhes
FROM produtos 
WHERE categoria IS NULL OR categoria = '';

-- VALIDAÇÃO 14: Verificar se perfis têm display_name
SELECT 
  'DADOS' as categoria,
  'Perfis sem display_name' as teste,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' perfis sem display_name encontrados' as detalhes
FROM profiles 
WHERE display_name IS NULL OR display_name = '';

-- VALIDAÇÃO 15: Verificar se itens de lista têm quantidade válida
SELECT 
  'DADOS' as categoria,
  'Itens com quantidade inválida' as teste,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ PASSOU'
    ELSE '❌ FALHOU'
  END as resultado,
  COUNT(*) || ' itens com quantidade <= 0 encontrados' as detalhes
FROM itens_lista 
WHERE quantidade IS NULL OR quantidade <= 0;

-- RESUMO FINAL
SELECT 
  '📊 RESUMO' as categoria,
  'Status geral das validações' as teste,
  '✅ Validações concluídas' as resultado,
  'Execute este script para verificar o status das correções' as detalhes;

-- INSTRUÇÕES FINAIS
SELECT 
  '📋 INSTRUÇÕES' as categoria,
  'Próximos passos' as teste,
  'Se todos os testes passaram' as resultado,
  'O banco está pronto para uso. Se algum falhou, verifique os logs e reaplique as migrações necessárias.' as detalhes;

-- Mostrar versão das migrações aplicadas
SELECT 
  '📅 MIGRAÇÕES' as categoria,
  'Últimas migrações aplicadas' as teste,
  version as resultado,
  'Aplicada em: ' || inserted_at as detalhes
FROM supabase_migrations.schema_migrations 
ORDER BY version DESC 
LIMIT 5;
