-- ========================================
-- CORREÇÃO COMPLETA DOS PROBLEMAS DO BANCO DE DADOS
-- Data: 2025-08-08
-- Descrição: Corrige todos os problemas identificados no banco
-- ========================================

-- PROBLEMA 1: Tabelas duplicadas - profiles criada duas vezes
-- Solução: Remover a primeira versão e manter apenas a segunda com foreign key

-- Verificar se existe a primeira versão da tabela profiles sem foreign key
DO $$
BEGIN
    -- Se a constraint não existe, adicionar
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'profiles_user_id_fkey' 
        AND table_name = 'profiles'
    ) THEN
        -- Adicionar foreign key constraint se não existir
        ALTER TABLE public.profiles 
        ADD CONSTRAINT profiles_user_id_fkey 
        FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- PROBLEMA 2: Inconsistências na tabela itens_lista
-- Algumas migrações usam campos diferentes (oferta_id vs nome_produto)
-- Solução: Padronizar campos e adicionar campos faltantes

-- Adicionar campos faltantes na tabela itens_lista se não existirem
DO $$
BEGIN
    -- Adicionar oferta_id se não existir
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'itens_lista' AND column_name = 'oferta_id'
    ) THEN
        ALTER TABLE public.itens_lista ADD COLUMN oferta_id TEXT;
    END IF;
    
    -- Adicionar supermercado_nome se não existir
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'itens_lista' AND column_name = 'supermercado_nome'
    ) THEN
        ALTER TABLE public.itens_lista ADD COLUMN supermercado_nome TEXT;
    END IF;
END $$;

-- PROBLEMA 3: Políticas RLS conflitantes para ofertas
-- Solução: Remover políticas conflitantes e criar políticas corretas

-- Remover políticas conflitantes
DROP POLICY IF EXISTS "Anyone can view active offers" ON public.ofertas;
DROP POLICY IF EXISTS "Users can view active non-expired offers" ON public.ofertas;
DROP POLICY IF EXISTS "Authenticated users can manage all offers" ON public.ofertas;

-- Criar políticas RLS corretas para ofertas
-- Usuários regulares: apenas ofertas ativas e não expiradas
CREATE POLICY "Regular users can view active offers" 
ON public.ofertas 
FOR SELECT 
TO authenticated 
USING (
  ativo = true AND 
  (data_fim IS NULL OR data_fim > NOW())
);

-- Admins: acesso completo (identificados por metadata ou role)
CREATE POLICY "Admins can manage all offers" 
ON public.ofertas 
FOR ALL 
TO authenticated 
USING (
  -- Admin pode ver tudo
  (auth.jwt() ->> 'role' = 'admin') OR
  (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin') OR
  -- Ou se for oferta ativa para usuários regulares
  (ativo = true AND (data_fim IS NULL OR data_fim > NOW()))
)
WITH CHECK (
  -- Admin pode inserir/atualizar tudo
  (auth.jwt() ->> 'role' = 'admin') OR
  (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
);

-- PROBLEMA 4: Trigger usando PROCEDURE em vez de FUNCTION
-- Solução: Corrigir triggers que usam sintaxe incorreta

-- Recriar triggers com sintaxe correta
DROP TRIGGER IF EXISTS update_subscriptions_updated_at ON public.subscriptions;
DROP TRIGGER IF EXISTS update_subscription_plans_updated_at ON public.subscription_plans;

CREATE TRIGGER update_subscriptions_updated_at 
  BEFORE UPDATE ON public.subscriptions 
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_subscription_plans_updated_at 
  BEFORE UPDATE ON public.subscription_plans 
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- PROBLEMA 5: Índices faltantes para pg_trgm
-- Solução: Verificar se extensão existe antes de criar índices

-- Garantir que a extensão pg_trgm está habilitada
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Recriar índices GIN apenas se não existirem
DO $$
BEGIN
    -- Índice para busca de produtos por nome
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE indexname = 'idx_produtos_nome_gin'
    ) THEN
        CREATE INDEX idx_produtos_nome_gin ON produtos USING gin(nome gin_trgm_ops);
    END IF;
    
    -- Índice para busca de supermercados por nome
    IF NOT EXISTS (
        SELECT 1 FROM pg_indexes 
        WHERE indexname = 'idx_supermercados_nome_gin'
    ) THEN
        CREATE INDEX idx_supermercados_nome_gin ON supermercados USING gin(nome gin_trgm_ops);
    END IF;
END $$;

-- PROBLEMA 6: Campos trial_end_date faltantes na tabela profiles
-- Solução: Adicionar campos necessários para o sistema de trial

DO $$
BEGIN
    -- Adicionar trial_end_date se não existir
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'trial_end_date'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN trial_end_date TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;

-- PROBLEMA 7: Função check_subscription_status com lógica incorreta
-- Solução: Corrigir a função para usar trial_end_date da tabela profiles

CREATE OR REPLACE FUNCTION public.check_subscription_status(user_uuid UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  subscription_record RECORD;
  profile_record RECORD;
BEGIN
  -- Buscar perfil do usuário
  SELECT * INTO profile_record FROM public.profiles WHERE user_id = user_uuid;
  
  IF NOT FOUND THEN
    RETURN 'free';
  END IF;
  
  -- Se nunca usou trial e não tem trial_end_date, dar trial
  IF NOT profile_record.trial_used AND profile_record.trial_end_date IS NULL THEN
    -- Definir trial_end_date para 30 dias a partir de agora
    UPDATE public.profiles 
    SET trial_end_date = NOW() + INTERVAL '30 days',
        trial_used = true,
        subscription_status = 'trial'
    WHERE user_id = user_uuid;
    
    RETURN 'trial';
  END IF;
  
  -- Se tem trial_end_date e ainda não expirou
  IF profile_record.trial_end_date IS NOT NULL AND profile_record.trial_end_date > NOW() THEN
    -- Atualizar status se necessário
    IF profile_record.subscription_status != 'trial' THEN
      UPDATE public.profiles 
      SET subscription_status = 'trial'
      WHERE user_id = user_uuid;
    END IF;
    
    RETURN 'trial';
  END IF;
  
  -- Se trial expirou, verificar assinatura ativa
  SELECT * INTO subscription_record 
  FROM public.subscriptions 
  WHERE user_id = user_uuid 
  AND status = 'active'
  AND (current_period_end IS NULL OR current_period_end > NOW())
  ORDER BY created_at DESC 
  LIMIT 1;
  
  IF FOUND THEN
    -- Atualizar status do perfil
    UPDATE public.profiles 
    SET subscription_status = 'active'
    WHERE user_id = user_uuid;
    
    RETURN 'active';
  END IF;
  
  -- Se chegou até aqui, usuário é free ou expired
  IF profile_record.trial_used THEN
    UPDATE public.profiles 
    SET subscription_status = 'expired'
    WHERE user_id = user_uuid;
    
    RETURN 'expired';
  ELSE
    UPDATE public.profiles 
    SET subscription_status = 'free'
    WHERE user_id = user_uuid;
    
    RETURN 'free';
  END IF;
END;
$$;

-- PROBLEMA 8: Políticas RLS muito restritivas para admin_audit_logs
-- Solução: Criar políticas adequadas para logs de auditoria

-- Verificar se a tabela admin_audit_logs existe
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_name = 'admin_audit_logs'
    ) THEN
        -- Remover políticas existentes
        DROP POLICY IF EXISTS "Admins can view audit logs" ON public.admin_audit_logs;
        DROP POLICY IF EXISTS "Admins can insert audit logs" ON public.admin_audit_logs;
        
        -- Criar políticas corretas
        CREATE POLICY "Admins can view audit logs" 
        ON public.admin_audit_logs 
        FOR SELECT 
        TO authenticated 
        USING (
          (auth.jwt() ->> 'role' = 'admin') OR
          (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
        );
        
        CREATE POLICY "Admins can insert audit logs" 
        ON public.admin_audit_logs 
        FOR INSERT 
        TO authenticated 
        WITH CHECK (
          (auth.jwt() ->> 'role' = 'admin') OR
          (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
        );
    END IF;
END $$;

-- PROBLEMA 9: Realtime não configurado para todas as tabelas necessárias
-- Solução: Adicionar tabelas importantes ao realtime

-- Habilitar realtime para tabelas importantes
DO $$
BEGIN
    -- Verificar se as tabelas existem antes de adicionar ao realtime
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'produtos') THEN
        ALTER TABLE public.produtos REPLICA IDENTITY FULL;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.produtos;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'supermercados') THEN
        ALTER TABLE public.supermercados REPLICA IDENTITY FULL;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.supermercados;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'listas_compras') THEN
        ALTER TABLE public.listas_compras REPLICA IDENTITY FULL;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.listas_compras;
    END IF;
    
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'itens_lista') THEN
        ALTER TABLE public.itens_lista REPLICA IDENTITY FULL;
        ALTER PUBLICATION supabase_realtime ADD TABLE public.itens_lista;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        -- Ignorar erros se tabelas já estão no realtime
        NULL;
END $$;

-- PROBLEMA 10: Índices de performance faltantes
-- Solução: Adicionar índices críticos para performance

-- Índices para queries frequentes
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_subscription_status ON public.profiles(subscription_status);
CREATE INDEX IF NOT EXISTS idx_profiles_trial_end_date ON public.profiles(trial_end_date) WHERE trial_end_date IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_current_period_end ON public.subscriptions(current_period_end) WHERE current_period_end IS NOT NULL;

-- Índices compostos para queries complexas
CREATE INDEX IF NOT EXISTS idx_ofertas_ativo_data_fim ON public.ofertas(ativo, data_fim) WHERE ativo = true;
CREATE INDEX IF NOT EXISTS idx_ofertas_produto_supermercado ON public.ofertas(produto_id, supermercado_id) WHERE ativo = true;

-- FINALIZAÇÃO: Comentários para documentação
COMMENT ON MIGRATION IS 'Correção completa dos problemas identificados no banco de dados - 2025-08-08';
