-- Corrigir dados inconsistentes de subscription_status
UPDATE profiles 
SET subscription_status = 'free' 
WHERE subscription_status = 'active';

-- Atualizar usuários que têm assinatura ativa para premium
UPDATE profiles 
SET subscription_status = 'premium' 
WHERE user_id IN (
  SELECT user_id 
  FROM subscriptions 
  WHERE status = 'active' 
  AND current_period_end > NOW()
);