#!/usr/bin/env node

/**
 * Script de Configuração Inicial - Sistema de Backup MercadoPromo
 * 
 * Este script configura o ambiente inicial para o sistema de backup:
 * - Verifica dependências necessárias
 * - Cria estrutura de diretórios
 * - Valida conexão com Supabase
 * - Configura agendamento inicial
 * - Executa testes básicos
 */

const fs = require('fs').promises;
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

class SetupManager {
  constructor() {
    this.config = {
      supabaseUrl: process.env.SUPABASE_URL,
      supabaseKey: process.env.SUPABASE_SERVICE_KEY,
      backupDir: process.env.BACKUP_DIR || './backups'
    };
    this.checks = [];
  }

  async run() {
    console.log('🚀 Iniciando configuração do Sistema de Backup MercadoPromo\n');
    
    try {
      await this.checkEnvironment();
      await this.validateSupabaseConnection();
      await this.createDirectoryStructure();
      await this.createInitialConfig();
      await this.runBasicTests();
      await this.displaySummary();
      
      console.log('\n🎉 Configuração concluída com sucesso!');
      console.log('\n📋 Próximos passos:');
      console.log('   1. Revisar configurações no arquivo .env');
      console.log('   2. Executar primeiro backup: npm run backup:full');
      console.log('   3. Iniciar agendador: npm run scheduler');
      
    } catch (error) {
      console.error('\n💥 Erro durante a configuração:', error.message);
      process.exit(1);
    }
  }

  async checkEnvironment() {
    console.log('🔍 Verificando ambiente...');
    
    // Verificar Node.js
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
    
    if (majorVersion < 16) {
      throw new Error(`Node.js 16+ necessário. Versão atual: ${nodeVersion}`);
    }
    
    this.addCheck('Node.js', `✅ ${nodeVersion}`, true);
    
    // Verificar variáveis de ambiente
    const requiredEnvVars = [
      'SUPABASE_URL',
      'SUPABASE_SERVICE_KEY'
    ];
    
    const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      throw new Error(`Variáveis de ambiente obrigatórias não encontradas: ${missingVars.join(', ')}`);
    }
    
    this.addCheck('Variáveis de Ambiente', '✅ Configuradas', true);
    
    // Verificar arquivo .env
    try {
      await fs.access('.env');
      this.addCheck('Arquivo .env', '✅ Encontrado', true);
    } catch {
      console.log('   ⚠️ Arquivo .env não encontrado. Criando a partir do exemplo...');
      try {
        await fs.copyFile('.env.example', '.env');
        this.addCheck('Arquivo .env', '✅ Criado do exemplo', true);
        console.log('   📝 IMPORTANTE: Edite o arquivo .env com suas configurações reais');
      } catch (error) {
        this.addCheck('Arquivo .env', '❌ Erro ao criar', false);
      }
    }
    
    console.log('   ✅ Ambiente verificado\n');
  }

  async validateSupabaseConnection() {
    console.log('🔗 Validando conexão com Supabase...');
    
    try {
      const supabase = createClient(this.config.supabaseUrl, this.config.supabaseKey);
      
      // Testar conexão básica
      const { data, error } = await supabase
        .from('profiles')
        .select('count')
        .limit(1);
      
      if (error && error.code !== 'PGRST116') { // PGRST116 = tabela não encontrada (ok para teste)
        throw new Error(`Erro de conexão: ${error.message}`);
      }
      
      this.addCheck('Conexão Supabase', '✅ Conectado', true);
      
      // Testar permissões de service role
      const { data: tables } = await supabase.rpc('exec_sql', {
        sql: "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' LIMIT 1;"
      });
      
      if (tables) {
        this.addCheck('Permissões Service Role', '✅ Válidas', true);
      } else {
        this.addCheck('Permissões Service Role', '⚠️ Limitadas', false);
        console.log('   ⚠️ Algumas funcionalidades podem não funcionar corretamente');
      }
      
      console.log('   ✅ Conexão validada\n');
    } catch (error) {
      this.addCheck('Conexão Supabase', `❌ ${error.message}`, false);
      throw new Error(`Falha na conexão com Supabase: ${error.message}`);
    }
  }

  async createDirectoryStructure() {
    console.log('📁 Criando estrutura de diretórios...');
    
    const directories = [
      this.config.backupDir,
      path.join(this.config.backupDir, 'temp'),
      './logs'
    ];
    
    for (const dir of directories) {
      try {
        await fs.mkdir(dir, { recursive: true });
        console.log(`   ✅ ${dir}`);
      } catch (error) {
        console.log(`   ❌ Erro ao criar ${dir}: ${error.message}`);
        throw error;
      }
    }
    
    this.addCheck('Estrutura de Diretórios', '✅ Criada', true);
    console.log('   ✅ Estrutura criada\n');
  }

  async createInitialConfig() {
    console.log('⚙️ Criando configurações iniciais...');
    
    // Configuração do agendador
    const schedulerConfig = {
      fullBackup: {
        schedule: "0 2 * * 0", // Domingo às 2:00
        enabled: true,
        retention: 30
      },
      incrementalBackup: {
        schedule: "0 3 * * *", // Todo dia às 3:00
        enabled: true,
        retention: 7
      },
      storageBackup: {
        schedule: "0 4 * * 1", // Segunda às 4:00
        enabled: true,
        retention: 14
      },
      cleanup: {
        schedule: "0 5 * * *", // Todo dia às 5:00
        enabled: true
      },
      integrityCheck: {
        schedule: "0 6 * * 5", // Sexta às 6:00
        enabled: true
      }
    };
    
    const configPath = path.join(this.config.backupDir, 'scheduler-config.json');
    await fs.writeFile(configPath, JSON.stringify(schedulerConfig, null, 2));
    
    this.addCheck('Configuração do Agendador', '✅ Criada', true);
    
    // Arquivo de log inicial
    const logPath = './logs/backup.log';
    const initialLog = `# Log do Sistema de Backup - MercadoPromo
# Iniciado em: ${new Date().toISOString()}
# Configuração inicial concluída com sucesso
`;
    
    await fs.writeFile(logPath, initialLog);
    this.addCheck('Arquivo de Log', '✅ Inicializado', true);
    
    console.log('   ✅ Configurações criadas\n');
  }

  async runBasicTests() {
    console.log('🧪 Executando testes básicos...');
    
    try {
      // Teste de criação de backup ID
      const BackupManager = require('./backup-manager');
      const backup = new BackupManager();
      const backupId = backup.generateBackupId();
      
      if (backupId && backupId.startsWith('backup-')) {
        this.addCheck('Geração de Backup ID', '✅ Funcionando', true);
      } else {
        this.addCheck('Geração de Backup ID', '❌ Falha', false);
      }
      
      // Teste de estrutura de diretórios
      const testBackupPath = path.join(this.config.backupDir, 'test-' + Date.now());
      await fs.mkdir(testBackupPath, { recursive: true });
      await fs.rmdir(testBackupPath);
      
      this.addCheck('Criação de Diretórios', '✅ Funcionando', true);
      
      // Teste de escrita de arquivos
      const testFile = path.join(this.config.backupDir, 'test.json');
      await fs.writeFile(testFile, JSON.stringify({ test: true }));
      await fs.unlink(testFile);
      
      this.addCheck('Escrita de Arquivos', '✅ Funcionando', true);
      
      console.log('   ✅ Testes básicos concluídos\n');
    } catch (error) {
      console.log(`   ❌ Erro nos testes: ${error.message}\n`);
      throw error;
    }
  }

  addCheck(name, status, success) {
    this.checks.push({ name, status, success });
  }

  async displaySummary() {
    console.log('📊 Resumo da Configuração:');
    console.log('=' .repeat(50));
    
    this.checks.forEach(check => {
      console.log(`${check.name.padEnd(25)} ${check.status}`);
    });
    
    console.log('=' .repeat(50));
    
    const successful = this.checks.filter(c => c.success).length;
    const total = this.checks.length;
    
    console.log(`Status: ${successful}/${total} verificações bem-sucedidas`);
    
    if (successful === total) {
      console.log('🎯 Sistema pronto para uso!');
    } else {
      console.log('⚠️ Algumas verificações falharam. Revisar configurações.');
    }
    
    // Informações do sistema
    console.log('\n📋 Informações do Sistema:');
    console.log(`   Diretório de Backup: ${this.config.backupDir}`);
    console.log(`   URL Supabase: ${this.config.supabaseUrl}`);
    console.log(`   Node.js: ${process.version}`);
    console.log(`   Plataforma: ${process.platform}`);
    
    // Comandos úteis
    console.log('\n🛠️ Comandos Úteis:');
    console.log('   npm run backup:full        # Backup completo');
    console.log('   npm run backup:incremental # Backup incremental');
    console.log('   npm run backup:storage     # Backup de storage');
    console.log('   npm run scheduler          # Iniciar agendador');
    console.log('   npm test                   # Executar testes');
  }
}

// Executar setup se chamado diretamente
if (require.main === module) {
  const setup = new SetupManager();
  setup.run().catch(error => {
    console.error('Falha na configuração:', error);
    process.exit(1);
  });
}

module.exports = SetupManager;
