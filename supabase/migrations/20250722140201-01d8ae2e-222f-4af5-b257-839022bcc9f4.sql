
-- Add fields for product similarity grouping
ALTER TABLE public.produtos 
ADD COLUMN grupo_comparacao TEXT,
ADD COLUMN permite_comparacao BOOLEAN DEFAULT true;

-- Create index for better performance on grupo_comparacao queries
CREATE INDEX idx_produtos_grupo_comparacao ON public.produtos (grupo_comparacao) 
WHERE grupo_comparacao IS NOT NULL;

-- Add comments for documentation
COMMENT ON COLUMN public.produtos.grupo_comparacao IS 'Identifier for grouping similar products for comparison (e.g., "feijao_carioca_1kg")';
COMMENT ON COLUMN public.produtos.permite_comparacao IS 'Whether this product can be compared with similar products';
