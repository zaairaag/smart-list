-- Enable Realtime for produtos table
ALTER TABLE public.produtos REPLICA IDENTITY FULL;

-- Add produtos table to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.produtos;