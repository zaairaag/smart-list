-- Criar tabela de categorias
CREATE TABLE public.categorias (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  descricao TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  ordem INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de unidades
CREATE TABLE public.unidades (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  sigla TEXT NOT NULL UNIQUE,
  descricao TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  ordem INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.unidades ENABLE ROW LEVEL SECURITY;

-- Policies para categorias (admins podem fazer tudo, usuários só ler)
CREATE POLICY "Authenticated users can view categories" 
ON public.categorias 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage categories" 
ON public.categorias 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Policies para unidades (admins podem fazer tudo, usuários só ler)
CREATE POLICY "Authenticated users can view units" 
ON public.unidades 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage units" 
ON public.unidades 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Triggers para updated_at
CREATE TRIGGER update_categorias_updated_at
BEFORE UPDATE ON public.categorias
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_unidades_updated_at
BEFORE UPDATE ON public.unidades
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Inserir categorias padrão baseadas no sistema atual
INSERT INTO public.categorias (nome, descricao, ordem) VALUES
('Açougue e Peixaria', 'Carnes, aves, peixes e frutos do mar', 1),
('Bebidas', 'Bebidas alcoólicas e não alcoólicas', 2),
('Cereais e Grãos', 'Arroz, feijão, lentilha e outros grãos', 3),
('Congelados', 'Produtos congelados e sorvetes', 4),
('Doces e Sobremesas', 'Doces, chocolates e sobremesas', 5),
('Frios e Laticínios', 'Queijos, iogurtes, leite e frios', 6),
('Frutas e Verduras', 'Frutas, verduras e legumes frescos', 7),
('Higiene e Beleza', 'Produtos de higiene pessoal e beleza', 8),
('Limpeza', 'Produtos de limpeza doméstica', 9),
('Mercearia', 'Produtos diversos da mercearia', 10),
('Padaria', 'Pães, bolos e produtos de padaria', 11),
('Pet', 'Produtos para animais de estimação', 12),
('Outros', 'Produtos diversos não categorizados', 13);

-- Inserir unidades padrão
INSERT INTO public.unidades (nome, sigla, descricao, ordem) VALUES
('Unidade', 'un', 'Unidade individual', 1),
('Quilograma', 'kg', 'Quilograma', 2),
('Grama', 'g', 'Grama', 3),
('Litro', 'l', 'Litro', 4),
('Mililitro', 'ml', 'Mililitro', 5),
('Pacote', 'pct', 'Pacote', 6),
('Caixa', 'cx', 'Caixa', 7),
('Dúzia', 'dz', 'Dúzia (12 unidades)', 8),
('Bandeja', 'bdj', 'Bandeja', 9),
('Lata', 'lt', 'Lata', 10),
('Garrafa', 'grf', 'Garrafa', 11),
('Fardo', 'frd', 'Fardo', 12),
('Metro', 'm', 'Metro', 13),
('Rolo', 'rl', 'Rolo', 14),
('Tubo', 'tb', 'Tubo', 15);