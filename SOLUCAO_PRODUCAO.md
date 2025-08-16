# 🚀 SOLUÇÃO PARA PRODUÇÃO - PromoJUINA

## ❌ PROBLEMA
- ✅ **Local (localhost)**: Login Google funciona
- ❌ **Produção (promojuina.com.br)**: Login Google não funciona
- **Erro**: `provider is not enabled`

## 🎯 SOLUÇÃO EM 3 PASSOS

### 📋 PASSO 1: CONFIGURAR VERCEL (Environment Variables)

1. **Acesse o Vercel Dashboard:**
   - Vá para: https://vercel.com/dashboard
   - Encontre seu projeto "oferta-smart-lista" ou "promojuina"

2. **Configure as Variáveis de Ambiente:**
   - Clique no projeto → **Settings** → **Environment Variables**
   - Adicione estas 3 variáveis:

```
VITE_SUPABASE_URL = https://keptdcczjdagiivizncx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlcHRkY2N6amRhZ2lpdml6bmN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI3NzgwMDcsImV4cCI6MjA2ODM1NDAwN30.cK7npj3Yqs8M3Sm0csoNuMiIQ63nfsVbh6J6wvHa9gc
VITE_SUPABASE_PROJECT_ID = keptdcczjdagiivizncx
```

3. **Importante:**
   - Marque **Production**, **Preview** e **Development**
   - Clique **Save** para cada variável

---

### 📋 PASSO 2: CONFIGURAR SUPABASE (Redirect URLs)

1. **Acesse o Supabase Dashboard:**
   - Vá para: https://supabase.com/dashboard/project/keptdcczjdagiivizncx

2. **Configure as URLs de Redirecionamento:**
   - Vá em: **Authentication** → **URL Configuration**
   - **Site URL**: `https://www.promojuina.com.br`
   - **Redirect URLs** (adicione estas linhas):
```
https://www.promojuina.com.br/**
https://promojuina.vercel.app/**
http://localhost:8082/**
http://localhost:8083/**
```

3. **Salve as configurações**

---

### 📋 PASSO 3: CONFIGURAR GOOGLE CLOUD CONSOLE

1. **Acesse o Google Cloud Console:**
   - Vá para: https://console.cloud.google.com/
   - Selecione seu projeto

2. **Configure OAuth 2.0:**
   - Vá em: **APIs & Services** → **Credentials**
   - Clique no seu **OAuth 2.0 Client ID**

3. **Authorized JavaScript origins** (adicione):
```
https://www.promojuina.com.br
https://promojuina.vercel.app
http://localhost:8082
http://localhost:8083
```

4. **Authorized redirect URIs** (confirme que tem):
```
https://keptdcczjdagiivizncx.supabase.co/auth/v1/callback
```

5. **Salve as configurações**

---

## 🚀 PASSO 4: FAZER REDEPLOY

Após configurar tudo, force um novo deploy:

```bash
git add .
git commit -m "Fix: Configure OAuth for production"
git push origin main
```

**OU** no Vercel Dashboard:
- Vá em **Deployments**
- Clique nos **3 pontos** do último deploy
- Clique **Redeploy**

---

## ✅ VERIFICAÇÃO

### 1. **Aguarde o Deploy (2-5 minutos)**

### 2. **Teste em Produção:**
- Acesse: https://www.promojuina.com.br
- Clique em **Login com Google**
- Deve funcionar sem erros

### 3. **Se Ainda Não Funcionar:**
- Abra o **Console do Navegador** (F12)
- Vá na aba **Console**
- Tente fazer login e veja os erros
- Copie os erros e me envie

---

## 🔍 DIAGNÓSTICO RÁPIDO

### Verificar se as Variáveis Estão Carregando:
1. Acesse: https://www.promojuina.com.br
2. Abra o Console (F12)
3. Digite:
```javascript
console.log('URL:', import.meta.env.VITE_SUPABASE_URL);
console.log('Key:', import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ? 'OK' : 'MISSING');
```

### Se as Variáveis Estão UNDEFINED:
- ❌ **Problema**: Vercel não está carregando as variáveis
- ✅ **Solução**: Refaça o PASSO 1 e force redeploy

### Se as Variáveis Estão OK mas Login Falha:
- ❌ **Problema**: URLs de redirecionamento
- ✅ **Solução**: Refaça os PASSOS 2 e 3

---

## 📞 CHECKLIST FINAL

- [ ] ✅ Variáveis configuradas no Vercel
- [ ] ✅ URLs configuradas no Supabase  
- [ ] ✅ URLs configuradas no Google Cloud
- [ ] ✅ Redeploy realizado
- [ ] ✅ Aguardou 2-5 minutos
- [ ] ✅ Testou em https://www.promojuina.com.br
- [ ] ✅ Login com Google funcionando

---

## 🆘 SE PRECISAR DE AJUDA

**Me envie:**
1. Screenshot do erro no Console do navegador
2. Screenshot das variáveis do Vercel
3. Screenshot das URLs do Supabase
4. URL exata onde está testando

**Comandos para debug:**
```bash
# Verificar se o build está correto
npm run build
npm run preview

# Verificar se as variáveis estão no build
grep -r "keptdcczjdagiivizncx" dist/
```