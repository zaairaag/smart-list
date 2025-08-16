
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

interface PaymentStatus {
  id: string;
  status: string;
  subscription_id?: string;
  created_at: string;
}

export function usePaymentStatus() {
  const { user } = useSupabaseAuth();
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  const startPolling = (paymentId: string, maxAttempts = 30, interval = 2000) => {
    setIsPolling(true);
    let attempts = 0;

    const poll = async () => {
      try {
        console.log(`Polling payment status: attempt ${attempts + 1}/${maxAttempts}`);
        
        // Buscar status da assinatura atualizada
        const { data: subscription, error } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user?.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        if (subscription && !error && typeof subscription === 'object' && 'status' in subscription) {
          setPaymentStatus({
            id: paymentId,
            status: subscription.status,
            subscription_id: subscription.id,
            created_at: subscription.created_at
          });

          // Se status foi aprovado ou rejeitado, parar polling
          if (['active', 'cancelled', 'expired'].includes(subscription.status)) {
            setIsPolling(false);
            return;
          }
        }

        attempts++;
        
        if (attempts < maxAttempts) {
          setTimeout(poll, interval);
        } else {
          console.log('Max polling attempts reached');
          setIsPolling(false);
        }
      } catch (error) {
        console.error('Error polling payment status:', error);
        attempts++;
        
        if (attempts < maxAttempts) {
          setTimeout(poll, interval * 2); // Aumenta intervalo em caso de erro
        } else {
          setIsPolling(false);
        }
      }
    };

    poll();
  };

  const stopPolling = () => {
    setIsPolling(false);
  };

  const clearPaymentStatus = () => {
    setPaymentStatus(null);
    setIsPolling(false);
  };

  return {
    paymentStatus,
    isPolling,
    startPolling,
    stopPolling,
    clearPaymentStatus
  };
}
