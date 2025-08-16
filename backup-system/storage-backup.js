#!/usr/bin/env node

/**
 * Sistema de Backup de Storage para Supabase - Projeto MercadoPromo
 * 
 * Este sistema realiza backup de todos os arquivos armazenados no Supabase Storage:
 * - Download de todos os arquivos dos buckets
 * - Preservação da estrutura de diretórios
 * - Metadados dos arquivos (tamanho, tipo, data de criação)
 * - Verificação de integridade com checksums
 * - Compressão opcional dos arquivos
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const https = require('https');
const http = require('http');

const SUPABASE_URL = 'https://keptdcczjdagiivizncx.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const BACKUP_DIR = process.env.BACKUP_DIR || './backups';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

class StorageBackupManager {
  constructor(backupId) {
    this.backupId = backupId || this.generateBackupId();
    this.backupPath = path.join(BACKUP_DIR, this.backupId, 'storage-files');
    this.metadata = {
      id: this.backupId,
      timestamp: new Date().toISOString(),
      type: 'storage',
      status: 'started',
      buckets: {},
      totalFiles: 0,
      totalSize: 0
    };
  }

  generateBackupId() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const random = crypto.randomBytes(4).toString('hex');
    return `storage-${timestamp}-${random}`;
  }

  async initialize() {
    console.log(`📁 Iniciando backup de storage: ${this.backupId}`);
    
    // Criar diretório de backup
    await fs.mkdir(this.backupPath, { recursive: true });
    
    console.log(`📂 Diretório criado: ${this.backupPath}`);
  }

  async getBuckets() {
    console.log('🗄️ Listando buckets...');
    
    try {
      const { data: buckets, error } = await supabase.storage.listBuckets();
      
      if (error) {
        throw new Error(`Erro ao listar buckets: ${error.message}`);
      }

      console.log(`📋 Encontrados ${buckets.length} buckets:`);
      buckets.forEach(bucket => {
        console.log(`  - ${bucket.name} (${bucket.public ? 'público' : 'privado'})`);
      });

      return buckets;
    } catch (error) {
      console.error('❌ Erro ao obter buckets:', error);
      throw error;
    }
  }

  async listFilesInBucket(bucketName, folder = '') {
    try {
      const { data: files, error } = await supabase.storage
        .from(bucketName)
        .list(folder, {
          limit: 1000,
          sortBy: { column: 'name', order: 'asc' }
        });

      if (error) {
        throw new Error(`Erro ao listar arquivos no bucket ${bucketName}: ${error.message}`);
      }

      let allFiles = [];

      for (const file of files) {
        if (file.id === null) {
          // É uma pasta, listar recursivamente
          const subFiles = await this.listFilesInBucket(bucketName, path.join(folder, file.name));
          allFiles = allFiles.concat(subFiles);
        } else {
          // É um arquivo
          allFiles.push({
            ...file,
            fullPath: folder ? path.join(folder, file.name) : file.name,
            bucket: bucketName
          });
        }
      }

      return allFiles;
    } catch (error) {
      console.error(`❌ Erro ao listar arquivos no bucket ${bucketName}:`, error);
      return [];
    }
  }

  async downloadFile(bucketName, filePath, localPath) {
    try {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .download(filePath);

      if (error) {
        throw new Error(`Erro ao baixar ${filePath}: ${error.message}`);
      }

      // Converter blob para buffer
      const arrayBuffer = await data.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Criar diretório se não existir
      const dir = path.dirname(localPath);
      await fs.mkdir(dir, { recursive: true });

      // Salvar arquivo
      await fs.writeFile(localPath, buffer);

      // Calcular checksum para verificação de integridade
      const checksum = crypto.createHash('md5').update(buffer).digest('hex');

      return {
        size: buffer.length,
        checksum: checksum
      };
    } catch (error) {
      console.error(`❌ Erro ao baixar arquivo ${filePath}:`, error);
      throw error;
    }
  }

  async backupBucket(bucket) {
    console.log(`📦 Fazendo backup do bucket: ${bucket.name}`);
    
    const bucketPath = path.join(this.backupPath, bucket.name);
    await fs.mkdir(bucketPath, { recursive: true });

    // Listar todos os arquivos do bucket
    const files = await this.listFilesInBucket(bucket.name);
    
    console.log(`  📄 Encontrados ${files.length} arquivos`);

    const bucketMetadata = {
      name: bucket.name,
      public: bucket.public,
      files: [],
      totalFiles: files.length,
      totalSize: 0,
      downloadedFiles: 0,
      errors: []
    };

    for (const file of files) {
      try {
        console.log(`    ⬇️ Baixando: ${file.fullPath}`);
        
        const localPath = path.join(bucketPath, file.fullPath);
        const downloadResult = await this.downloadFile(bucket.name, file.fullPath, localPath);

        const fileMetadata = {
          name: file.name,
          fullPath: file.fullPath,
          size: downloadResult.size,
          checksum: downloadResult.checksum,
          lastModified: file.updated_at || file.created_at,
          metadata: file.metadata || {},
          localPath: path.relative(this.backupPath, localPath)
        };

        bucketMetadata.files.push(fileMetadata);
        bucketMetadata.totalSize += downloadResult.size;
        bucketMetadata.downloadedFiles++;

        console.log(`    ✅ ${file.fullPath} (${this.formatBytes(downloadResult.size)})`);
      } catch (error) {
        console.error(`    ❌ Erro ao baixar ${file.fullPath}:`, error.message);
        bucketMetadata.errors.push({
          file: file.fullPath,
          error: error.message,
          timestamp: new Date().toISOString()
        });
      }
    }

    // Salvar metadados do bucket
    await fs.writeFile(
      path.join(bucketPath, '_metadata.json'),
      JSON.stringify(bucketMetadata, null, 2)
    );

    console.log(`  ✅ Bucket ${bucket.name}: ${bucketMetadata.downloadedFiles}/${bucketMetadata.totalFiles} arquivos (${this.formatBytes(bucketMetadata.totalSize)})`);
    
    if (bucketMetadata.errors.length > 0) {
      console.log(`  ⚠️ ${bucketMetadata.errors.length} erros durante o download`);
    }

    return bucketMetadata;
  }

  async backupAllBuckets() {
    console.log('🗂️ Fazendo backup de todos os buckets...');
    
    const buckets = await this.getBuckets();
    
    for (const bucket of buckets) {
      try {
        const bucketMetadata = await this.backupBucket(bucket);
        this.metadata.buckets[bucket.name] = bucketMetadata;
        this.metadata.totalFiles += bucketMetadata.downloadedFiles;
        this.metadata.totalSize += bucketMetadata.totalSize;
      } catch (error) {
        console.error(`❌ Erro no backup do bucket ${bucket.name}:`, error);
        this.metadata.buckets[bucket.name] = {
          name: bucket.name,
          error: error.message,
          timestamp: new Date().toISOString()
        };
      }
    }
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  async createStorageManifest() {
    this.metadata.status = 'completed';
    this.metadata.completedAt = new Date().toISOString();
    this.metadata.formattedSize = this.formatBytes(this.metadata.totalSize);
    
    const manifestPath = path.join(this.backupPath, '../storage-manifest.json');
    await fs.writeFile(manifestPath, JSON.stringify(this.metadata, null, 2));
    
    console.log('📋 Manifest de storage criado');
  }

  async verifyIntegrity() {
    console.log('🔍 Verificando integridade dos arquivos...');
    
    let verifiedFiles = 0;
    let corruptedFiles = 0;

    for (const [bucketName, bucketData] of Object.entries(this.metadata.buckets)) {
      if (bucketData.files) {
        for (const file of bucketData.files) {
          try {
            const localPath = path.join(this.backupPath, file.localPath);
            const fileBuffer = await fs.readFile(localPath);
            const currentChecksum = crypto.createHash('md5').update(fileBuffer).digest('hex');
            
            if (currentChecksum === file.checksum) {
              verifiedFiles++;
            } else {
              console.error(`❌ Arquivo corrompido: ${file.fullPath}`);
              corruptedFiles++;
            }
          } catch (error) {
            console.error(`❌ Erro ao verificar ${file.fullPath}:`, error.message);
            corruptedFiles++;
          }
        }
      }
    }

    console.log(`✅ Verificação concluída: ${verifiedFiles} OK, ${corruptedFiles} corrompidos`);
    
    this.metadata.integrity = {
      verifiedFiles,
      corruptedFiles,
      verificationDate: new Date().toISOString()
    };
  }

  async run() {
    try {
      await this.initialize();
      await this.backupAllBuckets();
      await this.verifyIntegrity();
      await this.createStorageManifest();
      
      console.log(`🎉 Backup de storage concluído: ${this.backupId}`);
      console.log(`📊 Resumo:`);
      console.log(`   - Total de arquivos: ${this.metadata.totalFiles}`);
      console.log(`   - Tamanho total: ${this.metadata.formattedSize}`);
      console.log(`   - Buckets processados: ${Object.keys(this.metadata.buckets).length}`);
      
      return this.backupId;
    } catch (error) {
      console.error('💥 Erro durante o backup de storage:', error);
      this.metadata.status = 'failed';
      this.metadata.error = error.message;
      await this.createStorageManifest();
      throw error;
    }
  }
}

// Executar backup de storage se chamado diretamente
if (require.main === module) {
  const backup = new StorageBackupManager();
  backup.run()
    .then(backupId => {
      console.log(`Storage Backup ID: ${backupId}`);
      process.exit(0);
    })
    .catch(error => {
      console.error('Falha no backup de storage:', error);
      process.exit(1);
    });
}

module.exports = StorageBackupManager;
