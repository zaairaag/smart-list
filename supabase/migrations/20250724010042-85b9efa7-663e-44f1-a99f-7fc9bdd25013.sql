-- Habilitar Realtime para a tabela ofertas
ALTER TABLE public.ofertas REPLICA IDENTITY FULL;

-- Adicionar a tabela ofertas à publicação realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.ofertas;