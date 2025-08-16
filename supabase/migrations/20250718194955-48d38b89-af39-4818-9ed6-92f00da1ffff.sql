
-- Criar tabela de assinaturas
CREATE TABLE public.subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status TEXT NOT NULL DEFAULT 'trial' CHECK (status IN ('trial', 'active', 'cancelled', 'expired')),
  mercadopago_subscription_id TEXT,
  mercadopago_customer_id TEXT,
  trial_end_date TIMESTAMP WITH TIME ZONE,
  current_period_start TIMESTAMP WITH TIME ZONE,
  current_period_end TIMESTAMP WITH TIME ZONE,
  cancelled_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Criar tabela de planos de assinatura
CREATE TABLE public.subscription_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'Premium',
  price NUMERIC NOT NULL DEFAULT 29.90,
  currency TEXT NOT NULL DEFAULT 'BRL',
  trial_days INTEGER NOT NULL DEFAULT 7,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Inserir plano padrão
INSERT INTO public.subscription_plans (name, price, trial_days) 
VALUES ('Premium', 29.90, 7);

-- Atualizar tabela profiles para incluir status de assinatura
ALTER TABLE public.profiles 
ADD COLUMN subscription_status TEXT DEFAULT 'free' CHECK (subscription_status IN ('free', 'trial', 'active', 'cancelled', 'expired')),
ADD COLUMN trial_used BOOLEAN DEFAULT false,
ADD COLUMN subscription_id UUID REFERENCES public.subscriptions(id);

-- Habilitar RLS nas novas tabelas
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para subscriptions
CREATE POLICY "Users can view their own subscription" 
  ON public.subscriptions 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own subscription" 
  ON public.subscriptions 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own subscription" 
  ON public.subscriptions 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Políticas RLS para subscription_plans (todos podem ver)
CREATE POLICY "Everyone can view subscription plans" 
  ON public.subscription_plans 
  FOR SELECT 
  TO authenticated 
  USING (active = true);

-- Admins podem gerenciar planos
CREATE POLICY "Admins can manage subscription plans" 
  ON public.subscription_plans 
  FOR ALL 
  USING (true)
  WITH CHECK (true);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_subscriptions_updated_at 
  BEFORE UPDATE ON public.subscriptions 
  FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

CREATE TRIGGER update_subscription_plans_updated_at 
  BEFORE UPDATE ON public.subscription_plans 
  FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

-- Função para verificar status de assinatura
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
  
  -- Se nunca usou trial, dar trial
  IF NOT profile_record.trial_used THEN
    RETURN 'trial';
  END IF;
  
  -- Buscar assinatura ativa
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
    SET subscription_status = 'expired' 
    WHERE user_id = user_uuid;
    
    RETURN 'expired';
  END IF;
  
  -- Verificar se assinatura ativa expirou
  IF subscription_record.status = 'active' AND subscription_record.current_period_end < NOW() THEN
    -- Atualizar status para expirado
    UPDATE public.subscriptions 
    SET status = 'expired', updated_at = NOW() 
    WHERE id = subscription_record.id;
    
    UPDATE public.profiles 
    SET subscription_status = 'expired' 
    WHERE user_id = user_uuid;
    
    RETURN 'expired';
  END IF;
  
  RETURN subscription_record.status;
END;
$$;
