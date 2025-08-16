-- ========================================
-- ADIÇÃO DE FUNCIONALIDADES FALTANTES
-- Data: 2025-08-08
-- Descrição: Adiciona campos e funcionalidades que estão faltando
-- ========================================

-- FUNCIONALIDADE 1: Sistema de roles para usuários
-- Adicionar campo role na tabela profiles se não existir

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'role'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin', 'moderator'));
        
        -- Criar índice para performance
        CREATE INDEX idx_profiles_role ON public.profiles(role);
    END IF;
END $$;

-- FUNCIONALIDADE 2: Campos de estatísticas no perfil do usuário
-- Adicionar campos para tracking de uso

DO $$
BEGIN
    -- Total de economia acumulada
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'total_economia_acumulada'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN total_economia_acumulada NUMERIC DEFAULT 0;
    END IF;
    
    -- Número total de listas criadas
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'total_listas_criadas'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN total_listas_criadas INTEGER DEFAULT 0;
    END IF;
    
    -- Data do último acesso
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'ultimo_acesso'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN ultimo_acesso TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
    
    -- Preferências do usuário
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' AND column_name = 'preferencias'
    ) THEN
        ALTER TABLE public.profiles 
        ADD COLUMN preferencias JSONB DEFAULT '{}';
    END IF;
END $$;

-- FUNCIONALIDADE 3: Sistema de tags para produtos
-- Criar tabela de tags se não existir

CREATE TABLE IF NOT EXISTS public.produto_tags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  produto_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
  tag TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(produto_id, tag)
);

-- Habilitar RLS para produto_tags
ALTER TABLE public.produto_tags ENABLE ROW LEVEL SECURITY;

-- Política para visualizar tags (todos podem ver)
CREATE POLICY "Anyone can view product tags" 
ON public.produto_tags 
FOR SELECT 
TO authenticated 
USING (true);

-- Política para admins gerenciarem tags
CREATE POLICY "Admins can manage product tags" 
ON public.produto_tags 
FOR ALL 
TO authenticated 
USING (
  (auth.jwt() ->> 'role' = 'admin') OR
  (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
)
WITH CHECK (
  (auth.jwt() ->> 'role' = 'admin') OR
  (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
);

-- FUNCIONALIDADE 4: Sistema de cupons/promoções
-- Criar tabela de cupons se não existir

CREATE TABLE IF NOT EXISTS public.cupons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  codigo TEXT NOT NULL UNIQUE,
  descricao TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('percentual', 'valor_fixo', 'frete_gratis')),
  valor NUMERIC NOT NULL,
  valor_minimo_compra NUMERIC DEFAULT 0,
  data_inicio TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  data_fim TIMESTAMP WITH TIME ZONE NOT NULL,
  limite_uso INTEGER,
  usos_atual INTEGER DEFAULT 0,
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS para cupons
ALTER TABLE public.cupons ENABLE ROW LEVEL SECURITY;

-- Política para usuários visualizarem cupons ativos
CREATE POLICY "Users can view active coupons" 
ON public.cupons 
FOR SELECT 
TO authenticated 
USING (
  ativo = true AND 
  data_inicio <= NOW() AND 
  data_fim > NOW() AND
  (limite_uso IS NULL OR usos_atual < limite_uso)
);

-- Política para admins gerenciarem cupons
CREATE POLICY "Admins can manage coupons" 
ON public.cupons 
FOR ALL 
TO authenticated 
USING (
  (auth.jwt() ->> 'role' = 'admin') OR
  (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
)
WITH CHECK (
  (auth.jwt() ->> 'role' = 'admin') OR
  (auth.jwt() -> 'user_metadata' ->> 'role' = 'admin')
);

-- FUNCIONALIDADE 5: Histórico de uso de cupons
-- Criar tabela de uso de cupons

CREATE TABLE IF NOT EXISTS public.cupons_utilizados (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cupom_id UUID NOT NULL REFERENCES public.cupons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lista_id UUID REFERENCES public.listas_compras(id) ON DELETE SET NULL,
  valor_desconto NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(cupom_id, user_id, lista_id)
);

-- Habilitar RLS para cupons utilizados
ALTER TABLE public.cupons_utilizados ENABLE ROW LEVEL SECURITY;

-- Política para usuários visualizarem seus próprios cupons utilizados
CREATE POLICY "Users can view their own used coupons" 
ON public.cupons_utilizados 
FOR SELECT 
USING (auth.uid() = user_id);

-- FUNCIONALIDADE 6: Sistema de avaliação de supermercados
-- Adicionar campos de avaliação na tabela supermercados

DO $$
BEGIN
    -- Avaliação média
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'supermercados' AND column_name = 'avaliacao_media'
    ) THEN
        ALTER TABLE public.supermercados 
        ADD COLUMN avaliacao_media NUMERIC DEFAULT 0 CHECK (avaliacao_media >= 0 AND avaliacao_media <= 5);
    END IF;
    
    -- Total de avaliações
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'supermercados' AND column_name = 'total_avaliacoes'
    ) THEN
        ALTER TABLE public.supermercados 
        ADD COLUMN total_avaliacoes INTEGER DEFAULT 0;
    END IF;
END $$;

-- Criar tabela de avaliações de supermercados
CREATE TABLE IF NOT EXISTS public.avaliacoes_supermercados (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  supermercado_id UUID NOT NULL REFERENCES public.supermercados(id) ON DELETE CASCADE,
  avaliacao INTEGER NOT NULL CHECK (avaliacao >= 1 AND avaliacao <= 5),
  comentario TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, supermercado_id)
);

-- Habilitar RLS para avaliações de supermercados
ALTER TABLE public.avaliacoes_supermercados ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para avaliações de supermercados
CREATE POLICY "Users can view all supermarket reviews" 
ON public.avaliacoes_supermercados 
FOR SELECT 
TO authenticated 
USING (true);

CREATE POLICY "Users can create their own supermarket reviews" 
ON public.avaliacoes_supermercados 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own supermarket reviews" 
ON public.avaliacoes_supermercados 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own supermarket reviews" 
ON public.avaliacoes_supermercados 
FOR DELETE 
USING (auth.uid() = user_id);

-- FUNCIONALIDADE 7: Sistema de metas de economia
-- Criar tabela de metas

CREATE TABLE IF NOT EXISTS public.metas_economia (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descricao TEXT,
  valor_meta NUMERIC NOT NULL,
  valor_atual NUMERIC DEFAULT 0,
  data_inicio TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  data_fim TIMESTAMP WITH TIME ZONE NOT NULL,
  ativa BOOLEAN DEFAULT true,
  concluida BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS para metas
ALTER TABLE public.metas_economia ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para metas
CREATE POLICY "Users can manage their own savings goals" 
ON public.metas_economia 
FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- FUNCIONALIDADE 8: Função para atualizar avaliação média dos supermercados
CREATE OR REPLACE FUNCTION public.update_supermercado_rating()
RETURNS TRIGGER AS $$
BEGIN
  -- Atualizar avaliação média e total de avaliações
  UPDATE public.supermercados 
  SET 
    avaliacao_media = (
      SELECT ROUND(AVG(avaliacao)::numeric, 2)
      FROM public.avaliacoes_supermercados 
      WHERE supermercado_id = COALESCE(NEW.supermercado_id, OLD.supermercado_id)
    ),
    total_avaliacoes = (
      SELECT COUNT(*)
      FROM public.avaliacoes_supermercados 
      WHERE supermercado_id = COALESCE(NEW.supermercado_id, OLD.supermercado_id)
    ),
    updated_at = NOW()
  WHERE id = COALESCE(NEW.supermercado_id, OLD.supermercado_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Criar triggers para atualizar avaliação automaticamente
DROP TRIGGER IF EXISTS trigger_update_supermercado_rating_insert ON public.avaliacoes_supermercados;
DROP TRIGGER IF EXISTS trigger_update_supermercado_rating_update ON public.avaliacoes_supermercados;
DROP TRIGGER IF EXISTS trigger_update_supermercado_rating_delete ON public.avaliacoes_supermercados;

CREATE TRIGGER trigger_update_supermercado_rating_insert
  AFTER INSERT ON public.avaliacoes_supermercados
  FOR EACH ROW EXECUTE FUNCTION public.update_supermercado_rating();

CREATE TRIGGER trigger_update_supermercado_rating_update
  AFTER UPDATE ON public.avaliacoes_supermercados
  FOR EACH ROW EXECUTE FUNCTION public.update_supermercado_rating();

CREATE TRIGGER trigger_update_supermercado_rating_delete
  AFTER DELETE ON public.avaliacoes_supermercados
  FOR EACH ROW EXECUTE FUNCTION public.update_supermercado_rating();

-- FUNCIONALIDADE 9: Função para atualizar estatísticas do usuário
CREATE OR REPLACE FUNCTION public.update_user_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Atualizar estatísticas do usuário quando uma lista é criada/atualizada
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles 
    SET 
      total_listas_criadas = total_listas_criadas + 1,
      updated_at = NOW()
    WHERE user_id = NEW.user_id;
  END IF;
  
  -- Atualizar economia acumulada quando uma lista é concluída
  IF TG_OP = 'UPDATE' AND NEW.concluida = true AND OLD.concluida = false THEN
    UPDATE public.profiles 
    SET 
      total_economia_acumulada = total_economia_acumulada + COALESCE(NEW.total_economia, 0),
      updated_at = NOW()
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Criar trigger para atualizar estatísticas do usuário
DROP TRIGGER IF EXISTS trigger_update_user_stats ON public.listas_compras;
CREATE TRIGGER trigger_update_user_stats
  AFTER INSERT OR UPDATE ON public.listas_compras
  FOR EACH ROW EXECUTE FUNCTION public.update_user_stats();

-- FUNCIONALIDADE 10: Índices para performance das novas funcionalidades
CREATE INDEX IF NOT EXISTS idx_produto_tags_produto_id ON public.produto_tags(produto_id);
CREATE INDEX IF NOT EXISTS idx_produto_tags_tag ON public.produto_tags(tag);

CREATE INDEX IF NOT EXISTS idx_cupons_codigo ON public.cupons(codigo);
CREATE INDEX IF NOT EXISTS idx_cupons_ativo_datas ON public.cupons(ativo, data_inicio, data_fim) WHERE ativo = true;

CREATE INDEX IF NOT EXISTS idx_cupons_utilizados_user_id ON public.cupons_utilizados(user_id);
CREATE INDEX IF NOT EXISTS idx_cupons_utilizados_cupom_id ON public.cupons_utilizados(cupom_id);

CREATE INDEX IF NOT EXISTS idx_avaliacoes_supermercados_supermercado_id ON public.avaliacoes_supermercados(supermercado_id);
CREATE INDEX IF NOT EXISTS idx_avaliacoes_supermercados_user_id ON public.avaliacoes_supermercados(user_id);

CREATE INDEX IF NOT EXISTS idx_metas_economia_user_id ON public.metas_economia(user_id);
CREATE INDEX IF NOT EXISTS idx_metas_economia_ativa ON public.metas_economia(ativa) WHERE ativa = true;

-- Triggers para updated_at nas novas tabelas
CREATE TRIGGER update_cupons_updated_at
  BEFORE UPDATE ON public.cupons
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_avaliacoes_supermercados_updated_at
  BEFORE UPDATE ON public.avaliacoes_supermercados
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_metas_economia_updated_at
  BEFORE UPDATE ON public.metas_economia
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- FINALIZAÇÃO: Comentário da migração
COMMENT ON MIGRATION IS 'Adição de funcionalidades faltantes: roles, estatísticas, cupons, avaliações e metas - 2025-08-08';
