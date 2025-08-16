-- Create profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  display_name TEXT,
  avatar_url TEXT,
  supermercados_preferidos TEXT[] DEFAULT '{}',
  categorias_frequentes TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create profiles policies
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create listas_compras table
CREATE TABLE public.listas_compras (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  nome TEXT NOT NULL,
  descricao TEXT,
  data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  data_compra TIMESTAMP WITH TIME ZONE,
  concluida BOOLEAN DEFAULT false,
  total_estimado DECIMAL(10,2),
  total_gasto DECIMAL(10,2),
  total_economia DECIMAL(10,2),
  supermercados_utilizados TEXT[] DEFAULT '{}',
  compartilhada BOOLEAN DEFAULT false,
  codigo_compartilhamento TEXT UNIQUE,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on listas_compras
ALTER TABLE public.listas_compras ENABLE ROW LEVEL SECURITY;

-- Create listas_compras policies
CREATE POLICY "Users can view their own lists" ON public.listas_compras FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own lists" ON public.listas_compras FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own lists" ON public.listas_compras FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own lists" ON public.listas_compras FOR DELETE USING (auth.uid() = user_id);

-- Create itens_lista table
CREATE TABLE public.itens_lista (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lista_id UUID NOT NULL REFERENCES public.listas_compras(id) ON DELETE CASCADE,
  nome_produto TEXT NOT NULL,
  categoria TEXT,
  quantidade INTEGER DEFAULT 1,
  unidade TEXT DEFAULT 'un',
  preco_estimado DECIMAL(10,2),
  preco_pago DECIMAL(10,2),
  supermercado TEXT,
  comprado BOOLEAN DEFAULT false,
  observacoes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on itens_lista
ALTER TABLE public.itens_lista ENABLE ROW LEVEL SECURITY;

-- Create itens_lista policies
CREATE POLICY "Users can view items from their lists" ON public.itens_lista FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM public.listas_compras 
    WHERE id = itens_lista.lista_id AND user_id = auth.uid()
  )
);
CREATE POLICY "Users can insert items in their lists" ON public.itens_lista FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.listas_compras 
    WHERE id = itens_lista.lista_id AND user_id = auth.uid()
  )
);
CREATE POLICY "Users can update items in their lists" ON public.itens_lista FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM public.listas_compras 
    WHERE id = itens_lista.lista_id AND user_id = auth.uid()
  )
);
CREATE POLICY "Users can delete items from their lists" ON public.itens_lista FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.listas_compras 
    WHERE id = itens_lista.lista_id AND user_id = auth.uid()
  )
);

-- Create produtos_favoritos table
CREATE TABLE public.produtos_favoritos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  nome_produto TEXT NOT NULL,
  categoria TEXT,
  supermercado_preferido TEXT,
  preco_referencia DECIMAL(10,2),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, nome_produto)
);

-- Enable RLS on produtos_favoritos
ALTER TABLE public.produtos_favoritos ENABLE ROW LEVEL SECURITY;

-- Create produtos_favoritos policies
CREATE POLICY "Users can view their favorite products" ON public.produtos_favoritos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their favorite products" ON public.produtos_favoritos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their favorite products" ON public.produtos_favoritos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their favorite products" ON public.produtos_favoritos FOR DELETE USING (auth.uid() = user_id);

-- Create historico_compras table
CREATE TABLE public.historico_compras (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  lista_id UUID NOT NULL REFERENCES public.listas_compras(id) ON DELETE CASCADE,
  data_compra TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  total_gasto DECIMAL(10,2),
  total_economia DECIMAL(10,2),
  supermercados_utilizados TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on historico_compras
ALTER TABLE public.historico_compras ENABLE ROW LEVEL SECURITY;

-- Create historico_compras policies
CREATE POLICY "Users can view their purchase history" ON public.historico_compras FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their purchase history" ON public.historico_compras FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create notificacoes table
CREATE TABLE public.notificacoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('oferta', 'validade', 'preco', 'lembrete')),
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  lida BOOLEAN DEFAULT false,
  dados_extra JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on notificacoes
ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;

-- Create notificacoes policies
CREATE POLICY "Users can view their notifications" ON public.notificacoes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their notifications" ON public.notificacoes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their notifications" ON public.notificacoes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their notifications" ON public.notificacoes FOR DELETE USING (auth.uid() = user_id);

-- Create avaliacoes_produtos table
CREATE TABLE public.avaliacoes_produtos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  nome_produto TEXT NOT NULL,
  supermercado TEXT NOT NULL,
  avaliacao INTEGER CHECK (avaliacao >= 1 AND avaliacao <= 5),
  comentario TEXT,
  preco_pago DECIMAL(10,2),
  data_compra TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, nome_produto, supermercado)
);

-- Enable RLS on avaliacoes_produtos
ALTER TABLE public.avaliacoes_produtos ENABLE ROW LEVEL SECURITY;

-- Create avaliacoes_produtos policies
CREATE POLICY "Users can view their product reviews" ON public.avaliacoes_produtos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their product reviews" ON public.avaliacoes_produtos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their product reviews" ON public.avaliacoes_produtos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their product reviews" ON public.avaliacoes_produtos FOR DELETE USING (auth.uid() = user_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_listas_compras_updated_at
  BEFORE UPDATE ON public.listas_compras
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_itens_lista_updated_at
  BEFORE UPDATE ON public.itens_lista
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (new.id, COALESCE(new.raw_user_meta_data->>'display_name', new.email));
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for automatic profile creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();