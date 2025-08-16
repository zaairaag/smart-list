
import React, { useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Check, Crown, Star, Zap, TrendingUp, Clock } from 'lucide-react';
import { SubscriptionPlan } from '@/services/planService';

interface EnhancedPlanSelectorProps {
  plans: SubscriptionPlan[];
  selectedPlanId?: string;
  onPlanSelect: (planId: string) => void;
  isLoading?: boolean;
}

export function EnhancedPlanSelector({ 
  plans, 
  selectedPlanId, 
  onPlanSelect, 
  isLoading = false 
}: EnhancedPlanSelectorProps) {
  // Auto-selecionar plano recomendado
  useEffect(() => {
    if (plans.length > 0 && !selectedPlanId) {
      // Selecionar o plano do meio se houver 3+ planos, senão o primeiro
      const recommendedIndex = plans.length >= 3 ? 1 : 0;
      const recommendedPlan = plans.sort((a, b) => a.price - b.price)[recommendedIndex];
      if (recommendedPlan) {
        onPlanSelect(recommendedPlan.id);
      }
    }
  }, [plans, selectedPlanId, onPlanSelect]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-20 bg-muted rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (plans.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
          <Crown className="w-8 h-8 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground">Nenhum plano disponível no momento</p>
      </div>
    );
  }

  // Plano único - mostrar de forma destacada
  if (plans.length === 1) {
    const plan = plans[0];
    return (
      <Card className="relative overflow-hidden border-primary bg-gradient-to-br from-primary/5 to-secondary/5 shadow-xl">
        <div className="absolute top-4 right-4">
          <Badge className="bg-gradient-to-r from-primary to-secondary text-white">
            <Star className="w-3 h-3 mr-1" />
            Recomendado
          </Badge>
        </div>
        
        <CardContent className="p-8 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center">
              <Crown className="w-8 h-8 text-white" />
            </div>
            
            <h3 className="text-2xl font-bold text-primary mb-2">{plan.name}</h3>
            {plan.trial_days > 0 && (
              <p className="text-sm text-muted-foreground mb-4 flex items-center justify-center gap-1">
                <Clock className="w-4 h-4" />
                {plan.trial_days} dias garantidos
              </p>
            )}
          </div>

          <div className="mb-6">
            <div className="flex items-baseline justify-center gap-1 mb-2">
              <span className="text-4xl font-bold text-primary">
                R$ {plan.price.toFixed(2)}
              </span>
              <span className="text-muted-foreground">/mês</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Faturado mensalmente • Cancele quando quiser
            </p>
          </div>

          <div className="bg-primary/10 px-4 py-3 rounded-full">
            <div className="flex items-center justify-center text-primary font-medium">
              <Check className="w-5 h-5 mr-2" />
              Plano Selecionado Automaticamente
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Múltiplos planos - seletor avançado
  const sortedPlans = plans.sort((a, b) => a.price - b.price);
  const recommendedIndex = sortedPlans.length >= 3 ? 1 : 0;

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-bold mb-2">Escolha o Melhor Plano Para Você</h3>
        <p className="text-muted-foreground">
          Todos os planos incluem acesso completo aos recursos premium
        </p>
      </div>
      
      <div className="grid gap-4">
        {sortedPlans.map((plan, index) => {
          const isSelected = selectedPlanId === plan.id;
          const isRecommended = index === recommendedIndex;
          const isPopular = sortedPlans.length > 2 && index === 1;
          
          return (
            <Card 
              key={plan.id} 
              className={`cursor-pointer transition-all duration-300 hover:shadow-lg relative overflow-hidden ${
                isSelected 
                  ? 'ring-2 ring-primary border-primary bg-gradient-to-r from-primary/10 to-secondary/10 shadow-xl' 
                  : 'hover:border-primary/50 hover:shadow-md'
              } ${
                isRecommended ? 'border-primary/30 shadow-md' : ''
              }`}
              onClick={() => onPlanSelect(plan.id)}
            >
              {/* Badges */}
              {(isRecommended || isPopular) && (
                <div className="absolute top-4 right-4 z-10">
                  <Badge 
                    className={`${
                      isRecommended 
                        ? 'bg-gradient-to-r from-primary to-secondary text-white' 
                        : 'bg-gradient-to-r from-orange-500 to-red-500 text-white'
                    }`}
                  >
                    <Star className="w-3 h-3 mr-1" />
                    {isRecommended ? 'Recomendado' : 'Mais Popular'}
                  </Badge>
                </div>
              )}

              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      isSelected 
                        ? 'bg-gradient-to-r from-primary to-secondary' 
                        : 'bg-muted'
                    }`}>
                      <Crown className={`w-6 h-6 ${
                        isSelected ? 'text-white' : 'text-muted-foreground'
                      }`} />
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold">{plan.name}</h4>
                      {plan.trial_days > 0 && (
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {plan.trial_days} dias garantidos
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Economia vs outros planos */}
                  {sortedPlans.length > 1 && index > 0 && (
                    <div className="text-right">
                      <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
                        <TrendingUp className="w-4 h-4" />
                        Melhor valor
                      </div>
                    </div>
                  )}
                </div>

                <div className="mb-6">
                  <div className="flex items-baseline gap-1 mb-1">
                    <span className="text-3xl font-bold text-primary">
                      R$ {plan.price.toFixed(2)}
                    </span>
                    <span className="text-muted-foreground">/mês</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {plan.currency} • Renovação automática
                  </p>
                </div>

                {/* Status de seleção */}
                <div className="pt-4 border-t">
                  {isSelected ? (
                    <div className="flex items-center justify-center text-primary bg-primary/10 px-4 py-3 rounded-full font-medium">
                      <Check className="w-4 h-4 mr-2" />
                      Plano Selecionado
                    </div>
                  ) : (
                    <Button 
                      variant="outline" 
                      className="w-full hover:bg-primary hover:text-primary-foreground border-primary/20"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlanSelect(plan.id);
                      }}
                    >
                      Selecionar Este Plano
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Recursos Premium */}
      <Card className="bg-gradient-to-r from-primary/5 to-secondary/5 border-dashed border-primary/20">
        <CardContent className="p-6">
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              <span className="font-semibold">Recursos Premium Inclusos</span>
            </div>
            
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                'Todas as ofertas disponíveis',
                'Comparação completa de preços',
                'Listas ilimitadas',
                'Histórico detalhado',
                'Alertas personalizados',
                'Suporte prioritário'
              ].map((feature, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green-600" />
                  <span className="text-muted-foreground">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
