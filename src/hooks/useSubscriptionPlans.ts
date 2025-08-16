import { useState, useEffect, useCallback } from 'react';
import { planService, SubscriptionPlan, CreateSubscriptionPlan, UpdateSubscriptionPlan } from '@/services/planService';
import { isServiceSuccess, getServiceDataOrNull } from '@/utils/serviceHelpers';
import { toast } from 'sonner';

export const useSubscriptionPlans = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const result = await planService.getAllPlans();
    
    if (isServiceSuccess(result)) {
      setPlans(result.data);
    } else {
      setError(result.error.message);
      toast.error('Erro ao carregar planos');
    }
    
    setIsLoading(false);
  }, []);

  const createPlan = useCallback(async (data: CreateSubscriptionPlan) => {
    const result = await planService.createPlan(data);
    
    if (isServiceSuccess(result)) {
      setPlans(prev => [result.data, ...prev]);
      toast.success('Plano criado com sucesso');
      return result.data;
    } else {
      toast.error(result.error.message);
      throw new Error(result.error.message);
    }
  }, []);

  const updatePlan = useCallback(async (id: string, data: UpdateSubscriptionPlan) => {
    const result = await planService.updatePlan(id, data);
    
    if (isServiceSuccess(result)) {
      setPlans(prev => prev.map(plan => 
        plan.id === id ? result.data : plan
      ));
      toast.success('Plano atualizado com sucesso');
      return result.data;
    } else {
      toast.error(result.error.message);
      throw new Error(result.error.message);
    }
  }, []);

  const deletePlan = useCallback(async (id: string) => {
    const result = await planService.deletePlan(id);
    
    if (isServiceSuccess(result)) {
      setPlans(prev => prev.filter(plan => plan.id !== id));
      toast.success('Plano excluído com sucesso');
    } else {
      toast.error(result.error.message);
      throw new Error(result.error.message);
    }
  }, []);

  const togglePlanStatus = useCallback(async (id: string, active: boolean) => {
    const result = await planService.togglePlanStatus(id, active);
    
    if (isServiceSuccess(result)) {
      setPlans(prev => prev.map(plan => 
        plan.id === id ? { ...plan, active } : plan
      ));
      toast.success(`Plano ${active ? 'ativado' : 'desativado'} com sucesso`);
      return result.data;
    } else {
      toast.error(result.error.message);
      throw new Error(result.error.message);
    }
  }, []);

  const getActivePlans = useCallback(async () => {
    const result = await planService.getActivePlans();
    return getServiceDataOrNull(result) || [];
  }, []);

  const getDefaultPlan = useCallback(async () => {
    const activePlans = await getActivePlans();
    // Retorna o primeiro plano ativo ordenado por preço
    return activePlans.length > 0 ? activePlans[0] : null;
  }, [getActivePlans]);

  const getPlanById = useCallback(async (planId: string) => {
    const result = await planService.getPlanById(planId);
    return getServiceDataOrNull(result);
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  return {
    plans,
    isLoading,
    error,
    createPlan,
    updatePlan,
    deletePlan,
    togglePlanStatus,
    getActivePlans,
    getDefaultPlan,
    getPlanById,
    refetch: loadPlans
  };
};
