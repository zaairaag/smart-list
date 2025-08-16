#!/usr/bin/env node

/**
 * Sistema de Backup Incremental para Supabase - Projeto MercadoPromo
 * 
 * Este sistema realiza backup incremental baseado em:
 * - Timestamps de updated_at das tabelas
 * - Logs de auditoria para mudanças críticas
 * - Comparação de checksums para detectar alterações
 * - Backup apenas dos dados modificados desde o último backup
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

const SUPABASE_URL = 'https://keptdcczjdagiivizncx.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const BACKUP_DIR = process.env.BACKUP_DIR || './backups';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

class IncrementalBackupManager {
  constructor() {
    this.backupId = this.generateBackupId();
    this.backupPath = path.join(BACKUP_DIR, this.backupId);
    this.lastBackupTimestamp = null;
    this.metadata = {
      id: this.backupId,
      timestamp: new Date().toISOString(),
      type: 'incremental',
      status: 'started',
      project: 'mercadopromo',
      version: '1.0.0',
      changes: {}
    };
  }

  generateBackupId() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const random = crypto.randomBytes(4).toString('hex');
    return `incremental-${timestamp}-${random}`;
  }

  async initialize() {
    console.log(`🔄 Iniciando backup incremental: ${this.backupId}`);
    
    // Encontrar o último backup
    await this.findLastBackup();
    
    // Criar diretório de backup
    await fs.mkdir(this.backupPath, { recursive: true });
    await fs.mkdir(path.join(this.backupPath, 'changes'), { recursive: true });
    
    console.log(`📁 Diretório criado: ${this.backupPath}`);
    console.log(`⏰ Último backup: ${this.lastBackupTimestamp || 'Nenhum encontrado'}`);
  }

  async findLastBackup() {
    try {
      const backupDirs = await fs.readdir(BACKUP_DIR);
      const backupManifests = [];

      for (const dir of backupDirs) {
        try {
          const manifestPath = path.join(BACKUP_DIR, dir, 'manifest.json');
          const manifestData = await fs.readFile(manifestPath, 'utf8');
          const manifest = JSON.parse(manifestData);
          
          if (manifest.status === 'completed') {
            backupManifests.push(manifest);
          }
        } catch (error) {
          // Ignorar diretórios sem manifest válido
          continue;
        }
      }

      if (backupManifests.length > 0) {
        // Ordenar por timestamp e pegar o mais recente
        backupManifests.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        this.lastBackupTimestamp = backupManifests[0].timestamp;
        this.metadata.basedOn = backupManifests[0].id;
      }
    } catch (error) {
      console.warn('⚠️ Não foi possível encontrar backups anteriores:', error.message);
    }
  }

  async checkTableChanges() {
    console.log('🔍 Verificando mudanças nas tabelas...');
    
    const tables = [
      'profiles', 'categorias', 'unidades', 'supermercados', 'produtos',
      'ofertas', 'listas_compras', 'itens_lista', 'produtos_favoritos',
      'produtos_similares', 'historico_compras', 'avaliacoes_produtos',
      'notificacoes', 'subscription_plans', 'subscriptions', 'payment_methods',
      'admin_audit_logs', 'system_settings'
    ];

    const changes = {};
    let totalChanges = 0;

    for (const table of tables) {
      try {
        console.log(`  🔎 Verificando: ${table}`);
        
        let query = supabase.from(table).select('*');
        
        // Se temos timestamp do último backup, filtrar apenas registros modificados
        if (this.lastBackupTimestamp) {
          // Verificar se a tabela tem coluna updated_at
          const { data: columns } = await supabase.rpc('exec_sql', {
            sql: `
              SELECT column_name 
              FROM information_schema.columns 
              WHERE table_name = '${table}' 
              AND table_schema = 'public' 
              AND column_name IN ('updated_at', 'created_at');
            `
          });

          if (columns && columns.some(col => col.column_name === 'updated_at')) {
            query = query.gte('updated_at', this.lastBackupTimestamp);
          } else if (columns && columns.some(col => col.column_name === 'created_at')) {
            query = query.gte('created_at', this.lastBackupTimestamp);
          }
        }

        const { data, error } = await query;

        if (error) {
          console.warn(`  ⚠️ Erro na tabela ${table}:`, error.message);
          continue;
        }

        if (data && data.length > 0) {
          changes[table] = {
            count: data.length,
            data: data,
            timestamp: new Date().toISOString()
          };
          totalChanges += data.length;
          console.log(`  ✅ ${table}: ${data.length} registros modificados`);
        } else {
          console.log(`  ➖ ${table}: Nenhuma mudança`);
        }
      } catch (error) {
        console.error(`  ❌ Erro na tabela ${table}:`, error);
      }
    }

    this.metadata.changes = changes;
    this.metadata.totalChanges = totalChanges;
    
    console.log(`📊 Total de mudanças encontradas: ${totalChanges}`);
    return changes;
  }

  async checkSchemaChanges() {
    console.log('🏗️ Verificando mudanças na estrutura...');
    
    try {
      // Verificar se houve mudanças na estrutura das tabelas
      const { data: currentSchema } = await supabase.rpc('exec_sql', {
        sql: `
          SELECT table_name, column_name, data_type, is_nullable, column_default
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
          ORDER BY table_name, ordinal_position;
        `
      });

      // Calcular checksum da estrutura atual
      const schemaChecksum = crypto
        .createHash('md5')
        .update(JSON.stringify(currentSchema))
        .digest('hex');

      this.metadata.schemaChecksum = schemaChecksum;

      // Se temos backup anterior, comparar checksums
      if (this.metadata.basedOn) {
        try {
          const lastManifestPath = path.join(BACKUP_DIR, this.metadata.basedOn, 'manifest.json');
          const lastManifest = JSON.parse(await fs.readFile(lastManifestPath, 'utf8'));
          
          if (lastManifest.schemaChecksum && lastManifest.schemaChecksum !== schemaChecksum) {
            console.log('🔄 Mudanças na estrutura detectadas');
            this.metadata.schemaChanged = true;
            
            // Salvar estrutura atual
            await this.saveToFile('changes/current_schema.json', currentSchema);
          } else {
            console.log('✅ Estrutura inalterada');
            this.metadata.schemaChanged = false;
          }
        } catch (error) {
          console.warn('⚠️ Não foi possível comparar estrutura:', error.message);
        }
      } else {
        // Primeiro backup, salvar estrutura
        await this.saveToFile('changes/current_schema.json', currentSchema);
        this.metadata.schemaChanged = true;
      }
    } catch (error) {
      console.error('❌ Erro ao verificar estrutura:', error);
    }
  }

  async checkSecurityChanges() {
    console.log('🔒 Verificando mudanças nas políticas de segurança...');
    
    try {
      // Verificar políticas RLS
      const { data: currentPolicies } = await supabase.rpc('exec_sql', {
        sql: `
          SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check 
          FROM pg_policies 
          WHERE schemaname = 'public'
          ORDER BY tablename, policyname;
        `
      });

      const policiesChecksum = crypto
        .createHash('md5')
        .update(JSON.stringify(currentPolicies))
        .digest('hex');

      this.metadata.policiesChecksum = policiesChecksum;

      // Comparar com backup anterior se existir
      if (this.metadata.basedOn) {
        try {
          const lastManifestPath = path.join(BACKUP_DIR, this.metadata.basedOn, 'manifest.json');
          const lastManifest = JSON.parse(await fs.readFile(lastManifestPath, 'utf8'));
          
          if (lastManifest.policiesChecksum && lastManifest.policiesChecksum !== policiesChecksum) {
            console.log('🔄 Mudanças nas políticas detectadas');
            this.metadata.policiesChanged = true;
            await this.saveToFile('changes/current_policies.json', currentPolicies);
          } else {
            console.log('✅ Políticas inalteradas');
            this.metadata.policiesChanged = false;
          }
        } catch (error) {
          console.warn('⚠️ Não foi possível comparar políticas:', error.message);
        }
      } else {
        await this.saveToFile('changes/current_policies.json', currentPolicies);
        this.metadata.policiesChanged = true;
      }
    } catch (error) {
      console.error('❌ Erro ao verificar políticas:', error);
    }
  }

  async saveChanges(changes) {
    console.log('💾 Salvando mudanças...');
    
    for (const [table, changeData] of Object.entries(changes)) {
      await this.saveToFile(`changes/${table}.json`, changeData);
    }
  }

  async saveToFile(relativePath, data) {
    const filePath = path.join(this.backupPath, relativePath);
    const jsonData = JSON.stringify(data, null, 2);
    await fs.writeFile(filePath, jsonData);
  }

  async createBackupManifest() {
    this.metadata.status = 'completed';
    this.metadata.completedAt = new Date().toISOString();
    
    await this.saveToFile('manifest.json', this.metadata);
    console.log('📋 Manifest incremental criado');
  }

  async run() {
    try {
      await this.initialize();
      
      const changes = await this.checkTableChanges();
      await this.checkSchemaChanges();
      await this.checkSecurityChanges();
      
      if (this.metadata.totalChanges > 0 || this.metadata.schemaChanged || this.metadata.policiesChanged) {
        await this.saveChanges(changes);
        await this.createBackupManifest();
        
        console.log(`🎉 Backup incremental concluído: ${this.backupId}`);
        console.log(`📊 Resumo:`);
        console.log(`   - Registros modificados: ${this.metadata.totalChanges}`);
        console.log(`   - Estrutura alterada: ${this.metadata.schemaChanged ? 'Sim' : 'Não'}`);
        console.log(`   - Políticas alteradas: ${this.metadata.policiesChanged ? 'Sim' : 'Não'}`);
      } else {
        console.log('ℹ️ Nenhuma mudança detectada desde o último backup');
        this.metadata.status = 'no_changes';
        await this.createBackupManifest();
      }
      
      return this.backupId;
    } catch (error) {
      console.error('💥 Erro durante o backup incremental:', error);
      this.metadata.status = 'failed';
      this.metadata.error = error.message;
      await this.saveToFile('manifest.json', this.metadata);
      throw error;
    }
  }
}

// Executar backup incremental se chamado diretamente
if (require.main === module) {
  const backup = new IncrementalBackupManager();
  backup.run()
    .then(backupId => {
      console.log(`Backup Incremental ID: ${backupId}`);
      process.exit(0);
    })
    .catch(error => {
      console.error('Falha no backup incremental:', error);
      process.exit(1);
    });
}

module.exports = IncrementalBackupManager;
