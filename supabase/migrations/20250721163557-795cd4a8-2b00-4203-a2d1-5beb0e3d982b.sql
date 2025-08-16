-- Criar bucket para imagens de produtos/ofertas
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('ofertas-images', 'ofertas-images', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']);

-- Criar políticas para o bucket
CREATE POLICY "Admins can upload offer images"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'ofertas-images' AND auth.role() = 'authenticated');

CREATE POLICY "Anyone can view offer images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'ofertas-images');

CREATE POLICY "Admins can update offer images"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'ofertas-images' AND auth.role() = 'authenticated');

CREATE POLICY "Admins can delete offer images"
ON storage.objects
FOR DELETE
USING (bucket_id = 'ofertas-images' AND auth.role() = 'authenticated');

-- Adicionar campo de imagem na tabela ofertas
ALTER TABLE public.ofertas ADD COLUMN imagem_url TEXT;

-- Comentar a coluna para documentação
COMMENT ON COLUMN public.ofertas.imagem_url IS 'URL da imagem do produto/oferta armazenada no storage bucket ofertas-images';