import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useSubscriptionPlans } from '@/hooks/useSubscriptionPlans';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { useSubscription } from '@/hooks/useSubscription';
import { X, Zap, Shield, Sparkles, Check, Star } from 'lucide-react';
import { Loading } from '@/components/ui/loading';
import { DadosComplementaresModal } from '../DadosComplementaresModal';
import { CheckoutTransparenteModal } from '../CheckoutTransparenteModal';
import { PaymentSuccessModal } from './PaymentSuccessModal';
import { useToast } from '@/hooks/use-toast';
import { SubscriptionPlan } from '@/services/planService';

interface StreamlinedPaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  showCloseButton?: boolean;
}

export function StreamlinedPaywallModal({ 
  isOpen, 
  onClose, 
  title = "Escolha Seu Plano Premium",
  subtitle = "Desbloqueie todas as ofertas e compare preços de todos os supermercados",
  showCloseButton = false
}: StreamlinedPaywallModalProps) {
  const { createSubscription } = useSubscription();
  const { getActivePlans } = useSubscriptionPlans();
  const { profile } = useSupabaseAuth();
  
  const [showDadosModal, setShowDadosModal] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [availablePlans, setAvailablePlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const { toast } = useToast();

  // Carregar planos imediatamente quando modal abrir
  useEffect(() => {
    const loadPlans = async () => {
      if (!isOpen) return;
      
      try {
        setIsLoadingPlans(true);
        const plans = await getActivePlans();
        setAvailablePlans(plans);
        
        // Auto-selecionar plano recomendado apenas se não há plano selecionado
        if (plans.length > 0 && !selectedPlanId) {
          const recommendedIndex = plans.length >= 3 ? 1 : 0;
          const sortedPlans = plans.sort((a, b) => a.price - b.price);
          const defaultPlan = sortedPlans[recommendedIndex];
          setSelectedPlanId(defaultPlan.id);
          setSelectedPlan(defaultPlan);
        }
      } catch (error) {
        console.error('❌ [StreamlinedPaywallModal] Erro ao carregar planos:', error);
        toast({
          title: "Erro ao carregar planos",
          description: "Tente novamente mais tarde",
          variant: "destructive"
        });
      } finally {
        setIsLoadingPlans(false);
      }
    };

    // Só carregar quando o modal abrir e não há planos carregados
    if (isOpen && availablePlans.length === 0) {
      loadPlans();
    }
  }, [isOpen]); // Removido getActivePlans, selectedPlanId e toast das dependências

  // Atualizar plano selecionado
  useEffect(() => {
    if (selectedPlanId && availablePlans.length > 0) {
      const plan = availablePlans.find(p => p.id === selectedPlanId);
      setSelectedPlan(plan || null);
    }
  }, [selectedPlanId, availablePlans]);

  const handleProceedToCheckout = () => {
    if (!selectedPlan) {
      toast({
        title: "Selecione um plano",
        description: "É necessário selecionar um plano para continuar",
        variant: "destructive"
      });
      return;
    }

    if (!profile?.cpf) {
      setShowDadosModal(true);
      return;
    }
    
    setShowCheckout(true);
  };

  const handleDadosComplete = () => {
    setShowDadosModal(false);
    setShowCheckout(true);
  };

  const handlePaymentSuccess = () => {
    setShowCheckout(false);
    setShowSuccess(true);
  };

  const handleSuccessComplete = () => {
    setShowSuccess(false);
    onClose();
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={showCloseButton ? onClose : undefined}>
        <DialogContent className="sm:max-w-md lg:max-w-lg max-h-[95vh] overflow-hidden p-0 gap-0 flex flex-col">
          {/* Header minimalista */}
          <div className="relative bg-white border-b p-4 sm:p-6 flex-shrink-0">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <div className="text-center flex-1">
                  <DialogTitle className="text-lg sm:text-xl font-bold text-gray-900 mb-1">
                    {title}
                  </DialogTitle>
                  {subtitle && (
                    <p className="text-xs sm:text-sm text-gray-600">{subtitle}</p>
                  )}
                </div>
                {showCloseButton && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={onClose}
                    className="text-gray-500 hover:text-gray-700 absolute top-4 right-4"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </DialogHeader>
          </div>

          {/* Conteúdo principal */}
          <div className="flex-1 overflow-y-auto min-h-0 bg-gray-50">
            {isLoadingPlans ? (
              <div className="text-center py-12 px-4">
                <Loading size="lg" className="mx-auto mb-4" />
                <p className="text-gray-600">Carregando planos...</p>
              </div>
            ) : availablePlans.length === 0 ? (
              <div className="text-center py-12 px-4">
                <Shield className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold mb-2">Nenhum plano disponível</h3>
                <p className="text-gray-600">Tente novamente mais tarde</p>
              </div>
            ) : (
              <div className="p-4 sm:p-6 space-y-4">
                {/* Planos em grid simples */}
                <div className="space-y-3">
                  {availablePlans.sort((a, b) => a.price - b.price).map((plan, index) => {
                    const isSelected = selectedPlanId === plan.id;
                    const isRecommended = availablePlans.length >= 3 && index === 1;
                    
                    return (
                      <Card 
                        key={plan.id} 
                        className={`relative cursor-pointer transition-all duration-300 ${
                          isSelected 
                            ? 'border-2 border-orange-500 shadow-2xl bg-white scale-[1.02] ring-4 ring-orange-100' 
                            : 'border border-gray-200 hover:border-orange-300 bg-white hover:shadow-lg'
                        }`}
                        onClick={() => setSelectedPlanId(plan.id)}
                      >
                        {/* Badge Recomendado mais proeminente */}
                        {isRecommended && (
                          <div className="absolute -top-2 -right-2 z-10">
                            <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-xl flex items-center gap-1">
                              <Star className="w-3 h-3 fill-current" />
                              RECOMENDADO
                            </div>
                          </div>
                        )}

                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            {/* Lado esquerdo - Info do plano */}
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 ${
                                isSelected ? 'bg-gradient-to-r from-orange-500 to-red-500 shadow-lg' : 'bg-gray-100'
                              }`}>
                                <Sparkles className={`w-4 h-4 ${
                                  isSelected ? 'text-white' : 'text-gray-500'
                                }`} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className={`font-bold text-sm sm:text-base truncate ${isSelected ? 'text-gray-900' : 'text-gray-800'}`}>
                                  {plan.name}
                                </h4>
                                {plan.trial_days > 0 && (
                                  <p className="text-xs text-green-600 font-semibold bg-green-50 px-2 py-0.5 rounded-full inline-block mt-1">
                                    🎁 {plan.trial_days} dias garantidos
                                  </p>
                                )}
                              </div>
                            </div>
                            
                            {/* Centro - Preço em destaque */}
                            <div className="text-center mx-3 flex-shrink-0">
                              <div className="flex items-baseline justify-center gap-1">
                                <span className={`text-xl sm:text-2xl font-black transition-all duration-200 ${
                                  isSelected ? 'text-orange-600' : 'text-gray-800'
                                }`}>
                                  R$ {plan.price.toFixed(2)}
                                </span>
                                <span className="text-gray-500 text-xs font-medium">/mês</span>
                              </div>
                              <p className="text-xs text-gray-400">Renovação automática</p>
                            </div>
                            
                            {/* Lado direito - Indicador de seleção */}
                            <div className="flex-shrink-0">
                              {isSelected ? (
                                <div className="w-6 h-6 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center shadow-lg">
                                  <Check className="w-4 h-4 text-white font-bold" />
                                </div>
                              ) : (
                                <div className="w-6 h-6 rounded-full border-2 border-gray-300 hover:border-orange-400 transition-colors"></div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>

                {/* Recursos Premium em destaque */}
                <Card className="bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 border-green-200 shadow-lg">
                  <CardContent className="p-4 sm:p-5">
                    <div className="text-center space-y-3">
                      <div className="flex items-center justify-center gap-2">
                        <Shield className="w-5 h-5 text-green-600" />
                        <span className="font-bold text-green-800 text-sm sm:text-base">Recursos Premium Inclusos</span>
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm">
                        {[
                          'Todas as ofertas disponíveis',
                          'Comparação completa de preços',
                          'Listas ilimitadas',
                          'Histórico detalhado',
                          'Suporte prioritário'
                        ].map((feature, index) => (
                          <div key={index} className="flex items-center gap-2 bg-white/60 p-2 rounded-lg">
                            <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
                            <span className="text-gray-700 font-medium">{feature}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Espaço para o footer fixo */}
                <div className="h-24"></div>
              </div>
            )}
          </div>

          {/* Footer fixo estilo Shopee */}
          {selectedPlan && !isLoadingPlans && (
            <div className="border-t bg-white p-3 sm:p-4 flex-shrink-0 shadow-2xl">
              <div className="space-y-3">
                {/* Resumo do plano selecionado */}
                <div className="flex items-center justify-between bg-gradient-to-r from-orange-50 to-red-50 p-3 rounded-xl border-2 border-orange-200 shadow-md">
                  <div>
                    <p className="text-xs text-gray-600 font-medium">Plano selecionado:</p>
                    <p className="font-bold text-gray-900 text-sm sm:text-base">{selectedPlan.name}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl sm:text-2xl font-black text-orange-600">
                      R$ {selectedPlan.price.toFixed(2)}
                    </div>
                    <p className="text-xs text-gray-500">/mês</p>
                  </div>
                </div>

                {/* CTA principal mais chamativo */}
                <Button 
                  size="lg" 
                  className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-bold text-sm sm:text-lg py-4 sm:py-6 shadow-xl hover:shadow-2xl transition-all duration-300 rounded-xl transform hover:scale-[1.02] active:scale-[0.98]"
                  onClick={handleProceedToCheckout}
                  disabled={isLoadingPlans || !selectedPlan}
                >
                  <Zap className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                  ATIVAR AGORA - PIX OU CARTÃO
                </Button>

                {/* Indicadores de confiança */}
                <div className="flex items-center justify-center gap-4 sm:gap-6 text-xs sm:text-sm text-gray-500 pt-2 border-t border-gray-100">
                  <div className="flex items-center gap-1 sm:gap-2">
                    <Shield className="w-3 h-3 sm:w-4 sm:h-4 text-green-500" />
                    <span className="font-medium">100% Seguro</span>
                  </div>
                  <div className="flex items-center gap-1 sm:gap-2">
                    <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 text-orange-500" />
                    <span className="font-medium">Cancele Quando Quiser</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Modais de Fluxo */}
      <DadosComplementaresModal
        open={showDadosModal}
        onClose={() => setShowDadosModal(false)}
        onComplete={handleDadosComplete}
      />

      {selectedPlan && (
        <>
          <CheckoutTransparenteModal
            isOpen={showCheckout}
            onClose={() => setShowCheckout(false)}
            plan={selectedPlan}
            onPaymentSuccess={handlePaymentSuccess}
          />

          <PaymentSuccessModal
            isOpen={showSuccess}
            onClose={handleSuccessComplete}
            plan={selectedPlan}
          />
        </>
      )}
    </>
  );
}
