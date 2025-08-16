-- Passo 1: Criar função para calcular automaticamente o desconto percentual
CREATE OR REPLACE FUNCTION public.calcular_desconto_percentual()
RETURNS TRIGGER AS $$
BEGIN
  -- Só calcula o desconto se preco_original e preco_oferta forem válidos
  IF NEW.preco_original > 0 AND NEW.preco_oferta > 0 AND NEW.preco_original >= NEW.preco_oferta THEN
    NEW.desconto_percentual := ROUND(((NEW.preco_original - NEW.preco_oferta) / NEW.preco_original) * 100);
  ELSE
    -- Caso preços estejam inválidos, define desconto como zero
    NEW.desconto_percentual := 0;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Passo 2: Adicionar trigger para calcular o desconto automaticamente em INSERT
CREATE TRIGGER calcular_desconto_percentual_insert
BEFORE INSERT ON public.ofertas
FOR EACH ROW
EXECUTE FUNCTION public.calcular_desconto_percentual();

-- Passo 3: Adicionar trigger para calcular o desconto automaticamente em UPDATE
CREATE TRIGGER calcular_desconto_percentual_update
BEFORE UPDATE ON public.ofertas
FOR EACH ROW
EXECUTE FUNCTION public.calcular_desconto_percentual();

-- Passo 4: Adicionar constraint para garantir que preço de oferta é menor que o original
ALTER TABLE public.ofertas
ADD CONSTRAINT preco_oferta_menor_que_original 
CHECK (preco_oferta <= preco_original);