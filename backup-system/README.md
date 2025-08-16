# Sistema de Backup Completo - MercadoPromo

Sistema robusto e automatizado de backup e restore para o projeto MercadoPromo no Supabase.

## 🚀 Características

### Tipos de Backup

- **Backup Completo**: Estrutura completa do banco, dados, políticas e storage
- **Backup Incremental**: Apenas mudanças desde o último backup
- **Backup de Storage**: Arquivos e configurações de storage
- **Backup de Configurações**: Políticas RLS, funções e triggers

### Funcionalidades Avançadas

- ✅ **Automação Completa**: Agendamento via cron jobs
- ✅ **Criptografia**: Proteção dos dados de backup
- ✅ **Compressão**: Otimização de espaço
- ✅ **Verificação de Integridade**: Checksums MD5
- ✅ **Notificações**: Email automático de status
- ✅ **Versionamento**: Controle de versões dos backups
- ✅ **Restore Seletivo**: Restauração parcial ou completa
- ✅ **Limpeza Automática**: Remoção de backups antigos
- ✅ **Monitoramento**: Health checks e métricas

## 📋 Estrutura do Projeto

```
backup-system/
├── backup-manager.js          # Backup completo
├── incremental-backup.js      # Backup incremental
├── storage-backup.js          # Backup de storage
├── restore-manager.js         # Sistema de restore
├── scheduler.js               # Agendador automático
├── setup.js                   # Script de configuração inicial
├── test-backup.js             # Testes do sistema
├── package.json               # Dependências
├── .env.example               # Exemplo de configuração
└── README.md                  # Esta documentação
```

## 🛠️ Instalação

### 1. Instalar Dependências

```bash
cd backup-system
npm install
```

### 2. Configurar Variáveis de Ambiente

```bash
cp .env.example .env
# Editar .env com suas configurações
```

### 3. Configurações Obrigatórias

```env
SUPABASE_URL=https://keptdcczjdagiivizncx.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key_here
BACKUP_DIR=./backups
```

### 4. Configurações Opcionais

```env
# Criptografia
BACKUP_ENCRYPTION_KEY=your_encryption_key_here

# Notificações por Email
NOTIFICATION_EMAIL=admin@mercadopromo.com
SMTP_HOST=smtp.gmail.com
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

## 🎯 Uso Básico

### Backup Manual

#### Backup Completo

```bash
npm run backup:full
```

#### Backup Incremental

```bash
npm run backup:incremental
```

#### Backup de Storage

```bash
npm run backup:storage
```

### Restore

#### Restore Completo

```bash
npm run restore backup-2025-01-06T10-30-00-abc123
```

#### Restore com Dry-Run (Simulação)

```bash
node restore-manager.js backup-2025-01-06T10-30-00-abc123 --dry-run
```

#### Restore Seletivo

```bash
node restore-manager.js backup-id --data-only
node restore-manager.js backup-id --schema-only
node restore-manager.js backup-id --security-only
```

### Agendamento Automático

```bash
npm run scheduler
```

## 📅 Cronograma Padrão

| Tipo               | Frequência | Horário        | Retenção |
| ------------------ | ---------- | -------------- | -------- |
| Backup Completo    | Semanal    | Domingo 02:00  | 30 dias  |
| Backup Incremental | Diário     | Todo dia 03:00 | 7 dias   |
| Backup Storage     | Semanal    | Segunda 04:00  | 14 dias  |
| Limpeza            | Diário     | Todo dia 05:00 | -        |
| Verificação        | Semanal    | Sexta 06:00    | -        |

## 🚀 Características

### Tipos de Backup

- **Backup Completo**: Estrutura completa do banco, dados, políticas e storage
- **Backup Incremental**: Apenas mudanças desde o último backup
- **Backup de Storage**: Arquivos e configurações de storage
- **Backup de Configurações**: Políticas RLS, funções e triggers

### Funcionalidades

- ✅ Agendamento automático com cron
- ✅ Notificações por email
- ✅ Criptografia de dados sensíveis
- ✅ Verificação de integridade
- ✅ Rotação automática de backups
- ✅ Restore seletivo
- ✅ Modo dry-run para testes
- ✅ Compressão de arquivos
- ✅ Logs detalhados

## 📋 Estrutura do Projeto

```
backup-system/
├── backup-manager.js          # Backup completo
├── incremental-backup.js      # Backup incremental
├── storage-backup.js          # Backup de storage
├── restore-manager.js         # Sistema de restore
├── scheduler.js               # Agendamento automático
├── package.json               # Dependências
├── .env.example              # Configurações de exemplo
├── README.md                 # Esta documentação
└── docs/                     # Documentação detalhada
    ├── installation.md       # Guia de instalação
    ├── configuration.md      # Configuração detalhada
    ├── usage.md             # Guia de uso
    ├── restore.md           # Procedimentos de restore
    └── troubleshooting.md   # Solução de problemas
```

## 🛠️ Instalação

### Pré-requisitos

- Node.js 16+
- npm ou yarn
- Acesso administrativo ao projeto Supabase
- Service Role Key do Supabase

### Passos de Instalação

1. **Clone ou baixe os arquivos do sistema**

```bash
# Se usando git
git clone <repository-url>
cd backup-system

# Ou extraia os arquivos para uma pasta
```

2. **Instale as dependências**

```bash
npm install
```

3. **Configure as variáveis de ambiente**

```bash
cp .env.example .env
# Edite o arquivo .env com suas configurações
```

4. **Configure a Service Role Key**

```bash
# No arquivo .env, adicione:
SUPABASE_SERVICE_KEY=your_service_role_key_here
```

5. **Teste a configuração**

```bash
npm run test
```

## ⚙️ Configuração

### Variáveis de Ambiente Essenciais

```env
# Supabase
SUPABASE_URL=https://keptdcczjdagiivizncx.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key

# Backup
BACKUP_DIR=./backups
BACKUP_ENCRYPTION_KEY=your_encryption_key

# Email (opcional)
NOTIFICATION_EMAIL=admin@mercadopromo.com
SMTP_HOST=smtp.gmail.com
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

### Agendamentos Padrão

- **Backup Completo**: Domingos às 2:00
- **Backup Incremental**: Diariamente às 3:00
- **Backup Storage**: Segundas às 4:00
- **Limpeza**: Diariamente às 5:00
- **Verificação**: Sextas às 6:00

## 🎯 Uso Básico

### Backup Manual

```bash
# Backup completo
npm run backup:full

# Backup incremental
npm run backup:incremental

# Backup de storage
npm run backup:storage
```

### Restore

```bash
# Listar backups disponíveis
ls backups/

# Restore completo (modo dry-run)
node restore-manager.js backup-2024-01-06T10-30-00-abc123 --dry-run

# Restore real
node restore-manager.js backup-2024-01-06T10-30-00-abc123 --yes
```

### Agendamento Automático

```bash
# Iniciar agendador
npm run scheduler

# O agendador ficará ativo até ser interrompido (Ctrl+C)
```

## 📊 Estrutura de Backup

Cada backup cria uma estrutura organizada:

```
backup-2024-01-06T10-30-00-abc123/
├── manifest.json              # Metadados do backup
├── schema/                    # Estrutura do banco
│   ├── tables.json
│   ├── columns.json
│   └── indexes.json
├── data/                      # Dados das tabelas
│   ├── profiles.json
│   ├── produtos.json
│   └── ...
├── security/                  # Políticas de segurança
│   ├── rls_policies.json
│   └── rls_status.json
├── functions/                 # Funções e triggers
│   ├── custom_functions.json
│   └── triggers.json
├── storage/                   # Configurações de storage
│   ├── buckets.json
│   └── storage_policies.json
└── storage-files/            # Arquivos de storage
    ├── bucket1/
    └── bucket2/
```

## 🔒 Segurança

### Criptografia

- Dados sensíveis são criptografados com AES-256-CBC
- Chave de criptografia configurável via `BACKUP_ENCRYPTION_KEY`
- Arquivos criptografados têm extensão `.enc`

### Acesso

- Requer Service Role Key do Supabase
- Backups devem ser armazenados em local seguro
- Recomenda-se backup offsite dos arquivos

### Auditoria

- Todos os backups são logados
- Verificação de integridade automática
- Relatórios de restore detalhados

## 📈 Monitoramento

### Notificações

- Email automático para sucesso/falha
- Relatórios de limpeza e verificação
- Alertas de backups corrompidos

### Logs

- Logs detalhados de todas as operações
- Timestamps precisos
- Níveis de log configuráveis

### Métricas

- Tamanho dos backups
- Tempo de execução
- Taxa de sucesso
- Espaço em disco utilizado

## 🆘 Procedimentos de Emergência

### Restore Completo de Emergência

1. **Identifique o backup mais recente**

```bash
ls -la backups/ | grep backup- | tail -5
```

2. **Verifique a integridade**

```bash
node restore-manager.js <backup-id> --dry-run
```

3. **Execute o restore**

```bash
node restore-manager.js <backup-id> --yes
```

### Restore Seletivo

```bash
# Apenas dados
node restore-manager.js <backup-id> --data-only

# Apenas estrutura
node restore-manager.js <backup-id> --schema-only

# Apenas storage
node restore-manager.js <backup-id> --storage-only
```

## 🔧 Manutenção

### Limpeza Manual

```bash
# Remover backups com mais de 30 dias
find backups/ -name "backup-*" -mtime +30 -exec rm -rf {} \;
```

### Verificação de Integridade

```bash
# Verificar todos os backups
node -e "
const scheduler = require('./scheduler');
const s = new scheduler();
s.checkIntegrity();
"
```

### Atualização de Configurações

```bash
# Editar configurações do agendador
nano backups/scheduler-config.json
```

## 📞 Suporte

### Logs de Debug

```bash
# Habilitar logs detalhados
export LOG_LEVEL=debug
npm run backup:full
```

### Problemas Comuns

1. **Erro de autenticação**: Verifique a Service Role Key
2. **Espaço em disco**: Configure limpeza automática
3. **Timeout**: Aumente `TIMEOUT_SECONDS`
4. **Email não funciona**: Verifique configurações SMTP

### Contato

- Email: suporte@mercadopromo.com
- Documentação: [Link para docs]
- Issues: [Link para issues]

---

## 📄 Licença

MIT License - Veja LICENSE para detalhes.

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature
3. Commit suas mudanças
4. Push para a branch
5. Abra um Pull Request

---

**⚠️ Importante**: Sempre teste os procedimentos de backup e restore em ambiente de desenvolvimento antes de usar em produção.
