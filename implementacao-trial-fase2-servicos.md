# Implementação do Sistema de Trial - Fase 2: Serviços TypeScript

## 🎯 Objetivo
Criar serviços TypeScript para gerenciar trial de forma robusta e extensível.

## 📁 Estrutura de Arquivos

### 1. Tipos e Interfaces
```typescript
// src/types/trial.ts
export interface TrialResourceUsage {
  id: string;
  user_id: string;
  resource_type: TrialResourceType;
  current_usage: number;
  max_allowed: number;
  reset_period: 'daily' | 'weekly' | 'monthly' | 'never';
  last_reset_at: string;
  created_at: string;
  updated_at: string;
}

export enum TrialResourceType {
  LISTS = 'lists',
  ITEMS_PER_LIST = 'items_per_list',
  FAVORITES = 'favorites',
  PRICE_ALERTS = 'price_alerts',
  EXPORTS = 'exports'
}

export interface TrialConfig {
  trial_days: number;
  trial_enabled: boolean;
  trial_max_lists: number;
  trial_max_items_per_list: number;
  trial_max_favorites: number;
  trial_allow_sharing: boolean;
  trial_allow_export: boolean;
}

export interface TrialStatus {
  isTrialUser: boolean;
  daysRemaining: number;
  startDate: Date;
  endDate: Date;
  resources: TrialResourceUsage[];
}

export interface TrialValidationResult {
  isAllowed: boolean;
  reason?: string;
  currentUsage: number;
  limit: number;
  remainingUsage: number;
  percentage: number;
}
```

### 2. Serviço Principal de Trial
```typescript
// src/services/trialService.ts
import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { logger } from '@/utils/logger';
import { TrialConfig, TrialResourceType, TrialResourceUsage, TrialStatus, TrialValidationResult } from '@/types/trial';

export class TrialService extends ServiceBase {
  private configCache: TrialConfig | null = null;
  private cacheExpiry: Date | null = null;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

  /**
   * Busca configurações de trial com cache
   */
  async getTrialConfig(forceRefresh = false): Promise<ServiceResult<TrialConfig>> {
    return this.executeQuery(async () => {
      // Verificar cache
      if (!forceRefresh && this.configCache && this.cacheExpiry && new Date() < this.cacheExpiry) {
        logger.debug('Retornando configurações de trial do cache');
        return this.configCache;
      }

      logger.database.query('🔧 Buscando configurações de trial');

      // Buscar todas as configurações de trial
      const { data: settings, error } = await supabase
        .from('system_settings')
        .select('setting_key, setting_value')
        .eq('category', 'trial')
        .eq('is_active', true);

      if (error) throw error;

      // Converter para objeto de configuração
      const config: TrialConfig = {
        trial_days: 15,
        trial_enabled: true,
        trial_max_lists: 10,
        trial_max_items_per_list: 50,
        trial_max_favorites: 20,
        trial_allow_sharing: true,
        trial_allow_export: false
      };

      // Mapear configurações
      settings?.forEach(setting => {
        const key = setting.setting_key as keyof TrialConfig;
        if (key in config) {
          // Parse do valor baseado no tipo
          const value = setting.setting_value;
          if (typeof config[key] === 'boolean') {
            (config as any)[key] = value === true || value === 'true';
          } else if (typeof config[key] === 'number') {
            (config as any)[key] = Number(value);
          } else {
            (config as any)[key] = value;
          }
        }
      });

      // Atualizar cache
      this.configCache = config;
      this.cacheExpiry = new Date(Date.now() + this.CACHE_DURATION);

      logger.info('Configurações de trial carregadas', config);
      return config;
    }, 'getTrialConfig');
  }

  /**
   * Verifica status de trial do usuário
   */
  async getTrialStatus(userId: string): Promise<ServiceResult<TrialStatus>> {
    return this.executeQuery(async () => {
      logger.database.query('📊 Verificando status de trial', { userId });

      // Buscar perfil do usuário
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('created_at, subscription_status, trial_used')
        .eq('user_id', userId)
        .single();

      if (profileError) throw profileError;

      // Buscar configuração
      const configResult = await this.getTrialConfig();
      if (configResult.error) throw new Error(configResult.error);
      const config = configResult.data!;

      // Calcular datas
      const startDate = new Date(profile.created_at);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + config.trial_days);
      const now = new Date();
      const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

      // Determinar se é usuário trial
      const isTrialUser = profile.subscription_status === 'trial' || 
                         (profile.subscription_status === 'free' && daysRemaining > 0);

      // Buscar uso de recursos
      const { data: resources, error: resourcesError } = await supabase
        .from('trial_resource_usage')
        .select('*')
        .eq('user_id', userId);

      if (resourcesError && resourcesError.code !== 'PGRST116') throw resourcesError;

      return {
        isTrialUser,
        daysRemaining,
        startDate,
        endDate,
        resources: resources || []
      };
    }, 'getTrialStatus');
  }

  /**
   * Valida se usuário pode usar um recurso
   */
  async validateResourceAccess(
    userId: string, 
    resourceType: TrialResourceType,
    incrementBy: number = 0
  ): Promise<ServiceResult<TrialValidationResult>> {
    return this.executeQuery(async () => {
      logger.database.query('🔍 Validando acesso a recurso', { userId, resourceType, incrementBy });

      // Verificar status de trial
      const statusResult = await this.getTrialStatus(userId);
      if (statusResult.error) throw new Error(statusResult.error);
      const status = statusResult.data!;

      // Se não é trial, permitir tudo
      if (!status.isTrialUser) {
        return {
          isAllowed: true,
          currentUsage: 0,
          limit: Infinity,
          remainingUsage: Infinity,
          percentage: 0
        };
      }

      // Buscar ou criar registro de uso
      let usage = status.resources.find(r => r.resource_type === resourceType);
      
      if (!usage) {
        // Criar registro se não existe
        const config = await this.getTrialConfig();
        const maxAllowed = this.getResourceLimit(resourceType, config.data!);
        
        const { data: newUsage, error } = await supabase
          .from('trial_resource_usage')
          .insert({
            user_id: userId,
            resource_type: resourceType,
            current_usage: 0,
            max_allowed: maxAllowed
          })
          .select()
          .single();

        if (error) throw error;
        usage = newUsage;
      }

      // Calcular validação
      const newUsage = usage.current_usage + incrementBy;
      const isAllowed = newUsage <= usage.max_allowed;
      const remainingUsage = Math.max(0, usage.max_allowed - usage.current_usage);
      const percentage = (usage.current_usage / usage.max_allowed) * 100;

      return {
        isAllowed,
        reason: isAllowed ? undefined : `Limite de ${usage.max_allowed} ${this.getResourceLabel(resourceType)} atingido`,
        currentUsage: usage.current_usage,
        limit: usage.max_allowed,
        remainingUsage,
        percentage
      };
    }, 'validateResourceAccess');
  }

  /**
   * Incrementa uso de recurso
   */
  async incrementResourceUsage(
    userId: string,
    resourceType: TrialResourceType,
    amount: number = 1
  ): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      logger.database.query('➕ Incrementando uso de recurso', { userId, resourceType, amount });

      // Validar primeiro
      const validation = await this.validateResourceAccess(userId, resourceType, amount);
      if (validation.error) throw new Error(validation.error);
      if (!validation.data?.isAllowed) {
        throw new Error(validation.data?.reason || 'Recurso não permitido');
      }

      // Incrementar via função SQL
      const { error } = await supabase.rpc('increment_trial_usage', {
        user_uuid: userId,
        resource: resourceType,
        amount
      });

      if (error) throw error;

      logger.info('Uso de recurso incrementado', { userId, resourceType, amount });
    }, 'incrementResourceUsage');
  }

  /**
   * Decrementa uso de recurso
   */
  async decrementResourceUsage(
    userId: string,
    resourceType: TrialResourceType,
    amount: number = 1
  ): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      logger.database.query('➖ Decrementando uso de recurso', { userId, resourceType, amount });

      const { error } = await supabase.rpc('decrement_trial_usage', {
        user_uuid: userId,
        resource: resourceType,
        amount
      });

      if (error) throw error;

      logger.info('Uso de recurso decrementado', { userId, resourceType, amount });
    }, 'decrementResourceUsage');
  }

  /**
   * Atualiza configuração de trial
   */
  async updateTrialConfig(
    key: keyof TrialConfig,
    value: any
  ): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      logger.database.query('🔧 Atualizando configuração de trial', { key, value });

      const { error } = await supabase
        .from('system_settings')
        .update({ 
          setting_value: value,
          updated_at: new Date().toISOString()
        })
        .eq('setting_key', key);

      if (error) throw error;

      // Invalidar cache
      this.configCache = null;
      this.cacheExpiry = null;

      logger.info('Configuração de trial atualizada', { key, value });
    }, 'updateTrialConfig');
  }

  /**
   * Obtém analytics de trial
   */
  async getTrialAnalytics(): Promise<ServiceResult<any>> {
    return this.executeQuery(async () => {
      logger.database.query('📊 Buscando analytics de trial');

      const { data, error } = await supabase
        .from('trial_analytics')
        .select('*')
        .order('user_created_at', { ascending: false });

      if (error) throw error;

      // Calcular métricas agregadas
      const totalTrialUsers = data?.filter(u => u.subscription_status === 'trial').length || 0;
      const avgListsUsage = data?.reduce((acc, u) => acc + (u.lists_usage_percentage || 0), 0) / (totalTrialUsers || 1);
      const nearLimitUsers = data?.filter(u => (u.lists_usage_percentage || 0) >= 80).length || 0;

      return {
        users: data || [],
        metrics: {
          totalTrialUsers,
          avgListsUsage: Math.round(avgListsUsage),
          nearLimitUsers,
          conversionRate: 0 // TODO: Implementar cálculo de conversão
        }
      };
    }, 'getTrialAnalytics');
  }

  // Métodos auxiliares privados
  private getResourceLimit(resourceType: TrialResourceType, config: TrialConfig): number {
    const limitMap: Record<TrialResourceType, keyof TrialConfig> = {
      [TrialResourceType.LISTS]: 'trial_max_lists',
      [TrialResourceType.ITEMS_PER_LIST]: 'trial_max_items_per_list',
      [TrialResourceType.FAVORITES]: 'trial_max_favorites',
      [TrialResourceType.PRICE_ALERTS]: 'trial_max_favorites', // Usar mesmo limite por enquanto
      [TrialResourceType.EXPORTS]: 'trial_max_lists' // Limite baseado em listas
    };

    const configKey = limitMap[resourceType];
    return Number(config[configKey]) || 10;
  }

  private getResourceLabel(resourceType: TrialResourceType): string {
    const labels: Record<TrialResourceType, string> = {
      [TrialResourceType.LISTS]: 'listas de compras',
      [TrialResourceType.ITEMS_PER_LIST]: 'itens por lista',
      [TrialResourceType.FAVORITES]: 'produtos favoritos',
      [TrialResourceType.PRICE_ALERTS]: 'alertas de preço',
      [TrialResourceType.EXPORTS]: 'exportações'
    };
    return labels[resourceType] || resourceType;
  }
}

// Exportar instância única
export const trialService = new TrialService();
```

### 3. Integração com Lista Service
```typescript
// Modificar src/services/listaService.ts

import { trialService, TrialResourceType } from './trialService';

// No método criarLista, adicionar:
async criarLista(dados: Partial<ListaCompras>): Promise<ServiceResult<ListaCompras>> {
  return this.executeQuery(async () => {
    const { user } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Verificar limite de trial
    const validation = await trialService.validateResourceAccess(
      user.user.id,
      TrialResourceType.LISTS,
      1
    );

    if (!validation.data?.isAllowed) {
      throw new Error(validation.data?.reason || 'Limite de listas atingido');
    }

    // Código existente de criação...
    const { data, error } = await supabase
      .from('listas_compras')
      .insert({
        ...dados,
        user_id: user.user.id
      })
      .select()
      .single();

    if (error) throw error;

    // Incrementar uso se criou com sucesso
    // (O trigger no banco já faz isso, mas podemos fazer aqui também por segurança)
    await trialService.incrementResourceUsage(
      user.user.id,
      TrialResourceType.LISTS
    );

    logger.info('Lista criada com sucesso', { listaId: data.id });
    return data;
  });
}

// No método deletarLista, adicionar:
async deletarLista(listaId: string): Promise<ServiceResult<void>> {
  return this.executeQuery(async () => {
    const { user } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Buscar status de trial antes de deletar
    const trialStatus = await trialService.getTrialStatus(user.user.id);

    // Deletar lista
    const { error } = await supabase
      .from('listas_compras')
      .delete()
      .eq('id', listaId)
      .eq('user_id', user.user.id);

    if (error) throw error;

    // Se é usuário trial, decrementar uso
    if (trialStatus.data?.isTrialUser) {
      await trialService.decrementResourceUsage(
        user.user.id,
        TrialResourceType.LISTS
      );
    }

    logger.info('Lista deletada com sucesso', { listaId });
  });
}

// No método adicionarItem, adicionar validação:
async adicionarItem(listaId: string, item: Partial<ItemLista>): Promise<ServiceResult<ItemLista>> {
  return this.executeQuery(async () => {
    const { user } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado');

    // Contar itens atuais na lista
    const { count } = await supabase
      .from('itens_lista')
      .select('*', { count: 'exact', head: true })
      .eq('lista_id', listaId);

    // Verificar limite de itens por lista
    const validation = await trialService.validateResourceAccess(
      user.user.id,
      TrialResourceType.ITEMS_PER_LIST,
      1
    );

    // Para itens, verificamos contra o count atual + 1
    if (validation.data && (count || 0) >= validation.data.limit) {
      throw new Error(`Limite de ${validation.data.limit} itens por lista atingido no plano trial`);
    }

    // Código existente para adicionar item...
  });
}
```

### 4. Hook useTrialStatus
```typescript
// src/hooks/useTrialStatus.ts
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import { trialService } from '@/services/trialService';
import { TrialStatus } from '@/types/trial';

export function useTrialStatus() {
  const { user } = useAuth();

  const { data: status, isLoading, error, refetch } = useQuery({
    queryKey: ['trial-status', user?.id],
    queryFn: async () => {
      if (!user) return null;
      const result = await trialService.getTrialStatus(user.id);
      if (result.error) throw new Error(result.error);
      return result.data;
    },
    enabled: !!user,
    staleTime: 60 * 1000, // 1 minuto
    gcTime: 5 * 60 * 1000, // 5 minutos
  });

  const isTrialUser = status?.isTrialUser || false;
  const daysRemaining = status?.daysRemaining || 0;
  const isExpiringSoon = daysRemaining > 0 && daysRemaining <= 3;

  return {
    status,
    isTrialUser,
    daysRemaining,
    isExpiringSoon,
    isLoading,
    error,
    refetch
  };
}
```

### 5. Hook useTrialResource
```typescript
// src/hooks/useTrialResource.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import { trialService } from '@/services/trialService';
import { TrialResourceType, TrialValidationResult } from '@/types/trial';
import { toast } from 'sonner';

export function useTrialResource(resourceType: TrialResourceType) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Validação do recurso
  const { data: validation, refetch } = useQuery({
    queryKey: ['trial-resource', user?.id, resourceType],
    queryFn: async () => {
      if (!user) return null;
      const result = await trialService.validateResourceAccess(
        user.id,
        resourceType
      );
      if (result.error) throw new Error(result.error);
      return result.data;
    },
    enabled: !!user,
    staleTime: 30 * 1000, // 30 segundos
  });

  // Incrementar uso
  const incrementUsage = useMutation({
    mutationFn: async (amount: number = 1) => {
      if (!user) throw new Error('Usuário não autenticado');
      const result = await trialService.incrementResourceUsage(
        user.id,
        resourceType,
        amount
      );
      if (result.error) throw new Error(result.error);
    },
    onSuccess: () => {
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ 
        queryKey: ['trial-resource', user?.id, resourceType] 
      });
      queryClient.invalidateQueries({ 
        queryKey: ['trial-status', user?.id] 
      });
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  // Decrementar uso
  const decrementUsage = useMutation({
    mutationFn: async (amount: number = 1) => {
      if (!user) throw new Error('Usuário não autenticado');
      const result = await trialService.decrementResourceUsage(
        user.id,
        resourceType,
        amount
      );
      if (result.error) throw new Error(result.error);
    },
    onSuccess: () => {
      refetch();
    }
  });

  // Helpers
  const canUseResource = validation?.isAllowed ?? true;
  const isNearLimit = validation ? validation.percentage >= 80 : false;
  const hasReachedLimit = validation ? validation.currentUsage >= validation.limit : false;

  return {
    validation,
    canUseResource,
    isNearLimit,
    hasReachedLimit,
    incrementUsage: incrementUsage.mutate,
    decrementUsage: decrementUsage.mutate,
    isUpdating: incrementUsage.isPending || decrementUsage.isPending,
    refetch
  };
}
```

### 6. Hook useTrialConfig (Admin)
```typescript
// src/hooks/useTrialConfig.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { trialService } from '@/services/trialService';
import { TrialConfig } from '@/types/trial';
import { toast } from 'sonner';

export function useTrialConfig() {
  const queryClient = useQueryClient();

  // Buscar configurações
  const { data: config, isLoading, error } = useQuery({
    queryKey: ['trial-config'],
    queryFn: async () => {
      const result = await trialService.getTrialConfig();
      if (result.error) throw new Error(result.error);
      return result.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
  });

  // Atualizar configuração
  const updateConfig = useMutation({
    mutationFn: async ({ key, value }: { key: keyof TrialConfig; value: any }) => {
      const result = await trialService.updateTrialConfig(key, value);
      if (result.error) throw new Error(result.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trial-config'] });
      toast.success('Configuração atualizada com sucesso');
    },
    onError: (error) => {
      toast.error(`Erro ao atualizar: ${error.message}`);
    }
  });

  return {
    config,
    isLoading,
    error,
    updateConfig: updateConfig.mutate,
    isUpdating: updateConfig.isPending
  };
}
```

## ✅ Benefícios desta implementação:

1. **Cache Inteligente**: Reduz carga no banco
2. **Type Safety**: Tipos TypeScript completos
3. **Error Handling**: Tratamento robusto de erros
4. **React Query**: Cache e sincronização automática
5. **Extensível**: Fácil adicionar novos recursos
6. **Logging**: Rastreamento completo de ações
7. **Performance**: Queries otimizadas
8. **DX**: Hooks prontos para usar




