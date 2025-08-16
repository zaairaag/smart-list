#!/usr/bin/env node

/**
 * Sistema de Agendamento de Backups para Supabase - Projeto MercadoPromo
 * 
 * Este sistema gerencia a execução automática de backups:
 * - Agendamento de backups completos e incrementais
 * - Rotação automática de backups antigos
 * - Notificações de sucesso/falha
 * - Monitoramento de espaço em disco
 * - Verificação de integridade periódica
 * - Limpeza automática de backups expirados
 */

const cron = require('node-cron');
const fs = require('fs').promises;
const path = require('path');
const nodemailer = require('nodemailer');

const BackupManager = require('./backup-manager');
const IncrementalBackupManager = require('./incremental-backup');
const StorageBackupManager = require('./storage-backup');

const BACKUP_DIR = process.env.BACKUP_DIR || './backups';
const NOTIFICATION_EMAIL = process.env.NOTIFICATION_EMAIL;
const SMTP_CONFIG = {
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
};

class BackupScheduler {
  constructor() {
    this.jobs = new Map();
    this.config = {
      // Backup completo: todo domingo às 2:00
      fullBackup: {
        schedule: '0 2 * * 0',
        enabled: true,
        retention: 30 // dias
      },
      // Backup incremental: todo dia às 3:00
      incrementalBackup: {
        schedule: '0 3 * * *',
        enabled: true,
        retention: 7 // dias
      },
      // Backup de storage: toda segunda às 4:00
      storageBackup: {
        schedule: '0 4 * * 1',
        enabled: true,
        retention: 14 // dias
      },
      // Limpeza de backups antigos: todo dia às 5:00
      cleanup: {
        schedule: '0 5 * * *',
        enabled: true
      },
      // Verificação de integridade: toda sexta às 6:00
      integrityCheck: {
        schedule: '0 6 * * 5',
        enabled: true
      }
    };
    this.emailTransporter = null;
  }

  async initialize() {
    console.log('🕐 Inicializando agendador de backups...');
    
    // Criar diretório de backups se não existir
    await fs.mkdir(BACKUP_DIR, { recursive: true });
    
    // Configurar email se disponível
    if (NOTIFICATION_EMAIL && SMTP_CONFIG.host) {
      try {
        this.emailTransporter = nodemailer.createTransporter(SMTP_CONFIG);
        await this.emailTransporter.verify();
        console.log('📧 Notificações por email configuradas');
      } catch (error) {
        console.warn('⚠️ Erro ao configurar email:', error.message);
      }
    }

    // Carregar configuração personalizada se existir
    await this.loadConfig();
    
    console.log('✅ Agendador inicializado');
  }

  async loadConfig() {
    try {
      const configPath = path.join(BACKUP_DIR, 'scheduler-config.json');
      const configData = await fs.readFile(configPath, 'utf8');
      const customConfig = JSON.parse(configData);
      
      this.config = { ...this.config, ...customConfig };
      console.log('📋 Configuração personalizada carregada');
    } catch (error) {
      // Usar configuração padrão
      console.log('📋 Usando configuração padrão');
    }
  }

  async saveConfig() {
    const configPath = path.join(BACKUP_DIR, 'scheduler-config.json');
    await fs.writeFile(configPath, JSON.stringify(this.config, null, 2));
  }

  async sendNotification(subject, message, isError = false) {
    console.log(`📧 ${subject}: ${message}`);
    
    if (this.emailTransporter && NOTIFICATION_EMAIL) {
      try {
        await this.emailTransporter.sendMail({
          from: SMTP_CONFIG.auth.user,
          to: NOTIFICATION_EMAIL,
          subject: `[MercadoPromo Backup] ${subject}`,
          text: message,
          html: `
            <h3>${subject}</h3>
            <p>${message}</p>
            <hr>
            <small>Sistema de Backup Automático - MercadoPromo</small>
          `
        });
      } catch (error) {
        console.error('❌ Erro ao enviar email:', error.message);
      }
    }
  }

  async executeFullBackup() {
    console.log('🔄 Executando backup completo agendado...');
    
    try {
      const backup = new BackupManager();
      const backupId = await backup.run();
      
      await this.sendNotification(
        'Backup Completo - Sucesso',
        `Backup completo executado com sucesso.\nID: ${backupId}\nData: ${new Date().toISOString()}`
      );
      
      return backupId;
    } catch (error) {
      await this.sendNotification(
        'Backup Completo - Falha',
        `Erro durante backup completo:\n${error.message}\nData: ${new Date().toISOString()}`,
        true
      );
      throw error;
    }
  }

  async executeIncrementalBackup() {
    console.log('🔄 Executando backup incremental agendado...');
    
    try {
      const backup = new IncrementalBackupManager();
      const backupId = await backup.run();
      
      await this.sendNotification(
        'Backup Incremental - Sucesso',
        `Backup incremental executado com sucesso.\nID: ${backupId}\nData: ${new Date().toISOString()}`
      );
      
      return backupId;
    } catch (error) {
      await this.sendNotification(
        'Backup Incremental - Falha',
        `Erro durante backup incremental:\n${error.message}\nData: ${new Date().toISOString()}`,
        true
      );
      throw error;
    }
  }

  async executeStorageBackup() {
    console.log('🔄 Executando backup de storage agendado...');
    
    try {
      const backup = new StorageBackupManager();
      const backupId = await backup.run();
      
      await this.sendNotification(
        'Backup Storage - Sucesso',
        `Backup de storage executado com sucesso.\nID: ${backupId}\nData: ${new Date().toISOString()}`
      );
      
      return backupId;
    } catch (error) {
      await this.sendNotification(
        'Backup Storage - Falha',
        `Erro durante backup de storage:\n${error.message}\nData: ${new Date().toISOString()}`,
        true
      );
      throw error;
    }
  }

  async cleanupOldBackups() {
    console.log('🧹 Executando limpeza de backups antigos...');
    
    try {
      const backupDirs = await fs.readdir(BACKUP_DIR);
      let deletedCount = 0;
      let totalSize = 0;

      for (const dir of backupDirs) {
        try {
          const manifestPath = path.join(BACKUP_DIR, dir, 'manifest.json');
          const manifestData = await fs.readFile(manifestPath, 'utf8');
          const manifest = JSON.parse(manifestData);
          
          const backupDate = new Date(manifest.timestamp);
          const now = new Date();
          const ageInDays = (now - backupDate) / (1000 * 60 * 60 * 24);
          
          let shouldDelete = false;
          let retentionDays = 30; // padrão
          
          // Determinar período de retenção baseado no tipo
          if (manifest.type === 'full') {
            retentionDays = this.config.fullBackup.retention;
          } else if (manifest.type === 'incremental') {
            retentionDays = this.config.incrementalBackup.retention;
          } else if (manifest.type === 'storage') {
            retentionDays = this.config.storageBackup.retention;
          }
          
          if (ageInDays > retentionDays) {
            shouldDelete = true;
          }
          
          if (shouldDelete) {
            const backupPath = path.join(BACKUP_DIR, dir);
            const stats = await this.getDirectorySize(backupPath);
            totalSize += stats.size;
            
            await this.deleteDirectory(backupPath);
            deletedCount++;
            
            console.log(`  🗑️ Removido: ${dir} (${this.formatBytes(stats.size)})`);
          }
        } catch (error) {
          console.warn(`  ⚠️ Erro ao processar ${dir}: ${error.message}`);
        }
      }

      const message = `Limpeza concluída.\nBackups removidos: ${deletedCount}\nEspaço liberado: ${this.formatBytes(totalSize)}`;
      
      await this.sendNotification('Limpeza de Backups', message);
      
      console.log(`✅ ${message}`);
    } catch (error) {
      await this.sendNotification(
        'Limpeza de Backups - Falha',
        `Erro durante limpeza: ${error.message}`,
        true
      );
      throw error;
    }
  }

  async getDirectorySize(dirPath) {
    let totalSize = 0;
    let fileCount = 0;
    
    const items = await fs.readdir(dirPath, { withFileTypes: true });
    
    for (const item of items) {
      const itemPath = path.join(dirPath, item.name);
      
      if (item.isDirectory()) {
        const subStats = await this.getDirectorySize(itemPath);
        totalSize += subStats.size;
        fileCount += subStats.files;
      } else {
        const stats = await fs.stat(itemPath);
        totalSize += stats.size;
        fileCount++;
      }
    }
    
    return { size: totalSize, files: fileCount };
  }

  async deleteDirectory(dirPath) {
    const items = await fs.readdir(dirPath, { withFileTypes: true });
    
    for (const item of items) {
      const itemPath = path.join(dirPath, item.name);
      
      if (item.isDirectory()) {
        await this.deleteDirectory(itemPath);
      } else {
        await fs.unlink(itemPath);
      }
    }
    
    await fs.rmdir(dirPath);
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  async checkIntegrity() {
    console.log('🔍 Executando verificação de integridade...');
    
    try {
      const backupDirs = await fs.readdir(BACKUP_DIR);
      let checkedBackups = 0;
      let corruptedBackups = 0;
      
      for (const dir of backupDirs) {
        try {
          const manifestPath = path.join(BACKUP_DIR, dir, 'manifest.json');
          const manifestData = await fs.readFile(manifestPath, 'utf8');
          const manifest = JSON.parse(manifestData);
          
          if (manifest.status === 'completed') {
            // Verificar se todos os arquivos esperados existem
            const expectedFiles = [
              'schema/tables.json',
              'data',
              'security/rls_policies.json'
            ];
            
            let isValid = true;
            for (const file of expectedFiles) {
              const filePath = path.join(BACKUP_DIR, dir, file);
              try {
                await fs.access(filePath);
              } catch {
                isValid = false;
                break;
              }
            }
            
            if (!isValid) {
              corruptedBackups++;
              console.log(`  ❌ Backup corrompido: ${dir}`);
            } else {
              console.log(`  ✅ Backup íntegro: ${dir}`);
            }
            
            checkedBackups++;
          }
        } catch (error) {
          console.warn(`  ⚠️ Erro ao verificar ${dir}: ${error.message}`);
        }
      }
      
      const message = `Verificação de integridade concluída.\nBackups verificados: ${checkedBackups}\nBackups corrompidos: ${corruptedBackups}`;
      
      await this.sendNotification(
        'Verificação de Integridade',
        message,
        corruptedBackups > 0
      );
      
      console.log(`✅ ${message}`);
    } catch (error) {
      await this.sendNotification(
        'Verificação de Integridade - Falha',
        `Erro durante verificação: ${error.message}`,
        true
      );
      throw error;
    }
  }

  scheduleJobs() {
    console.log('📅 Agendando tarefas...');
    
    // Backup completo
    if (this.config.fullBackup.enabled) {
      const job = cron.schedule(this.config.fullBackup.schedule, () => {
        this.executeFullBackup().catch(console.error);
      }, { scheduled: false });
      
      this.jobs.set('fullBackup', job);
      console.log(`  ✅ Backup completo: ${this.config.fullBackup.schedule}`);
    }

    // Backup incremental
    if (this.config.incrementalBackup.enabled) {
      const job = cron.schedule(this.config.incrementalBackup.schedule, () => {
        this.executeIncrementalBackup().catch(console.error);
      }, { scheduled: false });
      
      this.jobs.set('incrementalBackup', job);
      console.log(`  ✅ Backup incremental: ${this.config.incrementalBackup.schedule}`);
    }

    // Backup de storage
    if (this.config.storageBackup.enabled) {
      const job = cron.schedule(this.config.storageBackup.schedule, () => {
        this.executeStorageBackup().catch(console.error);
      }, { scheduled: false });
      
      this.jobs.set('storageBackup', job);
      console.log(`  ✅ Backup storage: ${this.config.storageBackup.schedule}`);
    }

    // Limpeza
    if (this.config.cleanup.enabled) {
      const job = cron.schedule(this.config.cleanup.schedule, () => {
        this.cleanupOldBackups().catch(console.error);
      }, { scheduled: false });
      
      this.jobs.set('cleanup', job);
      console.log(`  ✅ Limpeza: ${this.config.cleanup.schedule}`);
    }

    // Verificação de integridade
    if (this.config.integrityCheck.enabled) {
      const job = cron.schedule(this.config.integrityCheck.schedule, () => {
        this.checkIntegrity().catch(console.error);
      }, { scheduled: false });
      
      this.jobs.set('integrityCheck', job);
      console.log(`  ✅ Verificação: ${this.config.integrityCheck.schedule}`);
    }
  }

  start() {
    console.log('🚀 Iniciando agendador...');
    
    this.jobs.forEach((job, name) => {
      job.start();
      console.log(`  ▶️ ${name} iniciado`);
    });
    
    console.log('✅ Agendador ativo');
  }

  stop() {
    console.log('⏹️ Parando agendador...');
    
    this.jobs.forEach((job, name) => {
      job.stop();
      console.log(`  ⏸️ ${name} parado`);
    });
    
    console.log('✅ Agendador parado');
  }

  async run() {
    try {
      await this.initialize();
      this.scheduleJobs();
      this.start();
      
      // Manter o processo ativo
      console.log('🔄 Agendador em execução. Pressione Ctrl+C para parar.');
      
      process.on('SIGINT', () => {
        console.log('\n⏹️ Recebido sinal de parada...');
        this.stop();
        process.exit(0);
      });
      
      // Manter o processo vivo
      setInterval(() => {
        // Heartbeat
      }, 60000);
      
    } catch (error) {
      console.error('💥 Erro no agendador:', error);
      throw error;
    }
  }
}

// Executar agendador se chamado diretamente
if (require.main === module) {
  const scheduler = new BackupScheduler();
  scheduler.run().catch(error => {
    console.error('Falha no agendador:', error);
    process.exit(1);
  });
}

module.exports = BackupScheduler;
