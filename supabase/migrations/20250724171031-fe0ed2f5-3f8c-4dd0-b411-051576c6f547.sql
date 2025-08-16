-- Create trigger to automatically calculate economy when a list is completed
CREATE OR REPLACE TRIGGER trigger_calcular_economia_lista
  AFTER UPDATE ON listas_compras
  FOR EACH ROW
  WHEN (NEW.concluida = true AND (OLD.concluida IS NULL OR OLD.concluida = false))
  EXECUTE FUNCTION trigger_calcular_economia();