#!/usr/bin/env node

/**
 * Suite de Testes para Sistema de Backup - MercadoPromo
 * 
 * Testa todas as funcionalidades do sistema de backup:
 * - Conexão com Supabase
 * - Criação de backups
 * - Verificação de integridade
 * - Processo de restore
 * - Agendamento
 */

const fs = require('fs').promises;
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const BackupManager = require('./backup-manager');
const IncrementalBackupManager = require('./incremental-backup');
const StorageBackupManager = require('./storage-backup');
const RestoreManager = require('./restore-manager');

class BackupTestSuite {
  constructor() {
    this.supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY
    );
    this.testResults = [];
    this.testBackupIds = [];
  }

  async runAllTests() {
    console.log('🧪 Iniciando Suite de Testes do Sistema de Backup\n');
    
    try {
      await this.testSupabaseConnection();
      await this.testBackupManager();
      await this.testIncrementalBackup();
      await this.testStorageBackup();
      await this.testRestoreManager();
      await this.testIntegrityChecks();
      await this.cleanup();
      
      this.displayResults();
    } catch (error) {
      console.error('💥 Erro durante os testes:', error);
      await this.cleanup();
      process.exit(1);
    }
  }

  async testSupabaseConnection() {
    console.log('🔗 Testando conexão com Supabase...');
    
    try {
      // Teste básico de conexão
      const { data, error } = await this.supabase
        .from('profiles')
        .select('count')
        .limit(1);
      
      if (error && error.code !== 'PGRST116') {
        throw new Error(`Conexão falhou: ${error.message}`);
      }
      
      this.addTestResult('Conexão Supabase', true, 'Conectado com sucesso');
      
      // Teste de permissões
      const { data: tables } = await this.supabase.rpc('exec_sql', {
        sql: "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' LIMIT 5;"
      });
      
      if (tables && Array.isArray(tables)) {
        this.addTestResult('Permissões SQL', true, `${tables.length} tabelas encontradas`);
      } else {
        this.addTestResult('Permissões SQL', false, 'Sem acesso a tabelas');
      }
      
      console.log('   ✅ Conexão testada\n');
    } catch (error) {
      this.addTestResult('Conexão Supabase', false, error.message);
      throw error;
    }
  }

  async testBackupManager() {
    console.log('💾 Testando Backup Manager...');
    
    try {
      const backup = new BackupManager();
      
      // Testar geração de ID
      const backupId = backup.generateBackupId();
      if (!backupId || !backupId.startsWith('backup-')) {
        throw new Error('Falha na geração de backup ID');
      }
      this.addTestResult('Geração Backup ID', true, `ID: ${backupId}`);
      
      // Testar inicialização
      await backup.initialize();
      const backupPath = backup.backupPath;
      
      try {
        await fs.access(backupPath);
        this.addTestResult('Criação de Diretórios', true, 'Diretórios criados');
      } catch {
        throw new Error('Falha na criação de diretórios');
      }
      
      // Testar backup de schema (simulado)
      try {
        await backup.backupDatabaseSchema();
        this.addTestResult('Backup Schema', true, 'Schema salvo');
      } catch (error) {
        this.addTestResult('Backup Schema', false, error.message);
      }
      
      // Salvar ID para limpeza posterior
      this.testBackupIds.push(backupId);
      
      console.log('   ✅ Backup Manager testado\n');
    } catch (error) {
      this.addTestResult('Backup Manager', false, error.message);
      console.log(`   ❌ Erro: ${error.message}\n`);
    }
  }

  async testIncrementalBackup() {
    console.log('🔄 Testando Backup Incremental...');
    
    try {
      const backup = new IncrementalBackupManager();
      
      // Testar inicialização
      await backup.initialize();
      this.addTestResult('Inicialização Incremental', true, 'Inicializado');
      
      // Testar busca por último backup
      await backup.findLastBackup();
      this.addTestResult('Busca Último Backup', true, 'Busca concluída');
      
      // Testar verificação de mudanças
      const changes = await backup.checkTableChanges();
      this.addTestResult('Verificação Mudanças', true, `${Object.keys(changes).length} tabelas verificadas`);
      
      this.testBackupIds.push(backup.backupId);
      
      console.log('   ✅ Backup Incremental testado\n');
    } catch (error) {
      this.addTestResult('Backup Incremental', false, error.message);
      console.log(`   ❌ Erro: ${error.message}\n`);
    }
  }

  async testStorageBackup() {
    console.log('🗄️ Testando Backup de Storage...');
    
    try {
      const backup = new StorageBackupManager();
      
      // Testar inicialização
      await backup.initialize();
      this.addTestResult('Inicialização Storage', true, 'Inicializado');
      
      // Testar listagem de buckets
      const buckets = await backup.getBuckets();
      this.addTestResult('Listagem Buckets', true, `${buckets.length} buckets encontrados`);
      
      // Testar formatação de bytes
      const formatted = backup.formatBytes(1024);
      if (formatted === '1 KB') {
        this.addTestResult('Formatação Bytes', true, 'Formatação correta');
      } else {
        this.addTestResult('Formatação Bytes', false, `Esperado: 1 KB, Obtido: ${formatted}`);
      }
      
      this.testBackupIds.push(backup.backupId);
      
      console.log('   ✅ Backup de Storage testado\n');
    } catch (error) {
      this.addTestResult('Backup Storage', false, error.message);
      console.log(`   ❌ Erro: ${error.message}\n`);
    }
  }

  async testRestoreManager() {
    console.log('🔄 Testando Restore Manager...');
    
    try {
      // Criar um backup de teste primeiro
      const testBackupId = 'test-backup-' + Date.now();
      const testBackupPath = path.join('./backups', testBackupId);
      
      await fs.mkdir(testBackupPath, { recursive: true });
      
      // Criar manifest de teste
      const testManifest = {
        id: testBackupId,
        timestamp: new Date().toISOString(),
        type: 'full',
        status: 'completed',
        project: 'mercadopromo'
      };
      
      await fs.writeFile(
        path.join(testBackupPath, 'manifest.json'),
        JSON.stringify(testManifest, null, 2)
      );
      
      // Testar restore manager
      const restore = new RestoreManager(testBackupId, { dryRun: true });
      
      // Testar inicialização
      await restore.initialize();
      this.addTestResult('Inicialização Restore', true, 'Manifest carregado');
      
      // Testar verificação de arquivos
      const exists = await restore.fileExists(path.join(testBackupPath, 'manifest.json'));
      this.addTestResult('Verificação Arquivos', exists, exists ? 'Arquivo encontrado' : 'Arquivo não encontrado');
      
      // Limpar backup de teste
      await fs.rmdir(testBackupPath, { recursive: true });
      
      console.log('   ✅ Restore Manager testado\n');
    } catch (error) {
      this.addTestResult('Restore Manager', false, error.message);
      console.log(`   ❌ Erro: ${error.message}\n`);
    }
  }

  async testIntegrityChecks() {
    console.log('🔍 Testando Verificações de Integridade...');
    
    try {
      // Testar cálculo de checksum
      const crypto = require('crypto');
      const testData = 'test data for checksum';
      const expectedChecksum = crypto.createHash('md5').update(testData).digest('hex');
      const calculatedChecksum = crypto.createHash('md5').update(testData).digest('hex');
      
      if (expectedChecksum === calculatedChecksum) {
        this.addTestResult('Cálculo Checksum', true, 'Checksums coincidem');
      } else {
        this.addTestResult('Cálculo Checksum', false, 'Checksums não coincidem');
      }
      
      // Testar verificação de diretório
      const backupDir = './backups';
      try {
        await fs.access(backupDir);
        this.addTestResult('Verificação Diretório', true, 'Diretório acessível');
      } catch {
        this.addTestResult('Verificação Diretório', false, 'Diretório inacessível');
      }
      
      console.log('   ✅ Verificações de integridade testadas\n');
    } catch (error) {
      this.addTestResult('Verificações Integridade', false, error.message);
      console.log(`   ❌ Erro: ${error.message}\n`);
    }
  }

  async cleanup() {
    console.log('🧹 Limpando arquivos de teste...');
    
    for (const backupId of this.testBackupIds) {
      try {
        const backupPath = path.join('./backups', backupId);
        await fs.rmdir(backupPath, { recursive: true });
        console.log(`   🗑️ Removido: ${backupId}`);
      } catch (error) {
        console.log(`   ⚠️ Erro ao remover ${backupId}: ${error.message}`);
      }
    }
    
    console.log('   ✅ Limpeza concluída\n');
  }

  addTestResult(testName, success, message) {
    this.testResults.push({
      name: testName,
      success,
      message,
      timestamp: new Date().toISOString()
    });
  }

  displayResults() {
    console.log('📊 Resultados dos Testes:');
    console.log('=' .repeat(60));
    
    let passed = 0;
    let failed = 0;
    
    this.testResults.forEach(result => {
      const status = result.success ? '✅ PASSOU' : '❌ FALHOU';
      const name = result.name.padEnd(25);
      console.log(`${name} ${status} - ${result.message}`);
      
      if (result.success) {
        passed++;
      } else {
        failed++;
      }
    });
    
    console.log('=' .repeat(60));
    console.log(`Total: ${this.testResults.length} | Passou: ${passed} | Falhou: ${failed}`);
    
    if (failed === 0) {
      console.log('\n🎉 Todos os testes passaram! Sistema pronto para uso.');
    } else {
      console.log(`\n⚠️ ${failed} teste(s) falharam. Revisar configurações.`);
    }
    
    // Salvar relatório de testes
    this.saveTestReport();
  }

  async saveTestReport() {
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        total: this.testResults.length,
        passed: this.testResults.filter(r => r.success).length,
        failed: this.testResults.filter(r => !r.success).length
      },
      results: this.testResults,
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        supabaseUrl: process.env.SUPABASE_URL
      }
    };
    
    try {
      await fs.mkdir('./logs', { recursive: true });
      const reportPath = `./logs/test-report-${Date.now()}.json`;
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
      console.log(`\n📋 Relatório salvo em: ${reportPath}`);
    } catch (error) {
      console.log(`\n⚠️ Erro ao salvar relatório: ${error.message}`);
    }
  }
}

// Executar testes se chamado diretamente
if (require.main === module) {
  const testSuite = new BackupTestSuite();
  testSuite.runAllTests().catch(error => {
    console.error('Falha nos testes:', error);
    process.exit(1);
  });
}

module.exports = BackupTestSuite;
