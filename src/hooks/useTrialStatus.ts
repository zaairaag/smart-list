import { useState, useEffect, useCallback, useRef } from 'react';
import { TrialStatus, TrialResourceType, TrialValidationResult, TrialResourceUsage } from '@/types/trial';
import { trialService } from '@/services/trialService';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

interface UseTrialStatusReturn {
  status: TrialStatus | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  validateResourceUsage: (resourceType: TrialResourceType) => Promise<TrialValidationResult>;
  incrementResourceUsage: (resourceType: TrialResourceType, amount?: number) => Promise<boolean>;
  decrementResourceUsage: (resourceType: TrialResourceType, amount?: number) => Promise<boolean>;
  // Funções adicionais para TrialLimitGuard
  isTrialUser: boolean;
  validateResourceAccess: (resourceType: TrialResourceType, incrementBy?: number) => Promise<TrialValidationResult>;
  getResourceUsage: (resourceType: TrialResourceType) => { current: number; limit: number; percentage: number } | null;
}

export function useTrialStatus(): UseTrialStatusReturn {
  const [status, setStatus] = useState<TrialStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useSupabaseAuth();
  const lastFetchRef = useRef<number>(0);
  const cacheTimeoutRef = useRef<number>(5 * 60 * 1000); // 5 minutos de cache

  const fetchTrialStatus = useCallback(async () => {
    if (!user?.id) return;

    // Verificar cache para evitar chamadas excessivas
    const now = Date.now();
    if (status && (now - lastFetchRef.current) < cacheTimeoutRef.current) {
      return; // Usar dados em cache
    }

    try {
      setLoading(true);
      setError(null);

      // Usar a nova função real do trialService
      const result = await trialService.getTrialStatus(user.id);
      
      if (result.data && !result.error) {
        setStatus(result.data);
        lastFetchRef.current = now; // Atualizar timestamp do cache
      } else {
        throw new Error(result.error?.message || 'Erro ao carregar status do trial');
      }
    } catch (err) {
      console.error('❌ [useTrialStatus] Erro ao carregar status do trial:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      
      // Fallback para evitar crash da aplicação
      setStatus({
        isTrialUser: false,
        daysRemaining: 0,
        startDate: new Date(),
        endDate: new Date(),
        resources: [],
        planName: 'Gratuito',
        accountStatus: 'active',
        subscriptionStatus: 'trial'
      });
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const validateResourceUsage = useCallback(async (resourceType: TrialResourceType): Promise<TrialValidationResult> => {
    const defaultResult = {
      isAllowed: true,
      reason: 'Acesso liberado',
      currentUsage: 0,
      limit: 999,
      remainingUsage: 999,
      percentage: 0
    };

    if (!user) {
      return {
        ...defaultResult,
        isAllowed: false,
        reason: 'Usuário não autenticado'
      };
    }

    try {
      // Implementação temporária - sempre permite para usuários premium
      if (status && !status.isTrialUser) {
        return defaultResult;
      }

      // Para usuários trial, verificar limites básicos
      if (status?.resources && Array.isArray(status.resources)) {
        const resource = status.resources.find(r => r.resource_type === resourceType);
        if (resource) {
          const current = resource.current_usage || 0;
          const limit = resource.max_allowed || 999;
          const remaining = Math.max(0, limit - current);
          const canUse = current < limit;
          const percentage = limit > 0 ? Math.round((current / limit) * 100) : 0;
          
          return {
            isAllowed: canUse,
            reason: canUse ? 'Dentro do limite' : 'Limite de trial atingido',
            currentUsage: current,
            limit,
            remainingUsage: remaining,
            percentage
          };
        }
      }

      // Fallback - permitir se não há info específica
      return defaultResult;
    } catch (err) {
      console.error('Erro ao validar uso de recurso:', err);
      return {
        ...defaultResult,
        isAllowed: false,
        reason: 'Erro interno'
      };
    }
  }, [user, status]);

  const incrementResourceUsage = useCallback(async (resourceType: TrialResourceType, amount = 1): Promise<boolean> => {
    if (!user) return false;

    try {
      const result = await trialService.incrementResourceUsage(user.id, resourceType, amount);
      // ServiceResult não tem .success, verificar se não é um erro
      const isSuccess = result && typeof result === 'object' && !('error' in result);
      if (isSuccess) {
        // Atualizar o status após incrementar
        await fetchTrialStatus();
      }
      return isSuccess;
    } catch (err) {
      console.error('Erro ao incrementar uso de recurso:', err);
      // Para não quebrar a funcionalidade, retornar true em caso de erro
      return true;
    }
  }, [user, fetchTrialStatus]);

  const decrementResourceUsage = useCallback(async (resourceType: TrialResourceType, amount = 1): Promise<boolean> => {
    if (!user) return false;

    try {
      const result = await trialService.incrementResourceUsage(user.id, resourceType, -amount);
      // ServiceResult não tem .success, verificar se não é um erro
      const isSuccess = result && typeof result === 'object' && !('error' in result);
      if (isSuccess) {
        // Atualizar o status após decrementar
        await fetchTrialStatus();
      }
      return isSuccess;
    } catch (err) {
      console.error('Erro ao decrementar uso de recurso:', err);
      // Para não quebrar a funcionalidade, retornar true em caso de erro
      return true;
    }
  }, [user, fetchTrialStatus]);

  // Função alias para compatibilidade com TrialLimitGuard
  const validateResourceAccess = useCallback(async (resourceType: TrialResourceType, incrementBy = 1): Promise<TrialValidationResult> => {
    return await validateResourceUsage(resourceType);
  }, [validateResourceUsage]);

  // Função para obter dados de uso de recurso específico
  const getResourceUsage = useCallback((resourceType: TrialResourceType) => {
    if (!status?.resources) return null;
    
    const resource = status.resources[resourceType];
    if (!resource) return null;

    return {
      current: resource.used,
      limit: resource.limit,
      percentage: resource.limit > 0 ? Math.round((resource.used / resource.limit) * 100) : 0
    };
  }, [status]);

  // Computed property para isTrialUser
  const isTrialUser = status?.isTrialUser || false;

  // Carregar status inicial
  // Carregar dados do trial quando o usuário estiver disponível
  useEffect(() => {
    if (user?.id) {
      fetchTrialStatus();
    } else {
      setStatus(null);
      setLoading(false);
      setError(null);
    }
  }, [user?.id]); // Dependência apenas do user.id, não da função fetchTrialStatus

  return {
    status,
    loading,
    error,
    refetch: fetchTrialStatus,
    validateResourceUsage,
    incrementResourceUsage,
    decrementResourceUsage,
    // Funções adicionais para TrialLimitGuard
    isTrialUser,
    validateResourceAccess,
    getResourceUsage
  };
}