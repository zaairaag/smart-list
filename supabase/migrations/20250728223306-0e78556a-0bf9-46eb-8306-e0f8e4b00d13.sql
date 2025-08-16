
-- Add new columns with semantically correct names
ALTER TABLE itens_lista 
ADD COLUMN preco_original numeric,
ADD COLUMN preco_oferta numeric;

-- Migrate existing data to new columns
-- preco_original = preco_pago (original price without discount)
-- preco_oferta = preco_estimado (offer price with discount)
UPDATE itens_lista 
SET 
  preco_original = preco_pago,
  preco_oferta = preco_estimado;

-- Add helpful comments to clarify the new column purposes
COMMENT ON COLUMN itens_lista.preco_original IS 'Preço original do produto (sem desconto)';
COMMENT ON COLUMN itens_lista.preco_oferta IS 'Preço da oferta/promoção (com desconto)';
COMMENT ON COLUMN itens_lista.preco_estimado IS 'DEPRECATED: Use preco_oferta instead';
COMMENT ON COLUMN itens_lista.preco_pago IS 'DEPRECATED: Use preco_original instead';
