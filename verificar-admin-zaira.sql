-- 🔍 VERIFICAÇÃO ESPECÍFICA: zaairaag43@gmail.com
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- PASSO 1: Buscar dados do usuário zaairaag43@gmail.com
SELECT 
  u.id as user_id,
  u.email,
  u.raw_user_meta_data,
  u.raw_user_meta_data->>'role' as role_metadata,
  u.created_at,
  u.updated_at
FROM auth.users u 
WHERE u.email = 'zaairaag43@gmail.com';

-- PASSO 2: Verificar perfil na tabela profiles
SELECT 
  p.user_id,
  p.role as role_profile,
  p.subscription_status,
  p.account_status,
  p.trial_expires_at,
  p.created_at,
  p.updated_at
FROM profiles p
JOIN auth.users u ON p.user_id = u.id
WHERE u.email = 'zaairaag43@gmail.com';

-- PASSO 3: Testar função is_admin
SELECT 
  u.email,
  u.id as user_id,
  public.is_admin(u.id) as is_admin_function_result
FROM auth.users u 
WHERE u.email = 'zaairaag43@gmail.com';

-- PASSO 4: Verificação completa combinada
SELECT 
  u.id,
  u.email,
  u.raw_user_meta_data->>'role' as role_metadata,
  p.role as role_profile,
  p.subscription_status,
  p.account_status,
  public.is_admin(u.id) as is_admin_result,
  CASE 
    WHEN public.is_admin(u.id) = true THEN '✅ É ADMIN'
    ELSE '❌ NÃO É ADMIN'
  END as status_admin
FROM auth.users u
LEFT JOIN profiles p ON p.user_id = u.id
WHERE u.email = 'zaairaag43@gmail.com';

-- PASSO 5: Se NÃO for admin, execute este comando para tornar admin:
/*
UPDATE auth.users 
SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin"}'::jsonb 
WHERE email = 'zaairaag43@gmail.com';

UPDATE profiles 
SET role = 'admin' 
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'zaairaag43@gmail.com');
*/

-- PASSO 6: Verificação final após tornar admin
/*
SELECT 
  u.email,
  u.raw_user_meta_data->>'role' as role_metadata,
  p.role as role_profile,
  public.is_admin(u.id) as is_admin_result,
  '✅ VERIFICAÇÃO FINAL' as status
FROM auth.users u
LEFT JOIN profiles p ON p.user_id = u.id
WHERE u.email = 'zaairaag43@gmail.com';
*/