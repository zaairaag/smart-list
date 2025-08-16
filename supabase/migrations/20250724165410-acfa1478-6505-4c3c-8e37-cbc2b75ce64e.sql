-- Função para calcular economia em uma lista baseada nas ofertas disponíveis
CREATE OR REPLACE FUNCTION public.calcular_economia_lista(lista_id_param UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  item_record RECORD;
  economia_total NUMERIC := 0;
  preco_oferta NUMERIC;
  preco_normal NUMERIC;
  economia_item NUMERIC;
BEGIN
  -- Para cada item da lista
  FOR item_record IN 
    SELECT 
      il.*,
      p.nome as produto_nome,
      p.categoria as produto_categoria
    FROM itens_lista il
    LEFT JOIN produtos p ON LOWER(TRIM(p.nome)) = LOWER(TRIM(il.nome_produto))
    WHERE il.lista_id = lista_id_param
      AND il.comprado = true
      AND il.preco_pago IS NOT NULL
      AND il.preco_pago > 0
  LOOP
    -- Buscar ofertas disponíveis para este produto
    SELECT 
      o.preco_oferta,
      o.preco_original
    INTO preco_oferta, preco_normal
    FROM ofertas o
    LEFT JOIN produtos p ON o.produto_id = p.id
    WHERE 
      LOWER(TRIM(p.nome)) = LOWER(TRIM(item_record.nome_produto))
      AND o.ativo = true
      AND (o.data_fim IS NULL OR o.data_fim > NOW())
      AND o.preco_oferta < o.preco_original
    ORDER BY o.preco_oferta ASC
    LIMIT 1;
    
    -- Se encontrou oferta, calcular economia
    IF preco_oferta IS NOT NULL AND preco_normal IS NOT NULL THEN
      -- Se pagou mais que o preço de oferta, calculou economia
      IF item_record.preco_pago > preco_oferta THEN
        economia_item := (item_record.preco_pago - preco_oferta) * item_record.quantidade;
        economia_total := economia_total + economia_item;
      END IF;
    END IF;
  END LOOP;
  
  -- Atualizar a economia total na lista
  UPDATE listas_compras 
  SET 
    total_economia = economia_total,
    updated_at = NOW()
  WHERE id = lista_id_param;
  
  RETURN economia_total;
END;
$$;

-- Função para recalcular economia de todas as listas de um usuário
CREATE OR REPLACE FUNCTION public.recalcular_economia_usuario(user_id_param UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  lista_record RECORD;
BEGIN
  -- Para cada lista concluída do usuário
  FOR lista_record IN 
    SELECT id FROM listas_compras 
    WHERE user_id = user_id_param AND concluida = true
  LOOP
    -- Recalcular economia da lista
    PERFORM calcular_economia_lista(lista_record.id);
  END LOOP;
END;
$$;

-- Trigger para calcular economia automaticamente quando lista é concluída
CREATE OR REPLACE FUNCTION public.trigger_calcular_economia()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Se a lista foi marcada como concluída
  IF NEW.concluida = true AND (OLD.concluida IS NULL OR OLD.concluida = false) THEN
    -- Calcular economia automaticamente
    PERFORM calcular_economia_lista(NEW.id);
  END IF;
  
  RETURN NEW;
END;
$$;

-- Criar trigger para listas_compras
DROP TRIGGER IF EXISTS trigger_economia_lista ON listas_compras;
CREATE TRIGGER trigger_economia_lista
  AFTER UPDATE ON listas_compras
  FOR EACH ROW
  EXECUTE FUNCTION trigger_calcular_economia();