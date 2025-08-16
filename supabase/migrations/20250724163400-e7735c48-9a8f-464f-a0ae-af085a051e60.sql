-- Migrar dados do campo telefone para whatsapp quando whatsapp estiver vazio
UPDATE public.profiles 
SET whatsapp = telefone 
WHERE whatsapp IS NULL AND telefone IS NOT NULL AND telefone != '';

-- Remover campo telefone
ALTER TABLE public.profiles DROP COLUMN IF EXISTS telefone;

-- Atualizar função de validação para remover validação de telefone
CREATE OR REPLACE FUNCTION public.validate_profile_data()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  -- Validar CPF se fornecido
  IF NEW.cpf IS NOT NULL AND NEW.cpf != '' THEN
    IF NOT public.validate_cpf(NEW.cpf) THEN
      RAISE EXCEPTION 'CPF inválido: %', NEW.cpf;
    END IF;
    -- Remover formatação do CPF para armazenamento
    NEW.cpf := regexp_replace(NEW.cpf, '[^0-9]', '', 'g');
  END IF;
  
  -- Validar WhatsApp (formato básico)
  IF NEW.whatsapp IS NOT NULL AND NEW.whatsapp != '' THEN
    -- Remove tudo exceto números
    NEW.whatsapp := regexp_replace(NEW.whatsapp, '[^0-9]', '', 'g');
    -- Verifica se tem pelo menos 10 dígitos (DDD + número)
    IF length(NEW.whatsapp) < 10 OR length(NEW.whatsapp) > 11 THEN
      RAISE EXCEPTION 'WhatsApp deve ter 10 ou 11 dígitos';
    END IF;
  END IF;
  
  -- Marcar dados fiscais como completos se CPF estiver preenchido
  IF NEW.cpf IS NOT NULL AND NEW.cpf != '' THEN
    NEW.dados_fiscais_completos := true;
  ELSE
    NEW.dados_fiscais_completos := false;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Atualizar função check_subscription_status para simplificar lógica
CREATE OR REPLACE FUNCTION public.check_subscription_status(user_uuid uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $function$
DECLARE
  subscription_record RECORD;
  profile_record RECORD;
  days_since_creation INTEGER;
BEGIN
  -- Verificar perfil do usuário
  SELECT * INTO profile_record 
  FROM public.profiles 
  WHERE user_id = user_uuid;
  
  -- Se não tem perfil, criar um
  IF NOT FOUND THEN
    INSERT INTO public.profiles (user_id, subscription_status)
    VALUES (user_uuid, 'free');
    RETURN 'free';
  END IF;
  
  -- Verificar se conta está suspensa ou banida
  IF profile_record.account_status IN ('suspended', 'banned') THEN
    RETURN profile_record.account_status;
  END IF;
  
  -- Buscar assinatura ativa
  SELECT * INTO subscription_record 
  FROM public.subscriptions 
  WHERE user_id = user_uuid 
  AND status = 'active'
  AND current_period_end > NOW()
  ORDER BY created_at DESC 
  LIMIT 1;
  
  -- Se encontrou assinatura ativa
  IF FOUND THEN
    UPDATE public.profiles 
    SET subscription_status = 'premium'
    WHERE user_id = user_uuid;
    RETURN 'premium';
  END IF;
  
  -- Calcular dias desde criação da conta
  SELECT EXTRACT(DAY FROM (NOW() - profile_record.created_at))::INTEGER INTO days_since_creation;
  
  -- Se passou de 30 dias e não tem assinatura, usuário é free sem teste
  IF days_since_creation > 30 THEN
    UPDATE public.profiles 
    SET subscription_status = 'free' 
    WHERE user_id = user_uuid;
    RETURN 'free';
  END IF;
  
  -- Se está dentro dos 30 dias, usuário tem teste gratuito
  UPDATE public.profiles 
  SET subscription_status = 'free' 
  WHERE user_id = user_uuid;
  
  RETURN 'free';
END;
$function$;