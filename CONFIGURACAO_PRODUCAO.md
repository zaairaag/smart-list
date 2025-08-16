# 🚀 Configuração de Produção - PromoJUINA

## ❌ Problema Identificado
- ✅ **Local**: Login com Google funciona
- ❌ **Produção**: Login com Google não funciona
- **Erro**: `{"code":400,"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}`

## 🔍 Diagnóstico
O problema está nas **configurações de ambiente de produção** no Vercel.

## 🛠️ Soluções Necessárias

### 1. **Verificar Variáveis de Ambiente no Vercel**
Acesse: https://vercel.com/dashboard → Seu Projeto → Settings → Environment Variables

**Variáveis obrigatórias:**
```
VITE_SUPABASE_URL=https://keptdcczjdagiivizncx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlcHRkY2N6amRhZ2lpdml6bmN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI3NzgwMDcsImV4cCI6MjA2ODM1NDAwN30.cK7npj3Yqs8M3Sm0csoNuMiIQ63nfsVbh6J6wvHa9gc
VITE_SUPABASE_PROJECT_ID=keptdcczjdagiivizncx
```

### 2. **Configurar URLs de Redirecionamento no Supabase**
No painel do Supabase (https://supabase.com/dashboard/project/keptdcczjdagiivizncx):

**Authentication → URL Configuration:**
- **Site URL**: `https://www.promojuina.com.br`
- **Redirect URLs**: 
  - `https://www.promojuina.com.br/**`
  - `https://promojuina.vercel.app/**` (se usando Vercel)
  - `http://localhost:8082/**` (para desenvolvimento)

### 3. **Configurar Google Cloud Console**
No Google Cloud Console (https://console.cloud.google.com/):

**APIs & Services → Credentials → OAuth 2.0 Client IDs:**

**Authorized redirect URIs:**
- `https://keptdcczjdagiivizncx.supabase.co/auth/v1/callback`

**Authorized JavaScript origins:**
- `https://www.promojuina.com.br`
- `https://promojuina.vercel.app` (se aplicável)

### 4. **Verificar Configuração do Google OAuth no Supabase**
**Authentication → Providers → Google:**
- ✅ **Enabled**: ON
- ✅ **Client ID**: Configurado
- ✅ **Client Secret**: Configurado

## 🔧 Passos para Resolver

### Passo 1: Verificar Vercel
1. Acesse o dashboard do Vercel
2. Vá em Settings → Environment Variables
3. Confirme se todas as variáveis VITE_SUPABASE_* estão configuradas
4. Se não estiverem, adicione-as

### Passo 2: Verificar Supabase URLs
1. Acesse o painel do Supabase
2. Vá em Authentication → URL Configuration
3. Adicione `https://www.promojuina.com.br/**` nas Redirect URLs

### Passo 3: Verificar Google Cloud
1. Acesse o Google Cloud Console
2. Vá em APIs & Services → Credentials
3. Edite o OAuth 2.0 Client ID
4. Adicione `https://www.promojuina.com.br` nos Authorized JavaScript origins

### Passo 4: Fazer Redeploy
Após configurar tudo:
```bash
# Forçar novo deploy no Vercel
git commit --allow-empty -m "Force redeploy for OAuth config"
git push origin main
```

## 🧪 Teste
1. Aguarde o deploy completar
2. Acesse https://www.promojuina.com.br
3. Teste o login com Google
4. Verifique se não há mais erros

## 📝 Checklist de Verificação
- [ ] Variáveis de ambiente configuradas no Vercel
- [ ] URLs de redirecionamento configuradas no Supabase
- [ ] URLs autorizadas configuradas no Google Cloud
- [ ] Google OAuth habilitado no Supabase
- [ ] Redeploy realizado
- [ ] Teste de login funcionando

## 🆘 Se Ainda Não Funcionar
1. Verifique os logs do Vercel
2. Verifique os logs do Supabase
3. Teste com o console do navegador aberto para ver erros específicos
4. Confirme se o domínio está correto em todas as configurações