-- Create supermercados table
CREATE TABLE public.supermercados (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL,
  endereco text,
  cidade text,
  logo_url text,
  horario_abertura time,
  horario_fechamento time,
  telefone text,
  website text,
  ativo boolean NOT NULL DEFAULT true,
  latitude numeric,
  longitude numeric,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create produtos table
CREATE TABLE public.produtos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL,
  categoria text NOT NULL,
  subcategoria text,
  unidade text NOT NULL DEFAULT 'un',
  codigo_barras text,
  marca text,
  descricao text,
  imagem_url text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create ofertas table
CREATE TABLE public.ofertas (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  produto_id uuid NOT NULL,
  supermercado_id uuid NOT NULL,
  preco_original numeric NOT NULL,
  preco_oferta numeric NOT NULL,
  desconto_percentual numeric GENERATED ALWAYS AS (
    CASE 
      WHEN preco_original > 0 THEN 
        ROUND(((preco_original - preco_oferta) / preco_original * 100)::numeric, 2)
      ELSE 0 
    END
  ) STORED,
  data_inicio timestamp with time zone NOT NULL DEFAULT now(),
  data_fim timestamp with time zone,
  destaque boolean DEFAULT false,
  quantidade_disponivel integer,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (produto_id) REFERENCES public.produtos(id) ON DELETE CASCADE,
  FOREIGN KEY (supermercado_id) REFERENCES public.supermercados(id) ON DELETE CASCADE
);

-- Enable RLS
ALTER TABLE public.supermercados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ofertas ENABLE ROW LEVEL SECURITY;

-- Create policies for supermercados (public read, admin write)
CREATE POLICY "Anyone can view active supermarkets" 
ON public.supermercados 
FOR SELECT 
USING (ativo = true);

-- Create policies for produtos (public read)
CREATE POLICY "Anyone can view active products" 
ON public.produtos 
FOR SELECT 
USING (ativo = true);

-- Create policies for ofertas (public read)
CREATE POLICY "Anyone can view active offers" 
ON public.ofertas 
FOR SELECT 
USING (ativo = true AND data_fim > now());

-- Create triggers for updated_at
CREATE TRIGGER update_supermercados_updated_at
  BEFORE UPDATE ON public.supermercados
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_produtos_updated_at
  BEFORE UPDATE ON public.produtos
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ofertas_updated_at
  BEFORE UPDATE ON public.ofertas
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample supermarkets
INSERT INTO public.supermercados (nome, endereco, cidade, horario_abertura, horario_fechamento, telefone) VALUES
('Continente', 'Av. da República, 123', 'Lisboa', '08:00:00', '22:00:00', '210123456'),
('Pingo Doce', 'Rua das Flores, 45', 'Porto', '08:00:00', '21:00:00', '220234567'),
('Lidl', 'Estrada Nacional, 67', 'Braga', '08:00:00', '21:00:00', '253345678'),
('Auchan', 'Centro Comercial Alegro', 'Setúbal', '09:00:00', '22:00:00', '265456789'),
('Intermarché', 'Av. Central, 89', 'Coimbra', '08:30:00', '21:30:00', '239567890');

-- Insert sample products
INSERT INTO public.produtos (nome, categoria, subcategoria, unidade, marca) VALUES
('Leite Meio Gordo', 'Laticínios', 'Leite', 'L', 'Mimosa'),
('Pão de Forma', 'Padaria', 'Pão', 'un', 'Bimbo'),
('Peito de Frango', 'Carnes', 'Aves', 'kg', 'Sadia'),
('Maçã Royal Gala', 'Frutas', 'Frutas Frescas', 'kg', 'Quinta da Fonte'),
('Arroz Carolino', 'Mercearia', 'Cereais', 'kg', 'Cigala'),
('Azeite Virgem Extra', 'Mercearia', 'Óleos', 'L', 'Gallo'),
('Iogurte Natural', 'Laticínios', 'Iogurtes', 'pack', 'Danone'),
('Detergente Roupa', 'Limpeza', 'Detergentes', 'L', 'Skip'),
('Tomate Cherry', 'Legumes', 'Tomates', 'kg', 'Horta do Campo'),
('Água Mineral', 'Bebidas', 'Água', 'pack', 'Luso');

-- Insert sample offers
INSERT INTO public.ofertas (produto_id, supermercado_id, preco_original, preco_oferta, data_fim) 
SELECT 
  p.id,
  s.id,
  (RANDOM() * 5 + 1)::numeric(10,2) as preco_original,
  (RANDOM() * 3 + 0.5)::numeric(10,2) as preco_oferta,
  now() + interval '7 days'
FROM produtos p
CROSS JOIN supermercados s
WHERE RANDOM() < 0.3
LIMIT 50;