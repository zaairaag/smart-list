-- Adicionar campo trial_used na tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN trial_used BOOLEAN DEFAULT false;

-- Adicionar campo trial_end_date na tabela subscriptions
ALTER TABLE public.subscriptions 
ADD COLUMN trial_end_date TIMESTAMP WITH TIME ZONE;