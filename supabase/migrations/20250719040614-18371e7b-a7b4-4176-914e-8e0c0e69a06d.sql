
-- Atualizar a função check_subscription_status para incluir lógica de trial
CREATE OR REPLACE FUNCTION public.check_subscription_status(user_uuid uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  subscription_record RECORD;
  profile_record RECORD;
  trial_end_date TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Buscar perfil do usuário
  SELECT * INTO profile_record FROM public.profiles WHERE user_id = user_uuid;
  
  IF NOT FOUND THEN
    RETURN 'free';
  END IF;
  
  -- Se nunca usou trial, criar período de teste de 7 dias
  IF NOT profile_record.trial_used THEN
    trial_end_date := NOW() + INTERVAL '7 days';
    
    -- Criar/atualizar assinatura de trial
    INSERT INTO public.subscriptions (user_id, status, trial_end_date, current_period_start, current_period_end)
    VALUES (user_uuid, 'trial', trial_end_date, NOW(), trial_end_date)
    ON CONFLICT (user_id) 
    DO UPDATE SET 
      status = 'trial',
      trial_end_date = trial_end_date,
      current_period_start = NOW(),
      current_period_end = trial_end_date,
      updated_at = NOW();
    
    -- Marcar trial como usado no perfil
    UPDATE public.profiles 
    SET trial_used = true, subscription_status = 'trial'
    WHERE user_id = user_uuid;
    
    RETURN 'trial';
  END IF;
  
  -- Buscar assinatura ativa ou trial
  SELECT * INTO subscription_record 
  FROM public.subscriptions 
  WHERE user_id = user_uuid 
  AND status IN ('trial', 'active')
  ORDER BY created_at DESC 
  LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN 'free';
  END IF;
  
  -- Verificar se trial expirou
  IF subscription_record.status = 'trial' AND subscription_record.trial_end_date < NOW() THEN
    -- Atualizar status para expirado
    UPDATE public.subscriptions 
    SET status = 'expired', updated_at = NOW() 
    WHERE id = subscription_record.id;
    
    UPDATE public.profiles 
    SET subscription_status = 'free' 
    WHERE user_id = user_uuid;
    
    RETURN 'free';
  END IF;
  
  -- Verificar se assinatura ativa expirou
  IF subscription_record.status = 'active' AND subscription_record.current_period_end < NOW() THEN
    -- Atualizar status para expirado
    UPDATE public.subscriptions 
    SET status = 'expired', updated_at = NOW() 
    WHERE id = subscription_record.id;
    
    UPDATE public.profiles 
    SET subscription_status = 'free' 
    WHERE user_id = user_uuid;
    
    RETURN 'free';
  END IF;
  
  RETURN subscription_record.status;
END;
$$;

-- Garantir que novos usuários tenham trial_used = false por padrão
ALTER TABLE public.profiles 
ALTER COLUMN trial_used SET DEFAULT false;
