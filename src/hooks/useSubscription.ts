
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/providers/AuthProvider';
import { trialService } from '@/services/trialService';

export type SubscriptionStatus = 'free' | 'premium' | 'suspended' | 'banned';

interface Subscription {
  id: string;
  status: SubscriptionStatus;
  current_period_end?: string;
  trial_end_date?: string;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  trial_days?: number; // Make this optional to handle cases where it might not exist
}

export function useSubscription() {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [status, setStatus] = useState<SubscriptionStatus>('free');
  const [isLoading, setIsLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    if (user) {
      fetchSubscriptionData();
    } else {
      setIsLoading(false);
      setHasAccess(false);
    }
  }, [user]);

  const fetchSubscriptionData = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // Verificar status da assinatura (isso criará o trial automaticamente se necessário)
      const { data: statusData, error: statusError } = await supabase
        .rpc('check_subscription_status', { user_uuid: user.id });

      if (statusError) {
        console.error('Erro ao verificar status:', statusError);
        setStatus('free');
        setHasAccess(false);
        return;
      }

      const currentStatus = statusData as SubscriptionStatus;
      setStatus(currentStatus);

      // Buscar plano ativo padrão
      const { data: planData } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('active', true)
        .order('price', { ascending: true })
        .limit(1)
        .single();

      if (planData) {
        setPlan(planData);
      }

      // Buscar dados da assinatura se for premium
      if (currentStatus === 'premium') {
        const { data: subData } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (subData) {
          setSubscription(subData as Subscription);
        }
      }

      // Determinar acesso baseado no status e trial period
      const accessGranted = currentStatus === 'premium' || 
        (currentStatus === 'free' && getTrialDaysLeft() > 0);
      setHasAccess(accessGranted);

    } catch (error) {
      console.error('Erro ao buscar dados da assinatura:', error);
      setStatus('free');
      setHasAccess(false);
    } finally {
      setIsLoading(false);
    }
  };

  const getTrialDaysLeft = () => {
    if (!user) return 0;
    
    // Usar trial_days do plano se disponível, senão usar valor padrão
    const trialDays = (plan?.trial_days && plan.trial_days > 0) ? plan.trial_days : 30;
    
    const createdAt = new Date(user.created_at || Date.now());
    const trialEndDate = new Date(createdAt.getTime() + (trialDays * 24 * 60 * 60 * 1000));
    const now = new Date();
    const daysLeft = Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    return Math.max(0, daysLeft);
  };

  const getDaysLeftInSubscription = () => {
    if (!user) return 0;
    
    // Para usuários free, usar trial period
    if (status === 'free') {
      return getTrialDaysLeft();
    }
    
    // Para premium, usar current_period_end se houver subscription
    if (subscription?.current_period_end) {
      const endDate = new Date(subscription.current_period_end);
      const now = new Date();
      const daysLeft = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return Math.max(0, daysLeft);
    }
    
    return 0;
  };

  const createSubscription = async (planId?: string) => {
    if (!user) return { success: false, error: 'User not authenticated' };

    try {
      const { data, error } = await supabase.functions.invoke('create-subscription', {
        body: { 
          user_id: user.id,
          plan_id: planId // Permitir seleção específica de plano
        }
      });

      if (error) {
        throw error;
      }

      return { success: true, data };

    } catch (error) {
      console.error('Erro ao criar assinatura:', error);
      return { success: false, error: 'Failed to create subscription' };
    }
  };

  const isSubscriptionExpiringSoon = () => {
    const daysLeft = getDaysLeftInSubscription();
    
    // Mostrar aviso nos últimos 3 dias
    return daysLeft <= 3 && daysLeft > 0;
  };

  return {
    subscription,
    plan,
    status,
    hasAccess,
    isLoading,
    createSubscription,
    isSubscriptionExpiringSoon,
    getDaysLeftInSubscription,
    getTrialDaysLeft,
    refreshSubscription: fetchSubscriptionData
  };
}
