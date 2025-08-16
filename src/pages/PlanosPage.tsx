import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Crown, 
  Check, 
  Zap, 
  Star, 
  Clock, 
  Shield,
  Infinity,
  TrendingUp,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { useSubscriptionPlans } from '@/hooks/useSubscriptionPlans';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { SubscriptionPlan } from '@/services/planService';
import { useNavigate } from 'react-router-dom';
import OptimizedSkeleton from '@/components/OptimizedSkeleton';

export default function PlanosPage() {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const navigate = useNavigate();
  
  const { 
    plans, 
    loading: plansLoading, 
    fetchPlans 
  } = useSubscriptionPlans();
  
  const { 
    daysRemaining, 
    isExpired, 
    resourceUsage 
  } = useTrialStatus();

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const handleSelectPlan = (plan: SubscriptionPlan) => {
    navigate(`/checkout?plan=${plan.id}`);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const getBillingCycleText = (cycle: string) => {
    switch (cycle) {
      case 'monthly': return 'mês';
      case 'yearly': return 'ano';
      case 'weekly': return 'semana';
      default: return cycle;
    }
  };

  const features = [
    {
      icon: <Infinity className="h-4 w-4" />,
      title: 'Listas Ilimitadas',
      description: 'Crie quantas listas quiser'
    },
    {
      icon: <Star className="h-4 w-4" />,
      title: 'Ofertas Exclusivas',
      description: 'Acesso a promoções especiais'
    },
    {
      icon: <TrendingUp className="h-4 w-4" />,
      title: 'Analytics Avançado',
      description: 'Relatórios detalhados de economia'
    },
    {
      icon: <Shield className="h-4 w-4" />,
      title: 'Suporte Prioritário',
      description: 'Atendimento preferencial'
    },
    {
      icon: <Zap className="h-4 w-4" />,
      title: 'Comparação Inteligente',
      description: 'Compare preços automaticamente'
    },
    {
      icon: <Clock className="h-4 w-4" />,
      title: 'Histórico Completo',
      description: 'Acesso a todo histórico de compras'
    }
  ];

  if (plansLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <OptimizedSkeleton className="h-8 w-64 mx-auto mb-4" />
          <OptimizedSkeleton className="h-4 w-96 mx-auto" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <OptimizedSkeleton key={i} className="h-96" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="flex items-center justify-center mb-4">
          <Crown className="h-8 w-8 text-primary mr-2" />
          <h1 className="text-3xl font-bold">Escolha Seu Plano</h1>
        </div>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Desbloqueie todo o potencial do Oferta Smart Lista e economize ainda mais nas suas compras
        </p>
        
        {/* Status do Trial */}
        {!isExpired && daysRemaining > 0 && (
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg max-w-md mx-auto">
            <p className="text-blue-800 font-medium">
              🎉 Você ainda tem {daysRemaining} dias de trial gratuito!
            </p>
            <p className="text-blue-600 text-sm mt-1">
              Aproveite para testar todos os recursos premium
            </p>
          </div>
        )}
      </div>

      {/* Planos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
        {plans.map((plan) => (
          <Card 
            key={plan.id}
            className={`
              relative transition-all duration-300 hover:shadow-lg hover:scale-[1.02]
              ${plan.is_popular ? 'border-primary shadow-lg' : 'border-border'}
            `}
          >
            {plan.is_popular && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <Badge className="bg-primary text-primary-foreground px-4 py-1">
                  <Sparkles className="h-3 w-3 mr-1" />
                  Mais Popular
                </Badge>
              </div>
            )}
            
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-xl">{plan.name}</CardTitle>
              {plan.description && (
                <p className="text-muted-foreground text-sm">{plan.description}</p>
              )}
              
              <div className="mt-4">
                <div className="text-3xl font-bold">
                  {formatPrice(plan.price)}
                </div>
                <div className="text-muted-foreground">
                  /{getBillingCycleText(plan.billing_cycle)}
                </div>
              </div>
              
              {plan.trial_days > 0 && (
                <Badge variant="secondary" className="mt-2">
                  {plan.trial_days} dias grátis
                </Badge>
              )}
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Features do Plano */}
              {plan.features && plan.features.length > 0 ? (
                <div className="space-y-3">
                  {plan.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <Check className="h-4 w-4 text-green-600 shrink-0" />
                      <span className="text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="text-green-600">
                        {feature.icon}
                      </div>
                      <div>
                        <span className="font-medium text-sm">{feature.title}</span>
                        <span className="text-muted-foreground text-xs ml-2">{feature.description}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Botão de Seleção */}
              <Button 
                onClick={() => handleSelectPlan(plan)}
                className={`
                  w-full h-12 text-base font-medium
                  ${plan.is_popular ? 'bg-primary hover:bg-primary/90' : ''}
                `}
                variant={plan.is_popular ? 'default' : 'outline'}
              >
                <Crown className="h-5 w-5 mr-2" />
                Escolher {plan.name}
                <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Garantias e Informações */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            <span>Pagamento Seguro</span>
          </div>
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4" />
            <span>Garantia de 30 dias</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            <span>Cancele quando quiser</span>
          </div>
        </div>
        
        <p className="text-xs text-muted-foreground">
          Todos os planos incluem acesso completo aos recursos premium. 
          Você pode alterar ou cancelar sua assinatura a qualquer momento.
        </p>
      </div>
    </div>
  );
}