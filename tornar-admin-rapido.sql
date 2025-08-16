-- 🚀 SCRIPT RÁPIDO: Tornar-se Admin
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- PASSO 1: Primeiro, vamos ver seu User ID atual
-- Copie e cole este comando no SQL Editor:
SELECT 
  id as user_id,
  email,
  raw_user_meta_data
FROM auth.users 
WHERE email LIKE '%@gmail.com%'  -- Ajuste conforme seu email
ORDER BY created_at DESC
LIMIT 5;

-- PASSO 2: Copie o User ID do resultado acima e substitua abaixo
-- Substitua 'SEU_USER_ID_AQUI' pelo ID que você copiou:

-- TORNAR ADMIN (substitua o ID):
UPDATE auth.users 
SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin"}'::jsonb 
WHERE id = 'SEU_USER_ID_AQUI';

-- Atualizar perfil também:
UPDATE profiles 
SET role = 'admin' 
WHERE user_id = 'SEU_USER_ID_AQUI';

-- PASSO 3: Verificar se funcionou
SELECT 
  u.id,
  u.email,
  u.raw_user_meta_data->>'role' as role_metadata,
  p.role as role_profile
FROM auth.users u
LEFT JOIN profiles p ON p.user_id = u.id
WHERE u.id = 'SEU_USER_ID_AQUI';

-- ✅ Se aparecer role = 'admin' em ambas as colunas, está pronto!
-- Agora você pode criar planos sem erro de RLS.

-- 🔄 Depois de executar, faça logout e login novamente na aplicação
-- para que as permissões sejam atualizadas.