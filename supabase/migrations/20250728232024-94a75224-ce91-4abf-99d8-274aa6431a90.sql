
-- Corrigir a função calcular_economia_lista para usar os novos campos
CREATE OR REPLACE FUNCTION public.calcular_economia_lista(lista_id_param uuid)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  economia_total NUMERIC := 0;
  item_record RECORD;
BEGIN
  -- Calcular economia baseada nos preços dos itens da lista
  FOR item_record IN 
    SELECT 
      il.quantidade,
      il.preco_original,
      il.preco_oferta,
      il.preco_pago,
      il.preco_estimado
    FROM itens_lista il
    WHERE il.lista_id = lista_id_param
      AND il.quantidade > 0
  LOOP
    -- Usar novos campos primeiro, fallback para campos antigos
    DECLARE
      preco_orig NUMERIC := COALESCE(item_record.preco_original, item_record.preco_pago, 0);
      preco_ofrt NUMERIC := COALESCE(item_record.preco_oferta, item_record.preco_estimado, 0);
      economia_item NUMERIC := 0;
    BEGIN
      -- Calcular economia se ambos os preços existem e original > oferta
      IF preco_orig > 0 AND preco_ofrt > 0 AND preco_orig > preco_ofrt THEN
        economia_item := (preco_orig - preco_ofrt) * item_record.quantidade;
        economia_total := economia_total + economia_item;
      END IF;
    END;
  END LOOP;
  
  -- Atualizar a economia total na lista
  UPDATE listas_compras 
  SET 
    total_economia = economia_total,
    updated_at = NOW()
  WHERE id = lista_id_param;
  
  RETURN economia_total;
END;
$function$;

-- Executar a função para todas as listas existentes para recalcular
DO $$
DECLARE
  lista_record RECORD;
  economia_calculada NUMERIC;
BEGIN
  FOR lista_record IN 
    SELECT id FROM listas_compras
  LOOP
    SELECT calcular_economia_lista(lista_record.id) INTO economia_calculada;
    RAISE NOTICE 'Lista % - Economia calculada: %', lista_record.id, economia_calculada;
  END LOOP;
END;
$$;

-- Criar trigger para atualizar economia automaticamente quando itens são modificados
CREATE OR REPLACE FUNCTION public.trigger_atualizar_economia_lista()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  -- Recalcular economia da lista quando item é inserido, atualizado ou deletado
  IF TG_OP = 'DELETE' THEN
    PERFORM calcular_economia_lista(OLD.lista_id);
    RETURN OLD;
  ELSE
    PERFORM calcular_economia_lista(NEW.lista_id);
    RETURN NEW;
  END IF;
END;
$function$;

-- Criar triggers na tabela itens_lista
DROP TRIGGER IF EXISTS trigger_economia_after_insert ON itens_lista;
DROP TRIGGER IF EXISTS trigger_economia_after_update ON itens_lista;
DROP TRIGGER IF EXISTS trigger_economia_after_delete ON itens_lista;

CREATE TRIGGER trigger_economia_after_insert
  AFTER INSERT ON itens_lista
  FOR EACH ROW
  EXECUTE FUNCTION trigger_atualizar_economia_lista();

CREATE TRIGGER trigger_economia_after_update
  AFTER UPDATE ON itens_lista
  FOR EACH ROW
  EXECUTE FUNCTION trigger_atualizar_economia_lista();

CREATE TRIGGER trigger_economia_after_delete
  AFTER DELETE ON itens_lista
  FOR EACH ROW
  EXECUTE FUNCTION trigger_atualizar_economia_lista();
