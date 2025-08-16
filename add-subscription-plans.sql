-- Script para adicionar planos de assinatura variados
-- Execute este script no Supabase SQL Editor ou via CLI

-- Primeiro, vamos verificar os planos existentes
SELECT * FROM public.subscription_plans ORDER BY price;

-- Inserir novos planos com diferentes preços e características
INSERT INTO public.subscription_plans (
  name, 
  description, 
  price, 
  currency, 
  interval, 
  interval_count, 
  trial_days, 
  features, 
  highlight_text, 
  active, 
  is_popular, 
  position
) VALUES 
-- Plano Básico
(
  'Básico',
  'Ideal para quem está começando a economizar',
  6.99,
  'BRL',
  'month',
  1,
  7,
  '["Comparação de preços", "Lista de compras básica", "Até 5 listas por mês", "Suporte por email"]',
  'Mais econômico',
  true,
  false,
  1
),
-- Plano Master (atualizar o existente)
-- Plano Premium
(
  'Premium',
  'O mais completo para economizar ao máximo',
  19.99,
  'BRL',
  'month',
  1,
  14,
  '["Comparação de preços ilimitada", "Listas ilimitadas", "Alertas de ofertas", "Histórico completo", "Suporte prioritário", "Análise de economia", "Rotas otimizadas"]',
  'Mais recursos',
  true,
  true,
  3
),
-- Plano Anual com desconto
(
  'Premium Anual',
  'Plano anual com 40% de desconto',
  143.88,
  'BRL',
  'year',
  1,
  30,
  '["Comparação de preços ilimitada", "Listas ilimitadas", "Alertas de ofertas", "Histórico completo", "Suporte prioritário", "Análise de economia", "Rotas otimizadas", "Desconto de 40%"]',
  'Melhor custo-benefício',
  true,
  false,
  4
);

-- Atualizar o plano existente "Premium" para "Master"
UPDATE public.subscription_plans 
SET 
  name = 'Master',
  description = 'Perfeito para uso regular e economia consistente',
  price = 12.99,
  features = '["Comparação de preços", "Listas ilimitadas", "Alertas básicos", "Histórico de 30 dias", "Suporte padrão"]',
  highlight_text = 'Mais popular',
  is_popular = false,
  position = 2
WHERE name = 'Premium' AND price = 29.90;

-- Verificar os planos após inserção
SELECT 
  name, 
  description, 
  price, 
  currency,
  trial_days,
  is_popular,
  position,
  active,
  created_at
FROM public.subscription_plans 
ORDER BY position, price;