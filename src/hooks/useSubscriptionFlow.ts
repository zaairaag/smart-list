
import { useState, useCallback } from 'react';
import { useSubscription } from '@/hooks/useSubscription';
import { useSubscriptionPlans } from '@/hooks/useSubscriptionPlans';
import { usePaymentStatus } from '@/hooks/usePaymentStatus';
import { useToast } from '@/hooks/use-toast';
import { SubscriptionPlan } from '@/services/planService';

export const useSubscriptionFlow = () => {
  const { toast } = useToast();
  const { 
    status, 
    hasAccess, 
    isLoading: subscriptionLoading,
    refreshSubscription,
    createSubscription 
  } = useSubscription();
  
  const { getActivePlans } = useSubscriptionPlans();
  const { paymentStatus, isPolling, startPolling, clearPaymentStatus } = usePaymentStatus();
  
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [currentStep, setCurrentStep] = useState<'plan-selection' | 'checkout' | 'payment-processing' | 'success'>('plan-selection');

  const handlePlanSelect = useCallback((plan: SubscriptionPlan) => {
    console.log('Plan selected:', plan);
    setSelectedPlan(plan);
    setCurrentStep('checkout');
  }, []);

  const processPayment = useCallback(async (paymentData: any) => {
    if (!selectedPlan) {
      toast({
        title: "Erro",
        description: "Nenhum plano selecionado",
        variant: "destructive"
      });
      return;
    }

    setIsProcessingPayment(true);
    setCurrentStep('payment-processing');

    try {
      console.log('Processing payment with plan:', selectedPlan);
      
      const result = await createSubscription(selectedPlan.id);
      
      if (result.success) {
        if (paymentData.payment_type === 'pix') {
          // Para PIX, iniciar polling
          if (result.data?.payment_id) {
            startPolling(result.data.payment_id);
          }
          toast({
            title: "PIX Gerado!",
            description: "Escaneie o QR Code para completar o pagamento",
          });
        } else {
          // Para cartão, verificar status imediato
          if (result.data?.status === 'approved') {
            setCurrentStep('success');
            toast({
              title: "Pagamento Aprovado!",
              description: "Sua assinatura foi ativada com sucesso",
            });
            // Aguardar um pouco antes de atualizar para dar tempo do webhook processar
            setTimeout(() => {
              refreshSubscription();
            }, 2000);
          }
        }
      } else {
        throw new Error(result.error || 'Erro ao processar pagamento');
      }
    } catch (error: any) {
      console.error('Payment error:', error);
      toast({
        title: "Erro no Pagamento",
        description: error.message || "Tente novamente mais tarde",
        variant: "destructive"
      });
      setCurrentStep('checkout');
    } finally {
      setIsProcessingPayment(false);
    }
  }, [selectedPlan, createSubscription, startPolling, toast, refreshSubscription]);

  const resetFlow = useCallback(() => {
    setSelectedPlan(null);
    setCurrentStep('plan-selection');
    setIsProcessingPayment(false);
    clearPaymentStatus();
  }, [clearPaymentStatus]);

  // Verificar se pagamento foi aprovado via polling
  const checkPaymentSuccess = useCallback(() => {
    if (paymentStatus?.status === 'approved') {
      setCurrentStep('success');
      toast({
        title: "Pagamento Confirmado!",
        description: "Sua assinatura Premium foi ativada",
      });
      // Refresh subscription status
      setTimeout(() => {
        refreshSubscription();
        resetFlow();
      }, 3000);
    }
  }, [paymentStatus, toast, refreshSubscription, resetFlow]);

  return {
    // Estado atual
    selectedPlan,
    currentStep,
    isProcessingPayment,
    subscriptionStatus: status,
    hasAccess,
    isLoading: subscriptionLoading,
    paymentStatus,
    isPolling,
    
    // Ações
    handlePlanSelect,
    processPayment,
    resetFlow,
    checkPaymentSuccess,
    refreshSubscription,
    
    // Helpers
    getActivePlans
  };
};
