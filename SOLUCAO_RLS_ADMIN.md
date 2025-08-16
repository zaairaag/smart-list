# 🚨 SOLUÇÃO: Erro de RLS ao Criar Planos

## ❌ **PROBLEMA**
```
new row violates row-level security policy for table "subscription_plans"
```

## 🔍 **CAUSA**
As políticas RLS (Row Level Security) da tabela `subscription_plans` exigem que você seja **admin** para criar novos planos.

## ✅ **SOLUÇÕES** (3 opções)

---

### 🎯 **OPÇÃO 1: Script SQL Rápido (MAIS FÁCIL)**

#### **📁 Use o arquivo: `tornar-admin-rapido.sql`**
1. Abra o arquivo `tornar-admin-rapido.sql` que foi criado
2. Siga as instruções passo a passo no arquivo
3. Execute no Supabase Dashboard > SQL Editor

#### **🔗 Link direto do Supabase:**
https://supabase.com/dashboard/project/keptdcczjdagiivizncx/sql

---

### 🎯 **OPÇÃO 2: Usar Ferramenta de Debug**

1. **Abra a aplicação**: http://localhost:8082/
2. **Faça login** com sua conta Google
3. **Abra a ferramenta de debug** no canto inferior direito
4. **Clique em "Executar Diagnóstico"** para ver seu status
5. **Clique em "Tornar Admin"** se disponível
6. **Teste a criação** com "Testar Criação de Plano"

---

### 🎯 **OPÇÃO 3: Manual (Avançado)**

#### **Passo 1: Verificar seu User ID**
1. Abra o site: http://localhost:8082/
2. Faça login com Google
3. Abra o Console do navegador (F12)
4. Digite:
```javascript
// Verificar se está logado
const { data: { user } } = await window.supabase.auth.getUser();
console.log('User ID:', user?.id);
console.log('Email:', user?.email);
```

#### **Passo 2: Executar SQL no Supabase**
1. Acesse: https://supabase.com/dashboard/project/keptdcczjdagiivizncx
2. Vá em **SQL Editor**
3. Execute este comando (substitua `SEU_USER_ID`):

```sql
-- Substitua 'SEU_USER_ID' pelo ID que você copiou
UPDATE auth.users 
SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin"}'::jsonb 
WHERE id = 'SEU_USER_ID';

-- Também atualizar o perfil
UPDATE profiles 
SET role = 'admin' 
WHERE user_id = 'SEU_USER_ID';
```

#### **Passo 3: Verificar**
```javascript
// No console do navegador
const { data } = await window.supabase.rpc('is_admin', { user_uuid: user.id });
console.log('É admin?', data);
```

---

### 🎯 **OPÇÃO 2: Usar Função Admin (TEMPORÁRIO)**

Se você já é admin mas ainda dá erro, use a função específica:

```javascript
// No console do navegador
const { data, error } = await window.supabase.rpc('admin_create_subscription_plan', {
  p_name: 'Plano Premium',
  p_description: 'Acesso completo às funcionalidades',
  p_price: 29.90,
  p_duration_months: 1,
  p_features: ['Listas ilimitadas', 'Comparação de preços', 'Histórico completo'],
  p_is_popular: true,
  p_position: 1,
  p_active: true
});

if (error) {
  console.error('Erro:', error);
} else {
  console.log('Plano criado:', data);
}
```

---

### 🎯 **OPÇÃO 3: Desabilitar RLS Temporariamente**

⚠️ **CUIDADO**: Só use em desenvolvimento!

```sql
-- No SQL Editor do Supabase
ALTER TABLE public.subscription_plans DISABLE ROW LEVEL SECURITY;

-- Criar seus planos...

-- Depois reabilitar
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
```

---

## 🧪 **TESTE RÁPIDO**

Para testar se você tem permissões:

```javascript
// No console do navegador (F12)
const testPlan = {
  name: 'Teste',
  description: 'Plano de teste',
  price: 9.99,
  duration_months: 1,
  features: ['teste'],
  active: false,
  position: 999
};

const { data, error } = await window.supabase
  .from('subscription_plans')
  .insert(testPlan)
  .select()
  .single();

if (error) {
  console.error('❌ Erro:', error.message);
} else {
  console.log('✅ Sucesso! Plano criado:', data.id);
  
  // Limpar teste
  await window.supabase
    .from('subscription_plans')
    .delete()
    .eq('id', data.id);
  
  console.log('🧹 Plano de teste removido');
}
```

---

## 🔧 **DIAGNÓSTICO COMPLETO**

Se ainda não funcionar, execute este diagnóstico:

```javascript
// Diagnóstico completo
const { data: { user } } = await window.supabase.auth.getUser();

if (!user) {
  console.log('❌ Não está logado');
} else {
  console.log('👤 Usuário:', user.email);
  console.log('🔑 ID:', user.id);
  console.log('📋 Metadados:', user.user_metadata);
  console.log('📋 Raw:', user.raw_user_meta_data);
  
  // Verificar se é admin
  const { data: isAdmin } = await window.supabase.rpc('is_admin', { user_uuid: user.id });
  console.log('🛡️ É admin?', isAdmin);
  
  // Verificar perfil
  const { data: profile } = await window.supabase
    .from('profiles')
    .select('role, subscription_status, account_status')
    .eq('user_id', user.id)
    .single();
  
  console.log('👤 Perfil:', profile);
  
  // Contar planos existentes
  const { data: plans, count } = await window.supabase
    .from('subscription_plans')
    .select('id', { count: 'exact' });
  
  console.log('📊 Planos existentes:', count);
}
```

---

## 📞 **PRECISA DE AJUDA?**

**Me envie o resultado do diagnóstico completo** e eu te ajudo a resolver!

### **Informações importantes:**
1. Seu User ID
2. Se você é admin (true/false)
3. Quantos planos já existem
4. A mensagem de erro exata

---

## ✅ **CHECKLIST**

- [ ] Executei o diagnóstico completo
- [ ] Verifiquei se sou admin
- [ ] Tentei criar um plano de teste
- [ ] Se deu erro, executei a OPÇÃO 1
- [ ] Testei novamente após virar admin
- [ ] Funcionou! 🎉