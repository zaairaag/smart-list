-- 🔧 SOLUÇÃO: Tornar zaairaag43@gmail.com admin
-- Execute este SQL no Supabase Dashboard > SQL Editor

-- PASSO 1: Verificar situação atual
SELECT 
  u.id as user_id,
  u.email,
  u.raw_user_meta_data->>'role' as role_metadata,
  p.role as role_profile,
  public.is_admin(u.id) as is_admin_result,
  CASE 
    WHEN public.is_admin(u.id) = true THEN '✅ É ADMIN'
    ELSE '❌ NÃO É ADMIN - PRECISA CORRIGIR'
  END as status
FROM auth.users u
LEFT JOIN profiles p ON p.user_id = u.id
WHERE u.email = 'zaairaag43@gmail.com';

-- PASSO 2: CORRIGIR - Atualizar raw_user_meta_data para incluir role admin
UPDATE auth.users 
SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin"}'::jsonb 
WHERE email = 'zaairaag43@gmail.com';

-- PASSO 3: Garantir que o perfil também está como admin
UPDATE profiles 
SET role = 'admin' 
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'zaairaag43@gmail.com');

-- PASSO 4: Verificação final - deve mostrar ✅ É ADMIN
SELECT 
  u.email,
  u.raw_user_meta_data->>'role' as role_metadata,
  p.role as role_profile,
  public.is_admin(u.id) as is_admin_result,
  CASE 
    WHEN public.is_admin(u.id) = true THEN '✅ AGORA É ADMIN!'
    ELSE '❌ AINDA NÃO É ADMIN'
  END as status_final
FROM auth.users u
LEFT JOIN profiles p ON p.user_id = u.id
WHERE u.email = 'zaairaag43@gmail.com';

-- 📝 EXPLICAÇÃO DO PROBLEMA:
-- A função is_admin() verifica se raw_user_meta_data->>'role' = 'admin'
-- Você tinha role = 'admin' apenas na tabela profiles
-- Mas não tinha no raw_user_meta_data da tabela auth.users
-- Este script corrige ambos os locais

-- 🔄 PRÓXIMOS PASSOS:
-- 1. Execute este script no Supabase SQL Editor
-- 2. Faça logout e login novamente na aplicação
-- 3. Execute o diagnóstico novamente
-- 4. Agora deve mostrar "É Admin: Sim"
-- 5. Teste criar um plano - deve funcionar!