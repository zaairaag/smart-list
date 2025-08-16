-- Atualizar a função check_subscription_status para criar trial automaticamente
CREATE OR REPLACE FUNCTION public.check_subscription_status(user_uuid uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  subscription_record RECORD;
  profile_record RECORD;
BEGIN
  -- Verificar se o usuário já usou o trial
  SELECT * INTO profile_record 
  FROM public.profiles 
  WHERE user_id = user_uuid;
  
  -- Se não tem perfil, criar um
  IF NOT FOUND THEN
    INSERT INTO public.profiles (user_id, trial_used, subscription_status)
    VALUES (user_uuid, false, 'trial');
    
    -- Criar trial de 7 dias
    INSERT INTO public.subscriptions (user_id, status, trial_end_date)
    VALUES (user_uuid, 'trial', NOW() + INTERVAL '7 days');
    
    RETURN 'trial';
  END IF;
  
  -- Se ainda não usou o trial, criar trial
  IF NOT profile_record.trial_used THEN
    -- Verificar se já tem trial ativo
    SELECT * INTO subscription_record 
    FROM public.subscriptions 
    WHERE user_id = user_uuid 
    AND status = 'trial'
    AND trial_end_date > NOW()
    ORDER BY created_at DESC 
    LIMIT 1;
    
    -- Se encontrou trial ativo
    IF FOUND THEN
      RETURN 'trial';
    END IF;
    
    -- Criar novo trial
    INSERT INTO public.subscriptions (user_id, status, trial_end_date)
    VALUES (user_uuid, 'trial', NOW() + INTERVAL '7 days');
    
    -- Marcar trial como usado e atualizar status
    UPDATE public.profiles 
    SET trial_used = true, subscription_status = 'trial'
    WHERE user_id = user_uuid;
    
    RETURN 'trial';
  END IF;
  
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
    UPDATE public.profiles 
    SET subscription_status = 'active'
    WHERE user_id = user_uuid;
    RETURN 'active';
  END IF;
  
  -- Verificar se tem trial expirado
  SELECT * INTO subscription_record 
  FROM public.subscriptions 
  WHERE user_id = user_uuid 
  AND status = 'trial'
  AND trial_end_date <= NOW()
  ORDER BY created_at DESC 
  LIMIT 1;
  
  -- Se encontrou trial expirado
  IF FOUND THEN
    UPDATE public.subscriptions 
    SET status = 'expired', updated_at = NOW() 
    WHERE id = subscription_record.id;
    
    UPDATE public.profiles 
    SET subscription_status = 'free' 
    WHERE user_id = user_uuid;
    
    RETURN 'free';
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
  
  -- Se não tem nenhuma assinatura, usuário é free
  UPDATE public.profiles 
  SET subscription_status = 'free' 
  WHERE user_id = user_uuid;
  
  RETURN 'free';
END;
$function$;