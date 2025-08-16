
-- Adicionar campos de dados pessoais na tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN cpf TEXT,
ADD COLUMN whatsapp TEXT,
ADD COLUMN telefone TEXT,
ADD COLUMN endereco_completo JSONB,
ADD COLUMN dados_fiscais_completos BOOLEAN DEFAULT false;

-- Criar índice único para CPF (quando preenchido)
CREATE UNIQUE INDEX idx_profiles_cpf_unique 
ON public.profiles (cpf) 
WHERE cpf IS NOT NULL AND cpf != '';

-- Função para validar CPF
CREATE OR REPLACE FUNCTION public.validate_cpf(cpf_input TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  cpf TEXT;
  sum1 INTEGER := 0;
  sum2 INTEGER := 0;
  digit1 INTEGER;
  digit2 INTEGER;
  i INTEGER;
BEGIN
  -- Remove caracteres não numéricos
  cpf := regexp_replace(cpf_input, '[^0-9]', '', 'g');
  
  -- Verifica se tem 11 dígitos
  IF length(cpf) != 11 THEN
    RETURN FALSE;
  END IF;
  
  -- Verifica sequências inválidas
  IF cpf IN ('00000000000', '11111111111', '22222222222', '33333333333', 
             '44444444444', '55555555555', '66666666666', '77777777777',
             '88888888888', '99999999999') THEN
    RETURN FALSE;
  END IF;
  
  -- Calcula primeiro dígito verificador
  FOR i IN 1..9 LOOP
    sum1 := sum1 + (substring(cpf, i, 1)::INTEGER * (11 - i));
  END LOOP;
  
  digit1 := 11 - (sum1 % 11);
  IF digit1 >= 10 THEN
    digit1 := 0;
  END IF;
  
  -- Calcula segundo dígito verificador
  FOR i IN 1..10 LOOP
    sum2 := sum2 + (substring(cpf, i, 1)::INTEGER * (12 - i));
  END LOOP;
  
  digit2 := 11 - (sum2 % 11);
  IF digit2 >= 10 THEN
    digit2 := 0;
  END IF;
  
  -- Verifica se os dígitos calculados conferem
  RETURN (digit1 = substring(cpf, 10, 1)::INTEGER AND 
          digit2 = substring(cpf, 11, 1)::INTEGER);
END;
$$;

-- Trigger para validar CPF antes de inserir/atualizar
CREATE OR REPLACE FUNCTION public.validate_profile_data()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Validar CPF se fornecido
  IF NEW.cpf IS NOT NULL AND NEW.cpf != '' THEN
    IF NOT public.validate_cpf(NEW.cpf) THEN
      RAISE EXCEPTION 'CPF inválido: %', NEW.cpf;
    END IF;
    -- Remover formatação do CPF para armazenamento
    NEW.cpf := regexp_replace(NEW.cpf, '[^0-9]', '', 'g');
  END IF;
  
  -- Validar WhatsApp (formato básico)
  IF NEW.whatsapp IS NOT NULL AND NEW.whatsapp != '' THEN
    -- Remove tudo exceto números
    NEW.whatsapp := regexp_replace(NEW.whatsapp, '[^0-9]', '', 'g');
    -- Verifica se tem pelo menos 10 dígitos (DDD + número)
    IF length(NEW.whatsapp) < 10 OR length(NEW.whatsapp) > 11 THEN
      RAISE EXCEPTION 'WhatsApp deve ter 10 ou 11 dígitos';
    END IF;
  END IF;
  
  -- Marcar dados fiscais como completos se CPF estiver preenchido
  IF NEW.cpf IS NOT NULL AND NEW.cpf != '' THEN
    NEW.dados_fiscais_completos := true;
  ELSE
    NEW.dados_fiscais_completos := false;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Criar trigger
DROP TRIGGER IF EXISTS validate_profile_data_trigger ON public.profiles;
CREATE TRIGGER validate_profile_data_trigger
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.validate_profile_data();
