# 🛒 Oferta Smart Lista

**Sistema inteligente de gerenciamento de listas de compras com comparação de preços em tempo real**

[![React](https://img.shields.io/badge/React-18.3-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue.svg)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-green.svg)](https://supabase.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-blue.svg)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-5.4-purple.svg)](https://vitejs.dev/)

## 📋 Visão Geral

O **Oferta Smart Lista** é uma aplicação web moderna que revoluciona a experiência de fazer compras em supermercados. Através de tecnologia avançada e uma interface intuitiva, o sistema permite que usuários criem listas de compras inteligentes, comparem preços automaticamente entre diferentes supermercados e maximizem sua economia.

### 🎯 Objetivos Principais

- **Economia Inteligente**: Comparação automática de preços entre supermercados
- **Gestão Eficiente**: Criação e gerenciamento de listas de compras otimizadas
- **Análise de Dados**: Insights sobre gastos e padrões de consumo
- **Experiência Premium**: Sistema de assinatura com funcionalidades avançadas

### 🌟 Diferenciais

- ✅ **Comparação em Tempo Real**: Preços atualizados automaticamente
- ✅ **Sistema de Trial**: 7 dias gratuitos para novos usuários
- ✅ **Interface Responsiva**: Otimizada para mobile e desktop
- ✅ **Produtos Similares**: Sugestões inteligentes de substitutos
- ✅ **Analytics Avançado**: Dashboards para usuários e administradores
- ✅ **Integração MercadoPago**: Pagamentos seguros e transparentes

## 🏗️ Arquitetura do Sistema

### Frontend (React + TypeScript)

```
src/
├── components/          # Componentes reutilizáveis
│   ├── ui/             # Componentes base (shadcn/ui)
│   ├── admin/          # Componentes administrativos
│   ├── trial/          # Sistema de trial
│   └── subscription/   # Sistema de assinatura
├── hooks/              # Hooks customizados
├── services/           # Camada de serviços
├── providers/          # Context providers
├── pages/              # Páginas da aplicação
├── types/              # Definições TypeScript
└── utils/              # Utilitários e helpers
```

### Backend (Supabase)

- **PostgreSQL**: Banco de dados principal
- **Row Level Security**: Segurança a nível de linha
- **Edge Functions**: Lógica serverless
- **Realtime**: Sincronização em tempo real
- **Storage**: Armazenamento de arquivos

## 🛠️ Tecnologias Utilizadas

### Core Technologies

- **React 18.3** - Framework UI principal
- **TypeScript 5.5** - Type safety e melhor DX
- **Vite 5.4** - Build tool e dev server
- **Supabase** - Backend as a Service

### UI/UX

- **Tailwind CSS 3.4** - Estilização utility-first
- **shadcn/ui** - Componentes acessíveis
- **Radix UI** - Primitivos de componentes
- **Lucide React** - Biblioteca de ícones
- **Recharts** - Gráficos e visualizações

### Estado e Data Management

- **TanStack Query 5.56** - Cache e sincronização
- **React Hook Form 7.53** - Gerenciamento de formulários
- **Zod 3.23** - Validação de esquemas

### Pagamentos e Integração

- **MercadoPago SDK** - Processamento de pagamentos
- **Checkout Transparente** - Experiência de pagamento otimizada

## 🗄️ Estrutura do Banco de Dados

### Tabelas Principais

#### 👤 Gestão de Usuários

- **`profiles`** - Perfis de usuários com dados complementares
- **`subscriptions`** - Assinaturas e status de pagamento
- **`payment_methods`** - Métodos de pagamento salvos
- **`trial_resource_usage`** - Controle de uso de recursos no trial

#### 🛒 Sistema de Compras

- **`listas_compras`** - Listas de compras dos usuários
- **`itens_lista`** - Itens individuais das listas
- **`historico_compras`** - Histórico de compras realizadas
- **`produtos_favoritos`** - Produtos favoritos dos usuários

#### 🏪 Catálogo e Ofertas

- **`supermercados`** - Cadastro de supermercados
- **`produtos`** - Catálogo de produtos
- **`ofertas`** - Ofertas e promoções ativas
- **`produtos_similares`** - Relacionamento entre produtos similares

#### 📊 Sistema de Apoio

- **`categorias`** - Categorias de produtos
- **`unidades`** - Unidades de medida
- **`notificacoes`** - Sistema de notificações
- **`avaliacoes_produtos`** - Avaliações de produtos
- **`system_settings`** - Configurações do sistema

### Relacionamentos Principais

```mermaid
erDiagram
    profiles ||--o{ listas_compras : "possui"
    listas_compras ||--o{ itens_lista : "contém"
    produtos ||--o{ ofertas : "tem"
    supermercados ||--o{ ofertas : "oferece"
    profiles ||--o{ subscriptions : "assina"
    profiles ||--o{ trial_resource_usage : "usa"
```

### Índices de Performance

- **Busca Textual**: `idx_produtos_nome_gin`, `idx_supermercados_nome_gin`
- **Filtros Temporais**: `idx_ofertas_ativo_data_fim`, `idx_profiles_trial_end_date`
- **Queries Frequentes**: `idx_listas_compras_user_id`, `idx_ofertas_produto_supermercado`

## 🎯 Funcionalidades Implementadas

### 👥 Para Usuários Finais

#### 📝 Gestão de Listas

- ✅ Criar, editar e excluir listas de compras
- ✅ Lista do dia automática
- ✅ Adicionar produtos com quantidade e unidade
- ✅ Marcar itens como comprados
- ✅ Histórico de listas anteriores
- ✅ Compartilhamento via WhatsApp

#### 💰 Comparação de Preços

- ✅ Busca inteligente de produtos
- ✅ Comparação automática entre supermercados
- ✅ Cálculo de economia em tempo real
- ✅ Produtos similares e substitutos
- ✅ Filtros avançados (categoria, preço, supermercado)

#### 📊 Analytics Pessoal

- ✅ Dashboard de gastos
- ✅ Economia acumulada
- ✅ Gráficos de consumo por categoria
- ✅ Relatórios de tendências

#### 🔔 Sistema de Ofertas

- ✅ Feed de ofertas em destaque
- ✅ Filtros por categoria e supermercado
- ✅ Notificações de novas ofertas
- ✅ Sistema de favoritos

### 🔐 Para Administradores

#### 📋 Gestão de Conteúdo

- ✅ CRUD completo de supermercados
- ✅ Gerenciamento de ofertas
- ✅ Cadastro de produtos
- ✅ Categorias e unidades
- ✅ Upload de imagens

#### 👤 Gestão de Usuários

- ✅ Lista de usuários cadastrados
- ✅ Filtros e busca avançada
- ✅ Análise de engajamento
- ✅ Logs de auditoria

#### 📈 Analytics Administrativo

- ✅ Métricas de uso da plataforma
- ✅ Ofertas mais visualizadas
- ✅ Taxa de conversão
- ✅ Relatórios de economia gerada

#### 💳 Sistema de Assinatura

- ✅ Gestão de planos
- ✅ Controle de assinaturas
- ✅ Métodos de pagamento
- ✅ Sistema de trial com limites

## 🚀 Configuração e Instalação

### Pré-requisitos

- **Node.js** 18+ ([instalar com nvm](https://github.com/nvm-sh/nvm))
- **npm** ou **yarn**
- **Conta Supabase** (para backend)
- **Conta MercadoPago** (para pagamentos)

### Instalação Local

```bash
# 1. Clone o repositório
git clone https://github.com/seu-usuario/oferta-smart-lista.git
cd oferta-smart-lista

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env.local
# Edite o arquivo .env.local com suas configurações

# 4. Execute as migrações do banco (se necessário)
npx supabase db push

# 5. Inicie o servidor de desenvolvimento
npm run dev
```

### Variáveis de Ambiente

```env
# Supabase
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anonima

# MercadoPago
VITE_MERCADOPAGO_PUBLIC_KEY=sua_chave_publica_mp

# Configurações da aplicação
VITE_APP_URL=http://localhost:5173
```

### Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev          # Inicia servidor de desenvolvimento
npm run build        # Build para produção
npm run preview      # Preview do build de produção

# Qualidade de Código
npm run lint         # Executa ESLint
npm run type-check   # Verifica tipos TypeScript

# Banco de Dados
npx supabase start   # Inicia Supabase local
npx supabase db push # Aplica migrações
npx supabase db reset # Reset do banco local
```

## ⚠️ Funcionalidades Pendentes e Melhorias

### 🔧 Funcionalidades Incompletas

#### Sistema de Pagamento

- ❌ **Webhooks MercadoPago**: Processamento de notificações de pagamento
- ❌ **Renovação Automática**: Sistema de renovação de assinaturas
- ❌ **Gestão de Falhas**: Retry automático para pagamentos falhados
- ❌ **Múltiplos Planos**: Implementação de diferentes tiers de assinatura

#### Experiência do Usuário

- ❌ **Modo Offline**: Funcionalidade offline com sincronização
- ❌ **PWA Completo**: Service workers e instalação como app
- ❌ **Notificações Push**: Sistema de notificações em tempo real
- ❌ **Onboarding**: Tutorial interativo para novos usuários

#### Analytics e Relatórios

- ❌ **Exportação de Dados**: PDF/Excel de listas e relatórios
- ❌ **Comparativo Temporal**: Análise de economia ao longo do tempo
- ❌ **Recomendações ML**: Sugestões baseadas em machine learning
- ❌ **Alertas Inteligentes**: Notificações baseadas em padrões

### 🐛 Problemas Técnicos Identificados

#### Performance

- ⚠️ **Otimização de Queries**: Algumas queries podem ser otimizadas
- ⚠️ **Bundle Size**: Redução do tamanho do bundle JavaScript
- ⚠️ **Lazy Loading**: Implementação mais agressiva de lazy loading
- ⚠️ **Cache Strategy**: Melhorar estratégia de cache do React Query

#### Segurança

- ⚠️ **Rate Limiting**: Implementar rate limiting nas APIs
- ⚠️ **Input Validation**: Validação mais rigorosa de inputs
- ⚠️ **CORS Configuration**: Configuração mais restritiva de CORS
- ⚠️ **Audit Logs**: Logs mais detalhados para auditoria

#### Testes

- ❌ **Testes E2E**: Implementar testes end-to-end com Playwright
- ❌ **Testes Unitários**: Aumentar cobertura de testes unitários
- ❌ **Testes de Integração**: Testes para fluxos críticos
- ❌ **Testes de Performance**: Benchmarks e testes de carga

### 🎨 Melhorias de UI/UX

#### Interface

- 🔄 **Modo Escuro**: Implementação completa do tema escuro
- 🔄 **Animações**: Micro-interações e transições suaves
- 🔄 **Acessibilidade**: Melhorar suporte a screen readers
- 🔄 **Responsividade**: Otimizações para tablets

#### Funcionalidades

- 🔄 **Busca Avançada**: Filtros mais sofisticados
- 🔄 **Favoritos Inteligentes**: Sugestões baseadas em histórico
- 🔄 **Compartilhamento**: Mais opções de compartilhamento
- 🔄 **Personalização**: Temas e preferências do usuário

## 🗺️ Roadmap de Desenvolvimento

### 📅 Fase 1 - Estabilização (2-3 semanas)

**Prioridade: ALTA**

1. **Correção de Bugs Críticos**

   - Resolver problemas de sincronização de dados
   - Corrigir cálculos de economia inconsistentes
   - Melhorar tratamento de erros

2. **Otimização de Performance**

   - Implementar lazy loading em componentes pesados
   - Otimizar queries do banco de dados
   - Reduzir bundle size

3. **Testes Essenciais**
   - Implementar testes para fluxos críticos
   - Testes de integração com MercadoPago
   - Validação de cálculos de economia

### 📅 Fase 2 - Funcionalidades Core (3-4 semanas)

**Prioridade: ALTA**

1. **Sistema de Pagamento Completo**

   - Implementar webhooks do MercadoPago
   - Sistema de renovação automática
   - Gestão de falhas de pagamento

2. **PWA e Offline**

   - Service workers para cache
   - Funcionalidade offline básica
   - Sincronização quando online

3. **Notificações e Alertas**
   - Sistema de notificações push
   - Alertas de ofertas personalizados
   - Notificações de vencimento de trial

### 📅 Fase 3 - Experiência Avançada (4-5 semanas)

**Prioridade: MÉDIA**

1. **Analytics Avançado**

   - Exportação de relatórios
   - Comparativos temporais
   - Dashboards personalizáveis

2. **Recomendações Inteligentes**

   - ML para sugestões de produtos
   - Análise de padrões de compra
   - Otimização automática de listas

3. **Funcionalidades Sociais**
   - Compartilhamento de listas
   - Grupos de compra colaborativa
   - Reviews e avaliações

### 📅 Fase 4 - Inovação (5-6 semanas)

**Prioridade: BAIXA**

1. **Tecnologias Emergentes**

   - OCR para cupons fiscais
   - Integração com assistentes virtuais
   - Realidade aumentada para comparação

2. **Expansão de Mercado**
   - Múltiplas cidades/regiões
   - Integração com mais supermercados
   - API pública para parceiros

## 🧪 Como Contribuir

### Configuração do Ambiente de Desenvolvimento

```bash
# 1. Fork o repositório
# 2. Clone seu fork
git clone https://github.com/seu-usuario/oferta-smart-lista.git

# 3. Crie uma branch para sua feature
git checkout -b feature/nova-funcionalidade

# 4. Faça suas alterações e commit
git commit -m "feat: adiciona nova funcionalidade"

# 5. Push para seu fork
git push origin feature/nova-funcionalidade

# 6. Abra um Pull Request
```

### Padrões de Código

- **TypeScript**: Sempre use tipagem forte
- **ESLint**: Siga as regras configuradas
- **Commits**: Use conventional commits
- **Testes**: Adicione testes para novas funcionalidades

### Estrutura de Commits

```
feat: nova funcionalidade
fix: correção de bug
docs: atualização de documentação
style: formatação de código
refactor: refatoração
test: adição de testes
chore: tarefas de manutenção
```

## 📊 Monitoramento e Analytics

### Métricas Principais

- **Usuários Ativos**: DAU/MAU e retenção
- **Conversão Trial**: Taxa de conversão de trial para premium
- **Economia Gerada**: Total de economia proporcionada aos usuários
- **Engagement**: Listas criadas, produtos adicionados, ofertas visualizadas

### Ferramentas de Monitoramento

- **Supabase Analytics**: Métricas de banco de dados
- **Vercel Analytics**: Performance e Core Web Vitals
- **Error Tracking**: Logs de erro e exceções
- **User Feedback**: Sistema de feedback integrado

## 🔒 Segurança e Privacidade

### Medidas de Segurança Implementadas

- ✅ **Row Level Security (RLS)**: Isolamento de dados por usuário
- ✅ **Autenticação JWT**: Tokens seguros via Supabase Auth
- ✅ **HTTPS**: Comunicação criptografada
- ✅ **Validação de Dados**: Sanitização de inputs

### Conformidade

- **LGPD**: Compliance com Lei Geral de Proteção de Dados
- **Termos de Uso**: Documentação legal clara
- **Política de Privacidade**: Transparência no uso de dados
- **Opt-in/Opt-out**: Controle do usuário sobre comunicações

## 🚀 Deploy e Produção

### Ambientes

- **Desenvolvimento**: `localhost:5173`
- **Staging**: `staging.ofertasmartlista.com`
- **Produção**: `app.ofertasmartlista.com`

### Pipeline de Deploy

```bash
# Build e deploy automático via Vercel
git push origin main  # Deploy automático para produção

# Deploy manual
npm run build
vercel --prod
```

### Configurações de Produção

- **CDN**: Vercel Edge Network
- **Cache**: Estratégias otimizadas para assets
- **Monitoring**: Alertas automáticos para erros
- **Backup**: Backup automático do banco de dados

## 📞 Suporte e Contato

### Documentação Adicional

- 📖 [Documentação Técnica Completa](./documentacao-projeto-oferta-smart-lista.md)
- 🔧 [Guia de Implementação do Trial](./IMPLEMENTACAO_TRIAL_RESUMO_FINAL.md)
- 🗄️ [Correções do Banco de Dados](./BANCO_DADOS_CORRECOES.md)
- 🔄 [Sistema de Backup](./backup-system/README.md)

### Contato

- **Email**: suporte@ofertasmartlista.com
- **GitHub Issues**: Para bugs e feature requests
- **Discord**: Comunidade de desenvolvedores

## 📄 Licença

Este projeto está licenciado sob a [MIT License](LICENSE).

---

## 🎯 Status do Projeto

**Versão Atual**: 1.0.0-beta
**Status**: Em desenvolvimento ativo
**Última Atualização**: Janeiro 2025

### Próximos Marcos

- [ ] **v1.0.0**: Release de produção completa
- [ ] **v1.1.0**: PWA e funcionalidades offline
- [ ] **v1.2.0**: Analytics avançado e ML
- [ ] **v2.0.0**: Expansão para múltiplas cidades

---

**Desenvolvido com ❤️ para revolucionar a experiência de compras em supermercados**
