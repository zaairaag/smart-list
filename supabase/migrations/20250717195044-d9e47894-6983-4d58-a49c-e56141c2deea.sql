-- Fase 1: Correção dos dados inconsistentes (Versão Corrigida)
-- Corrigir ofertas onde preço_oferta > preço_original (trocar os valores sem tocar na coluna gerada)
UPDATE ofertas 
SET 
  preco_original = preco_oferta,
  preco_oferta = preco_original
WHERE preco_oferta > preco_original;

-- Definir ofertas em destaque (baseado no cálculo automático)
UPDATE ofertas 
SET destaque = true 
WHERE ((preco_original - preco_oferta) / preco_original * 100) >= 50 AND ativo = true;

-- Garantir que todas as ofertas tenham data_fim válida
UPDATE ofertas 
SET data_fim = data_inicio + interval '7 days'
WHERE data_fim <= data_inicio OR data_fim IS NULL;