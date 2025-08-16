-- Create table for manual product similarities
CREATE TABLE public.produtos_similares (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  produto_principal_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  produto_similar_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  UNIQUE(produto_principal_id, produto_similar_id)
);

-- Enable RLS
ALTER TABLE public.produtos_similares ENABLE ROW LEVEL SECURITY;

-- Create policies for admins
CREATE POLICY "Admins can manage product similarities" 
ON public.produtos_similares 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX idx_produtos_similares_principal ON public.produtos_similares(produto_principal_id);
CREATE INDEX idx_produtos_similares_similar ON public.produtos_similares(produto_similar_id);

-- Prevent self-references
CREATE OR REPLACE FUNCTION public.prevent_self_similarity()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.produto_principal_id = NEW.produto_similar_id THEN
    RAISE EXCEPTION 'Um produto não pode ser similar a si mesmo';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_self_similarity_trigger
  BEFORE INSERT OR UPDATE ON public.produtos_similares
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_self_similarity();