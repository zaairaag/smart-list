-- =====================================================
-- IMPLEMENTAÇÃO DO SISTEMA DE TRIAL - FASE 1: BANCO
-- =====================================================

-- Migration 001: Tabela de Controle de Uso de Recursos
CREATE TABLE IF NOT EXISTS public.trial_resource_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL,
  current_usage INTEGER DEFAULT 0,
  max_allowed INTEGER NOT NULL,
  reset_period TEXT DEFAULT 'never', -- daily, weekly, monthly, never
  last_reset_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, resource_type)
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_trial_resource_usage_user ON trial_resource_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_trial_resource_usage_type ON trial_resource_usage(resource_type);
CREATE INDEX IF NOT EXISTS idx_trial_resource_usage_user_type ON trial_resource_usage(user_id, resource_type);

-- Comentários
COMMENT ON TABLE trial_resource_usage IS 'Controla uso de recursos para usuários em trial';
COMMENT ON COLUMN trial_resource_usage.resource_type IS 'Tipo do recurso: lists, items_per_list, favorites, etc';

-- Migration 002: Extender system_settings para trial
INSERT INTO public.system_settings (setting_key, setting_value, description, category, is_active) VALUES
  ('trial_max_items_per_list', '50', 'Número máximo de itens por lista para trial', 'trial', true),
  ('trial_max_favorites', '20', 'Número máximo de favoritos para trial', 'trial', true),
  ('trial_allow_sharing', 'true', 'Permitir compartilhamento de listas no trial', 'trial', true),
  ('trial_allow_export', 'false', 'Permitir exportação de dados no trial', 'trial', true),
  ('trial_max_price_alerts', '10', 'Número máximo de alertas de preço para trial', 'trial', true)
ON CONFLICT (setting_key) DO UPDATE 
SET setting_value = EXCLUDED.setting_value,
    updated_at = now();

-- Atualizar categoria das configurações existentes
UPDATE public.system_settings 
SET category = 'trial' 
WHERE setting_key IN ('trial_days', 'trial_enabled', 'trial_max_lists', 'trial_features');

-- Migration 003: Função melhorada para inicializar trial
CREATE OR REPLACE FUNCTION public.initialize_trial_resources(user_uuid UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  trial_config RECORD;
BEGIN
  -- Buscar configurações
  SELECT * INTO trial_config FROM public.get_trial_config();
  
  -- Criar registro de uso para listas
  INSERT INTO public.trial_resource_usage (
    user_id, 
    resource_type, 
    current_usage, 
    max_allowed
  ) VALUES (
    user_uuid, 
    'lists', 
    0, 
    trial_config.trial_max_lists
  ) ON CONFLICT (user_id, resource_type) DO NOTHING;
  
  -- Criar registro para itens por lista
  INSERT INTO public.trial_resource_usage (
    user_id, 
    resource_type, 
    current_usage, 
    max_allowed
  ) VALUES (
    user_uuid, 
    'items_per_list', 
    0, 
    COALESCE((public.get_system_setting('trial_max_items_per_list')::text)::integer, 50)
  ) ON CONFLICT (user_id, resource_type) DO NOTHING;
  
  -- Criar registro para favoritos
  INSERT INTO public.trial_resource_usage (
    user_id, 
    resource_type, 
    current_usage, 
    max_allowed
  ) VALUES (
    user_uuid, 
    'favorites', 
    0, 
    COALESCE((public.get_system_setting('trial_max_favorites')::text)::integer, 20)
  ) ON CONFLICT (user_id, resource_type) DO NOTHING;

  -- Criar registro para alertas de preço
  INSERT INTO public.trial_resource_usage (
    user_id, 
    resource_type, 
    current_usage, 
    max_allowed
  ) VALUES (
    user_uuid, 
    'price_alerts', 
    0, 
    COALESCE((public.get_system_setting('trial_max_price_alerts')::text)::integer, 10)
  ) ON CONFLICT (user_id, resource_type) DO NOTHING;
END;
$$;

-- Migration 004: Trigger para auto-inicializar trial
CREATE OR REPLACE FUNCTION public.on_profile_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Se trial está habilitado, inicializar recursos
  IF COALESCE((public.get_system_setting('trial_enabled')::text)::boolean, true) THEN
    PERFORM public.initialize_trial_resources(NEW.user_id);
  END IF;
  
  RETURN NEW;
END;
$$;

-- Criar trigger
DROP TRIGGER IF EXISTS initialize_trial_on_profile_create ON profiles;
CREATE TRIGGER initialize_trial_on_profile_create
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION on_profile_created();

-- Migration 005: Melhorar função check_trial_limits
CREATE OR REPLACE FUNCTION public.check_trial_limits(
  user_uuid UUID, 
  limit_type TEXT, 
  current_count INTEGER DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_status text;
  usage_record RECORD;
  actual_count integer;
BEGIN
  -- Verificar status do usuário
  SELECT public.check_subscription_status(user_uuid) INTO user_status;
  
  -- Se tem assinatura ativa (premium), sem limites
  IF user_status = 'premium' OR user_status = 'active' THEN
    RETURN true;
  END IF;
  
  -- Se não está em trial, bloquear
  IF user_status != 'trial' THEN
    RETURN false;
  END IF;
  
  -- Buscar registro de uso
  SELECT * INTO usage_record
  FROM public.trial_resource_usage
  WHERE user_id = user_uuid 
    AND resource_type = limit_type;
  
  -- Se não encontrou registro, permitir (será criado depois)
  IF NOT FOUND THEN
    -- Inicializar recursos se necessário
    PERFORM public.initialize_trial_resources(user_uuid);
    RETURN true;
  END IF;
  
  -- Verificar limite
  RETURN usage_record.current_usage < usage_record.max_allowed;
END;
$$;

-- Migration 006: Funções para incrementar/decrementar uso
CREATE OR REPLACE FUNCTION public.increment_trial_usage(
  user_uuid UUID,
  resource TEXT,
  amount INTEGER DEFAULT 1
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE trial_resource_usage
  SET 
    current_usage = current_usage + amount,
    updated_at = now()
  WHERE user_id = user_uuid 
    AND resource_type = resource;
    
  -- Se não encontrou registro, criar
  IF NOT FOUND THEN
    PERFORM public.initialize_trial_resources(user_uuid);
    -- Tentar novamente
    UPDATE trial_resource_usage
    SET 
      current_usage = current_usage + amount,
      updated_at = now()
    WHERE user_id = user_uuid 
      AND resource_type = resource;
  END IF;
END;
$$;

-- Função para decrementar uso de recurso
CREATE OR REPLACE FUNCTION public.decrement_trial_usage(
  user_uuid UUID,
  resource TEXT,
  amount INTEGER DEFAULT 1
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE trial_resource_usage
  SET 
    current_usage = GREATEST(0, current_usage - amount),
    updated_at = now()
  WHERE user_id = user_uuid 
    AND resource_type = resource;
END;
$$;

-- Migration 007: Atualizar triggers existentes
CREATE OR REPLACE FUNCTION public.validate_trial_list_creation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Verificar se pode criar lista
  IF NOT public.check_trial_limits(NEW.user_id, 'lists') THEN
    RAISE EXCEPTION 'Limite de listas atingido. Assine o plano premium para listas ilimitadas.';
  END IF;
  
  -- Se é INSERT (não UPDATE), incrementar uso
  IF TG_OP = 'INSERT' THEN
    PERFORM public.increment_trial_usage(NEW.user_id, 'lists');
  END IF;
  
  RETURN NEW;
END;
$$;

-- Criar trigger para decrementar quando deletar
CREATE OR REPLACE FUNCTION public.on_list_deleted()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  user_status text;
BEGIN
  -- Só decrementar se usuário está em trial
  SELECT public.check_subscription_status(OLD.user_id) INTO user_status;
  
  IF user_status = 'trial' THEN
    PERFORM public.decrement_trial_usage(OLD.user_id, 'lists');
  END IF;
  
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS decrement_trial_on_list_delete ON listas_compras;
CREATE TRIGGER decrement_trial_on_list_delete
  AFTER DELETE ON listas_compras
  FOR EACH ROW
  EXECUTE FUNCTION on_list_deleted();

-- Migration 008: View para analytics de trial
CREATE OR REPLACE VIEW public.trial_analytics AS
SELECT 
  p.user_id,
  p.display_name,
  p.created_at as user_created_at,
  p.subscription_status,
  p.trial_used,
  -- Dias de trial
  CASE 
    WHEN p.subscription_status = 'trial' THEN 
      COALESCE((public.get_system_setting('trial_days')::text)::integer, 15) - 
      EXTRACT(DAY FROM (NOW() - p.created_at))::INTEGER 
    ELSE NULL 
  END as trial_days_remaining,
  -- Uso de recursos
  COALESCE(tru_lists.current_usage, 0) as lists_used,
  COALESCE(tru_lists.max_allowed, 10) as lists_limit,
  COALESCE(tru_fav.current_usage, 0) as favorites_used,
  COALESCE(tru_fav.max_allowed, 20) as favorites_limit,
  COALESCE(tru_items.current_usage, 0) as items_per_list_used,
  COALESCE(tru_items.max_allowed, 50) as items_per_list_limit,
  COALESCE(tru_alerts.current_usage, 0) as price_alerts_used,
  COALESCE(tru_alerts.max_allowed, 10) as price_alerts_limit,
  -- Porcentagem de uso
  CASE 
    WHEN tru_lists.max_allowed > 0 THEN 
      ROUND((tru_lists.current_usage::NUMERIC / tru_lists.max_allowed) * 100, 2)
    ELSE 0 
  END as lists_usage_percentage
FROM profiles p
LEFT JOIN trial_resource_usage tru_lists 
  ON p.user_id = tru_lists.user_id AND tru_lists.resource_type = 'lists'
LEFT JOIN trial_resource_usage tru_fav 
  ON p.user_id = tru_fav.user_id AND tru_fav.resource_type = 'favorites'
LEFT JOIN trial_resource_usage tru_items 
  ON p.user_id = tru_items.user_id AND tru_items.resource_type = 'items_per_list'
LEFT JOIN trial_resource_usage tru_alerts 
  ON p.user_id = tru_alerts.user_id AND tru_alerts.resource_type = 'price_alerts'
WHERE p.subscription_status IN ('trial', 'free');

-- Migration 009: RLS Policies
ALTER TABLE trial_resource_usage ENABLE ROW LEVEL SECURITY;

-- Policy para usuários verem seu próprio uso
DROP POLICY IF EXISTS "Users can view own usage" ON trial_resource_usage;
CREATE POLICY "Users can view own usage" ON trial_resource_usage
  FOR SELECT USING (auth.uid() = user_id);

-- Policy para sistema atualizar uso
DROP POLICY IF EXISTS "System can update usage" ON trial_resource_usage;
CREATE POLICY "System can update usage" ON trial_resource_usage
  FOR ALL USING (true)
  WITH CHECK (true);

-- Grant necessário
GRANT ALL ON trial_resource_usage TO authenticated;
GRANT SELECT ON trial_analytics TO authenticated;

-- Migration 010: Inicializar dados para usuários existentes
DO $$
DECLARE
  user_record RECORD;
  list_count INTEGER;
  fav_count INTEGER;
BEGIN
  -- Para cada usuário em trial ou free
  FOR user_record IN 
    SELECT user_id 
    FROM profiles 
    WHERE subscription_status IN ('trial', 'free')
  LOOP
    -- Contar listas existentes
    SELECT COUNT(*) INTO list_count
    FROM listas_compras
    WHERE user_id = user_record.user_id;
    
    -- Contar favoritos existentes (assumindo que existe tabela de favoritos)
    SELECT COUNT(*) INTO fav_count
    FROM favoritos
    WHERE user_id = user_record.user_id;
    
    -- Inicializar recursos
    PERFORM public.initialize_trial_resources(user_record.user_id);
    
    -- Atualizar contagem atual de listas
    UPDATE trial_resource_usage
    SET current_usage = list_count
    WHERE user_id = user_record.user_id
      AND resource_type = 'lists';
      
    -- Atualizar contagem atual de favoritos
    UPDATE trial_resource_usage
    SET current_usage = fav_count
    WHERE user_id = user_record.user_id
      AND resource_type = 'favorites';
  END LOOP;
END;
$$;

-- Função para obter uso de recurso específico
CREATE OR REPLACE FUNCTION public.get_trial_resource_usage(
  user_uuid UUID,
  resource TEXT
)
RETURNS TABLE(current_usage INTEGER, max_allowed INTEGER, percentage NUMERIC)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    tru.current_usage,
    tru.max_allowed,
    CASE 
      WHEN tru.max_allowed > 0 THEN 
        ROUND((tru.current_usage::NUMERIC / tru.max_allowed) * 100, 2)
      ELSE 0 
    END as percentage
  FROM trial_resource_usage tru
  WHERE tru.user_id = user_uuid 
    AND tru.resource_type = resource;
END;
$$;

-- Comentários finais
COMMENT ON FUNCTION public.initialize_trial_resources(UUID) IS 'Inicializa recursos de trial para um usuário';
COMMENT ON FUNCTION public.increment_trial_usage(UUID, TEXT, INTEGER) IS 'Incrementa uso de um recurso de trial';
COMMENT ON FUNCTION public.decrement_trial_usage(UUID, TEXT, INTEGER) IS 'Decrementa uso de um recurso de trial';
COMMENT ON FUNCTION public.get_trial_resource_usage(UUID, TEXT) IS 'Obtém uso atual de um recurso específico';
COMMENT ON VIEW public.trial_analytics IS 'View para análise de uso de trial pelos usuários';