-- Fase 1: Correção dos dados inconsistentes
-- Corrigir ofertas onde preço_oferta > preço_original (trocar os valores)
UPDATE ofertas 
SET 
  preco_original = preco_oferta,
  preco_oferta = preco_original,
  desconto_percentual = ROUND(((preco_oferta - preco_original) / preco_original * 100)::numeric, 2)
WHERE preco_oferta > preco_original;

-- Recalcular todos os descontos percentuais para garantir consistência
UPDATE ofertas 
SET desconto_percentual = ROUND(((preco_original - preco_oferta) / preco_original * 100)::numeric, 2)
WHERE preco_original > 0;

-- Definir ofertas em destaque (maiores descontos)
UPDATE ofertas 
SET destaque = true 
WHERE desconto_percentual >= 50 AND ativo = true;

-- Garantir que todas as ofertas tenham data_fim válida
UPDATE ofertas 
SET data_fim = data_inicio + interval '7 days'
WHERE data_fim <= data_inicio OR data_fim IS NULL;