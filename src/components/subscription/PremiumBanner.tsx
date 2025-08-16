
import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Crown, Zap, Clock, Star, ArrowRight, Shield } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';

interface PremiumBannerProps {
  onUpgrade: () => void;
  compact?: boolean;
}

export function PremiumBanner({ onUpgrade, compact = false }: PremiumBannerProps) {
  const { status, getDaysLeftInSubscription, plan } = useSubscription();
  const daysLeft = getDaysLeftInSubscription();

  // Banner para usuários Premium - mais sutil
  if (status === 'premium') {
    return (
      <Card className="border-accent/20 bg-gradient-to-r from-accent/10 to-accent/5 p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
              <Crown className="h-5 w-5 text-accent" />
            </div>
            <div>
              <div className="font-semibold text-accent">Premium Ativo</div>
              <div className="text-sm text-accent/80">
                Todos os recursos desbloqueados
              </div>
            </div>
          </div>
          <Badge variant="default" className="bg-accent/20 text-accent border-accent/30">
            <Crown className="h-3 w-3 mr-1" />
            Premium
          </Badge>
        </div>
      </Card>
    );
  }

  // Banner principal para conversão - otimizado para mobile
  const planPrice = plan?.price || 29.90;

  if (compact) {
    return (
      <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-primary/10 via-primary/5 to-secondary/10 shadow-lg max-w-sm">
        <div className="relative p-4 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center flex-shrink-0">
              <Crown className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-primary text-sm">
                Upgrade Premium
              </div>
              <div className="flex items-center gap-1">
                <span className="text-lg font-bold text-primary">
                  R$ {planPrice.toFixed(2)}
                </span>
                <span className="text-xs text-muted-foreground">/mês</span>
              </div>
            </div>
          </div>

          <Button 
            onClick={onUpgrade}
            size="sm"
            className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white font-medium text-sm"
          >
            <Zap className="w-4 h-4 mr-2" />
            Ver Planos
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-primary/10 via-primary/5 to-secondary/10 shadow-xl">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(0,0,0,.1)_1px,transparent_0)] [background-size:20px_20px]" />
      </div>
      
      <div className="relative p-4 md:p-6 space-y-4 md:space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <Badge variant="secondary" className="bg-gradient-to-r from-primary/20 to-secondary/20 text-primary border-0">
              <Star className="w-3 h-3 mr-1" />
              Premium
            </Badge>
          </div>
          
          <h3 className="text-lg md:text-xl font-bold text-foreground">
            Acesso Completo
          </h3>
          <p className="text-sm text-muted-foreground">
            Compare preços de <strong>todos os supermercados</strong> e economize muito mais
          </p>
        </div>

        {/* Pricing Highlight */}
        <div className="text-center p-4 rounded-xl bg-gradient-to-r from-primary/5 to-secondary/5 border border-primary/20">
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="text-2xl font-bold text-primary">
              R$ {planPrice.toFixed(2)}
            </span>
            <span className="text-muted-foreground">/mês</span>
          </div>
          {status === 'free' && daysLeft > 0 && (
            <div className="flex items-center justify-center gap-2 text-sm">
              <Clock className="w-4 h-4 text-warning" />
              <span className="text-warning/80">
                {daysLeft} dias restantes do teste
              </span>
            </div>
          )}
        </div>

        {/* Quick Benefits - Grid responsivo */}
        <div className="grid grid-cols-2 gap-2 md:gap-3 text-xs md:text-sm">
          {[
            '🛒 Todas as ofertas',
            '📊 Comparação completa',
            '⚡ Alertas de preços',
            '🎯 Economia garantida'
          ].map((benefit, index) => (
            <div key={index} className="flex items-center gap-2 p-2 rounded-lg bg-white/50">
              <span>{benefit}</span>
            </div>
          ))}
        </div>

        {/* CTA Button */}
        <Button 
          onClick={onUpgrade}
          size="lg"
          className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
        >
          <Crown className="w-4 h-4 mr-2" />
          Ver Planos Premium
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>

        {/* Trust Indicators */}
        <div className="text-center space-y-1">
          <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <Shield className="w-3 h-3 text-accent" />
              <span>Pagamento Seguro</span>
            </div>
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3 text-primary" />
              <span>Sem Compromisso</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Cancele quando quiser • Suporte 24/7
          </p>
        </div>
      </div>
    </Card>
  );
}
