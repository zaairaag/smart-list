-- Criar tabela de perfis de usuário
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  supermercados_preferidos TEXT[] DEFAULT '{}',
  categorias_frequentes TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de listas de compras
CREATE TABLE public.listas_compras (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL DEFAULT 'Minha Lista',
  descricao TEXT,
  total DECIMAL(10,2) DEFAULT 0,
  status TEXT DEFAULT 'ativa' CHECK (status IN ('ativa', 'concluida', 'arquivada')),
  data_compra TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de itens da lista
CREATE TABLE public.itens_lista (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lista_id UUID NOT NULL REFERENCES public.listas_compras(id) ON DELETE CASCADE,
  oferta_id TEXT NOT NULL, -- referência aos dados mock
  produto_nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  preco DECIMAL(10,2) NOT NULL,
  quantidade INTEGER NOT NULL DEFAULT 1,
  supermercado_id TEXT NOT NULL,
  supermercado_nome TEXT NOT NULL,
  concluido BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de produtos favoritos
CREATE TABLE public.produtos_favoritos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  produto_nome TEXT NOT NULL,
  categoria TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, produto_nome)
);

-- Criar tabela de histórico de compras
CREATE TABLE public.historico_compras (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lista_id UUID REFERENCES public.listas_compras(id),
  total_gasto DECIMAL(10,2) NOT NULL,
  total_economia DECIMAL(10,2) DEFAULT 0,
  supermercados_utilizados TEXT[] DEFAULT '{}',
  data_compra TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de notificações
CREATE TABLE public.notificacoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('oferta', 'validade', 'preco', 'lembrete')),
  titulo TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  lida BOOLEAN DEFAULT false,
  dados_extra JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar tabela de avaliações de produtos
CREATE TABLE public.avaliacoes_produtos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  produto_nome TEXT NOT NULL,
  supermercado_id TEXT NOT NULL,
  nota INTEGER NOT NULL CHECK (nota >= 1 AND nota <= 5),
  comentario TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, produto_nome, supermercado_id)
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listas_compras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itens_lista ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produtos_favoritos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_compras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avaliacoes_produtos ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Listas de compras policies
CREATE POLICY "Users can view their own lists" ON public.listas_compras
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own lists" ON public.listas_compras
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own lists" ON public.listas_compras
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own lists" ON public.listas_compras
  FOR DELETE USING (auth.uid() = user_id);

-- Itens lista policies
CREATE POLICY "Users can view items from their lists" ON public.itens_lista
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.listas_compras 
      WHERE id = lista_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create items in their lists" ON public.itens_lista
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listas_compras 
      WHERE id = lista_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update items in their lists" ON public.itens_lista
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.listas_compras 
      WHERE id = lista_id AND user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete items from their lists" ON public.itens_lista
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.listas_compras 
      WHERE id = lista_id AND user_id = auth.uid()
    )
  );

-- Produtos favoritos policies
CREATE POLICY "Users can view their own favorites" ON public.produtos_favoritos
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own favorites" ON public.produtos_favoritos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own favorites" ON public.produtos_favoritos
  FOR DELETE USING (auth.uid() = user_id);

-- Histórico de compras policies
CREATE POLICY "Users can view their own purchase history" ON public.historico_compras
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own purchase records" ON public.historico_compras
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Notificações policies
CREATE POLICY "Users can view their own notifications" ON public.notificacoes
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" ON public.notificacoes
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can create notifications" ON public.notificacoes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Avaliações policies
CREATE POLICY "Users can view all product reviews" ON public.avaliacoes_produtos
  FOR SELECT USING (true);

CREATE POLICY "Users can create their own reviews" ON public.avaliacoes_produtos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reviews" ON public.avaliacoes_produtos
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reviews" ON public.avaliacoes_produtos
  FOR DELETE USING (auth.uid() = user_id);

-- Create functions for updating timestamps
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

-- Function to create profile after user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notificacoes;