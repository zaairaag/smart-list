
-- Simplificar a tabela subscriptions removendo campos desnecessários
ALTER TABLE public.subscriptions 
DROP COLUMN IF EXISTS trial_end_date,
DROP COLUMN IF EXISTS mercadopago_subscription_id,
DROP COLUMN IF EXISTS mercadopago_customer_id,
DROP COLUMN IF EXISTS cancelled_at;

-- Simplificar a tabela profiles removendo campos relacionados ao trial
ALTER TABLE public.profiles 
DROP COLUMN IF EXISTS trial_used,
DROP COLUMN IF EXISTS subscription_id;

-- Atualizar a função check_subscription_status para ser mais simples
CREATE OR REPLACE FUNCTION public.check_subscription_status(user_uuid UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  subscription_record RECORD;
BEGIN
  -- Buscar assinatura ativa mais recente
  SELECT * INTO subscription_record 
  FROM public.subscriptions 
  WHERE user_id = user_uuid 
  AND status = 'active'
  AND current_period_end > NOW()
  ORDER BY created_at DESC 
  LIMIT 1;
  
  -- Se encontrou assinatura ativa e não expirada
  IF FOUND THEN
    RETURN 'active';
  END IF;
  
  -- Verificar se tem assinatura expirada para atualizar status
  SELECT * INTO subscription_record 
  FROM public.subscriptions 
  WHERE user_id = user_uuid 
  AND status = 'active'
  AND current_period_end <= NOW()
  ORDER BY created_at DESC 
  LIMIT 1;
  
  -- Se encontrou assinatura expirada, atualizar para expired
  IF FOUND THEN
    UPDATE public.subscriptions 
    SET status = 'expired', updated_at = NOW() 
    WHERE id = subscription_record.id;
    
    UPDATE public.profiles 
    SET subscription_status = 'free' 
    WHERE user_id = user_uuid;
    
    RETURN 'free';
  END IF;
  
  -- Se não tem nenhuma assinatura ou todas são antigas
  RETURN 'free';
END;
$$;

-- Atualizar o plano padrão para ser mais claro
UPDATE public.subscription_plans 
SET 
  name = 'Mensalidade Premium',
  price = 29.90,
  trial_days = 0
WHERE active = true;

-- Limpar dados antigos e resetar todos os usuários para free
UPDATE public.profiles SET subscription_status = 'free';
UPDATE public.subscriptions SET status = 'expired' WHERE status IN ('trial', 'cancelled');
