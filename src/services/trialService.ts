import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import type { TrialConfig, TrialStatus, TrialResourceUsage } from '@/types/trial';
import { TrialResourceType } from '@/types/trial';
import type { UserWithClassification, UserClassification } from '@/types';

// Interface atualizada para usar a nova classificação unificada
export interface UserWithStatus {
  user_id: string;
  display_name: string;
  email: string;
  role: string;
  account_status: string;
  subscription_status: string;
  trial_start_date: string | null;
  trial_end_date: string | null;
  created_at: string;
  user_classification: UserClassification;
  classification_display: string;
  // Propriedade status para compatibilidade com frontend (mapeada da classificação)
  status: string;
  // Propriedades adicionais para compatibilidade com o frontend
  id: string;
  avatar_url: string | null;
  user_email: string;
  total_listas: number;
  // Campos de perfil pessoal
  whatsapp: string | null;
  cpf: string | null;
}

export interface TrialAnalytics {
  users: UserWithStatus[];
}

export interface TrialSyncResult {
  user_id: string;
  action: string;
  success: boolean;
  message?: string;
}

/**
 * TrialService
 * Gerencia a lógica de negócio para o período de teste (trial).
 * Centraliza chamadas RPC, aplica cache e formata dados para o frontend.
 */
export class TrialService extends ServiceBase {
  private static instance: TrialService;
  private trialConfig: TrialConfig | null = null;
  private lastConfigFetch: number | null = null;

  private constructor() {
    super();
  }

  public static getInstance(): TrialService {
    if (!TrialService.instance) {
      TrialService.instance = new TrialService();
    }
    return TrialService.instance;
  }

  /**
   * Busca a configuração de trial, com cache de 5 minutos.
   */
  async getTrialConfig(forceRefresh = false): Promise<ServiceResult<TrialConfig>> {
    return this.executeQuery(async () => {
      const now = Date.now();
      const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

      // Usar cache se disponível e não forçar refresh
      if (!forceRefresh && this.trialConfig && this.lastConfigFetch && (now - this.lastConfigFetch) < CACHE_DURATION) {
        logger.info('Usando configuração de trial do cache.', { config: this.trialConfig }, 'CACHE');
        return this.trialConfig;
      }

      try {
        // Buscar configurações da tabela trial_configs
        const { data: configData, error } = await supabase
          .from('trial_configs')
          .select('key, value');

        if (error) {
          console.error('❌ [trialService] Erro ao buscar configurações:', error);
          throw new Error(`Erro ao carregar configurações: ${error.message}`);
        }

        // Configuração padrão como fallback
        const defaultConfig: TrialConfig = {
          trial_days: 30,
          trial_max_lists: 10,
          trial_max_items_per_list: 50,
          trial_max_favorites: 50,
          trial_allow_sharing: true,
          trial_allow_export: false,
          trial_max_price_alerts: 10,
          trial_enabled: true,
        };

        // Mesclar configurações do banco com padrões
        const config: TrialConfig = { ...defaultConfig };
        
        if (configData && configData.length > 0) {
          configData.forEach((row: { key: string; value: any }) => {
            const key = row.key as keyof TrialConfig;
            if (key in config) {
              // Converter valor JSONB para o tipo correto
              if (typeof config[key] === 'number') {
                (config as any)[key] = Number(row.value);
              } else if (typeof config[key] === 'boolean') {
                (config as any)[key] = Boolean(row.value);
              } else {
                (config as any)[key] = row.value;
              }
            }
          });

        } else {
          console.log('⚠️ [trialService] Nenhuma configuração encontrada no banco, usando padrões');
        }

        this.trialConfig = config;
        this.lastConfigFetch = now;
        logger.info('Configuração de trial carregada do banco.', { config }, 'DATABASE');
        return { data: config };
      } catch (error) {
        console.error('❌ [trialService] Erro ao carregar configurações, usando padrões:', error);
        
        // Em caso de erro, usar configuração padrão
        const config: TrialConfig = {
          trial_days: 30,
          trial_max_lists: 10,
          trial_max_items_per_list: 50,
          trial_max_favorites: 50,
          trial_allow_sharing: true,
          trial_allow_export: false,
          trial_max_price_alerts: 20,
          trial_enabled: true,
        };

        this.trialConfig = config;
        this.lastConfigFetch = now;
        logger.info('Configuração de trial carregada (padrão por erro).', { config }, 'DATABASE');
        return { data: config };
      }
    }, 'getTrialConfig');
  }

  /**
   * Obtém a lista de todos os usuários com classificação unificada.
   * Usa diretamente a função SQL de classificação para garantir consistência.
   */
  async getTrialAnalytics(forceRefresh = false): Promise<ServiceResult<TrialAnalytics>> {
    return this.executeQuery(async () => {
      try {
        console.log(`📊 [trialService] getTrialAnalytics - forceRefresh: ${forceRefresh}`);
        console.log(`📊 [trialService] Timestamp da chamada: ${new Date().toISOString()}`);
        
        // Usar a RPC que inclui o email do usuário
        // Adicionar timestamp para forçar nova consulta se necessário
        const rpcCall = forceRefresh 
          ? supabase.rpc('get_users_with_email_for_admin', {})
          : supabase.rpc('get_users_with_email_for_admin');
            
        console.log(`📊 [trialService] Executando RPC call...`);
        const { data, error } = await rpcCall;
        
        console.log(`📊 [trialService] Dados recebidos do RPC:`, data?.length || 0, 'usuários');
        console.log(`📊 [trialService] Erro do RPC:`, error);
        
        if (error) {
          throw new Error(`Erro ao carregar usuários com email: ${error.message}`);
        }
        
        const profiles = data as UserWithClassification[];
        
        // Mapear para o formato esperado pelo frontend, incluindo campos adicionais
        const users: UserWithStatus[] = await Promise.all(
          (profiles || []).map(async (profile) => {
            // Buscar estatísticas básicas do usuário
            const [listasResult] = await Promise.all([
              supabase
                .from('listas_compras')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', profile.user_id)
            ]);
            
            // Mapear classificação para status compatível com frontend
            const mapClassificationToStatus = (classification: string): string => {
              switch (classification) {
                case 'ADMIN': return 'admin';
                case 'TRIAL_ATIVO': return 'testing';
                case 'TRIAL_EXPIRADO': return 'trial_expired';
                case 'PAGO_ATIVO': return 'premium';
                case 'PAGO_INATIVO': return 'premium'; // Ainda é premium, mas inativo
                default: return 'unknown';
              }
            };

            // Normalizar subscription_status para não usar 'free' na UI admin
            const normalizeSubscriptionStatus = (
              raw: string | null | undefined,
              classification: string
            ): 'trial' | 'premium' => {
              if (raw === 'premium') return 'premium';
              // Para qualquer outro caso (inclui 'free' ou null), decidir pelo classificador
              switch (classification) {
                case 'PAGO_ATIVO':
                case 'PAGO_INATIVO':
                  return 'premium';
                default:
                  // TRIAL_ATIVO ou TRIAL_EXPIRADO e demais caem em 'trial'
                  return 'trial';
              }
            };



            const userWithStatus = {
              user_id: profile.user_id,
              display_name: profile.display_name || '',
              email: (profile as any).user_email || '',
              role: profile.role || 'user',
              account_status: profile.account_status || 'active',
              subscription_status: normalizeSubscriptionStatus(profile.subscription_status, profile.user_classification),
              trial_start_date: profile.trial_start_date,
              trial_end_date: profile.trial_end_date,
              created_at: profile.created_at,
              user_classification: profile.user_classification,
              classification_display: profile.classification_display,
              // Mapear classificação para status compatível com frontend
              status: mapClassificationToStatus(profile.user_classification),
              // Propriedades adicionais que o frontend espera
              id: profile.user_id, // Alias para user_id
              avatar_url: profile.avatar_url || null,
              user_email: (profile as any).user_email || '',
              total_listas: listasResult.count || 0,
              // Incluir campos de perfil pessoal
              whatsapp: profile.whatsapp || null,
              cpf: profile.cpf || null
            };



            return userWithStatus;
          })
        );
        

        
        // Retornar no formato que o executeQuery espera (com propriedade data)
        const trialAnalytics: TrialAnalytics = { users };
        return { data: trialAnalytics };
      } catch (error) {
        console.error('❌ [trialService] Erro em getTrialAnalytics:', error);
        throw error;
      }
    }, 'getTrialAnalytics');
  }

  /**
   * Mapeia o status do usuário para o formato unificado esperado pelo frontend.
   */
  private mapToUnifiedStatus(usuario: import('./usuariosService').UsuarioAdmin): 'admin' | 'premium' | 'testing' | 'trial_expired' | 'suspended' {
    // Lógica de prioridade: Admin > Premium > Suspended > Expired > Trial
    if (usuario.role === 'admin' || usuario.user_email?.includes('admin') || usuario.display_name?.toLowerCase().includes('admin')) {
      return 'admin';
    }
    
    if (usuario.subscription_status === 'premium' || usuario.subscription_status === 'active') {
      return 'premium';
    }
    
    if (usuario.account_status === 'suspended') {
    // Se estiver bloqueado, decidir entre 'trial_expired' (quando o trial acabou)
    // ou 'suspended' (bloqueada por outro motivo ou trial ainda vigente)
    const now = new Date();
    const trialEnd = usuario.trial_end_date ? new Date(usuario.trial_end_date) : null;
    const expirou = !!(trialEnd && !isNaN(trialEnd.getTime()) && trialEnd < now);
    return expirou ? 'trial_expired' : 'suspended';
  }
    
    if (usuario.subscription_status === 'trial') {
      // Verificar se o trial expirou baseado nos dias restantes
      if (usuario.dias_teste_restantes !== undefined && usuario.dias_teste_restantes <= 0) {
        return 'trial_expired';
      }
      return 'testing';
    }
    
    return 'trial_expired'; // Padrão para casos não cobertos
  }

  /**
   * Processa trials expirados. Função administrativa.
   */
  async processExpiredTrials(): Promise<ServiceResult<TrialSyncResult[]>> {
    return this.executeQuery(async () => {
      // Placeholder - implementar quando a RPC estiver disponível
      logger.warn('processExpiredTrials é um placeholder - RPC não implementada ainda.');
      return [];
    }, 'processExpiredTrials');
  }

  /**
   * Atualiza uma configuração específica do trial no banco de dados
   */
  async updateTrialConfig(key: keyof TrialConfig, value: number | boolean): Promise<ServiceResult<void>> {
    try {
      console.log(`🔧 [trialService] Atualizando configuração ${key} para:`, value);
      
      // 1. Salvar configuração na tabela trial_configs
      console.log(`🔧 [trialService] Preparando upsert para ${key}:`, { key, value, type: typeof value });
      
      const { error: configError } = await supabase
        .from('trial_configs')
        .upsert({
          key: key,
          value: value,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'key'
        });

      if (configError) {
        console.error(`❌ [trialService] Erro ao salvar configuração ${key}:`, configError);
        throw new Error(`Erro ao salvar configuração ${key}: ${configError.message}`);
      }



      // 2. Se alterou trial_days, atualizar usuários existentes em trial
      if (key === 'trial_days' && typeof value === 'number') {
        console.log(`🔄 [trialService] Atualizando trial_end_date para usuários ativos com ${value} dias`);
        
        const { error: updateError } = await supabase.rpc('update_trial_duration_for_active_users', {
          new_trial_days: value
        });

        if (updateError) {
          console.error(`❌ [trialService] Erro ao atualizar usuários:`, updateError);
          throw new Error(`Erro ao atualizar usuários existentes: ${updateError.message}`);
        }


      }

      // 3. Limpar cache para forçar reload das configurações
      this.trialConfig = null;
      this.lastConfigFetch = null;

      return this.success(undefined);
    } catch (error) {
      console.error(`❌ [trialService] Erro em updateTrialConfig:`, error);
      return this.handleError(error, 'updateTrialConfig');
    }
  }

  /**
   * Obtém o status completo do trial de um usuário específico.
   */
  async getTrialStatus(userId: string): Promise<ServiceResult<TrialStatus>> {
    return this.executeQuery(async () => {
      try {


        // 1. Buscar dados básicos do usuário 
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)  // userId vem do Supabase Auth e corresponde ao user_id na tabela profiles
          .maybeSingle();

        if (profileError) {
          console.error('❌ [trialService] Erro ao buscar perfil:', profileError);
          throw new Error(`Erro ao buscar perfil: ${profileError.message}`);
        }

        if (!profile) {
          throw new Error('Usuário não encontrado');
        }



        // 2. Determinar se é usuário trial e calcular dias restantes baseado apenas no profiles
        const now = new Date();
        let isTrialUser = false;
        let daysRemaining = 0;
        let startDate = new Date();
        let endDate = new Date();
        let planName = 'Gratuito';

        // Determinar status baseado nos campos do perfil
        if (profile.subscription_status === 'trial' || profile.subscription_status === 'free') {
          isTrialUser = true;
          planName = 'Trial Gratuito';
          
          if (profile.trial_start_date && profile.trial_end_date) {
            // Trial com datas definidas
            startDate = new Date(profile.trial_start_date);
            endDate = new Date(profile.trial_end_date);
            daysRemaining = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          } else {
            // Trial sem datas específicas - usar configuração padrão
            const trialDays = profile.trial_days_allocated || 30;
            daysRemaining = trialDays;
            startDate = profile.created_at ? new Date(profile.created_at) : new Date();
            endDate = new Date(startDate.getTime() + (trialDays * 24 * 60 * 60 * 1000));
          }
        } else if (profile.subscription_status === 'active') {
          // Usuário com plano pago ativo
          isTrialUser = false;
          planName = 'Premium';
          startDate = profile.created_at ? new Date(profile.created_at) : new Date();
          endDate = new Date(); // Data atual para planos ativos
        }

        // 3. Buscar uso de recursos
        const { data: resourceUsage, error: resourceError } = await supabase
          .from('trial_resource_usage')
          .select('*')
          .eq('user_id', userId);

        let resources: TrialResourceUsage[] = [];
        if (!resourceError && resourceUsage) {
          resources = resourceUsage;
        }

        const trialStatus: TrialStatus = {
          isTrialUser,
          daysRemaining: Math.max(0, daysRemaining),
          startDate,
          endDate,
          resources,
          planName, // Adicionar nome do plano
          accountStatus: profile.account_status,
          subscriptionStatus: profile.subscription_status
        };



        return trialStatus;
      } catch (error) {
        console.error('❌ [trialService] Erro ao buscar status do trial:', error);
        throw error;
      }
    }, 'getTrialStatus');
  }

  /**
   * Incrementa o uso de um recurso para um usuário em trial.
   */
  async incrementResourceUsage(userId: string, resourceType: TrialResourceType, amount = 1): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      // Placeholder - implementar quando a RPC estiver disponível
      logger.debug('incrementResourceUsage chamado', { userId, resourceType, amount });
      // Por enquanto, não faz nada mas não falha
    }, 'incrementResourceUsage');
  }
}

// Exporta uma instância única do serviço (Singleton)
export const trialService = TrialService.getInstance();