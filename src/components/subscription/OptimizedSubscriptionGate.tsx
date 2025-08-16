
import React, { useState } from 'react';
import { useSubscription } from '@/hooks/useSubscription';
import { Loading } from '@/components/ui/loading';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clock, Shield, Crown, Sparkles } from 'lucide-react';
import { StreamlinedPaywallModal } from './StreamlinedPaywallModal';
import { PremiumBanner } from './PremiumBanner';

interface OptimizedSubscriptionGateProps {
  children: React.ReactNode;
}

export function OptimizedSubscriptionGate({ children }: OptimizedSubscriptionGateProps) {
  const { 
    hasAccess, 
    isLoading, 
    status, 
    plan,
    getDaysLeftInSubscription,
    isSubscriptionExpiringSoon
  } = useSubscription();
  
  const [showPaywall, setShowPaywall] = useState(false);
  const daysLeft = getDaysLeftInSubscription();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/20">
        <div className="text-center space-y-6">
          <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center">
            <Sparkles className="w-8 h-8 text-white animate-pulse" />
          </div>
          <div>
            <Loading size="lg" className="mb-4" />
            <h3 className="text-lg font-semibold mb-2">Verificando Acesso</h3>
            <p className="text-muted-foreground">Carregando seus dados...</p>
          </div>
        </div>
      </div>
    );
  }

  // Usuário tem acesso - mostrar conteúdo com banner inteligente
  if (hasAccess) {
    return (
      <>
        <div>{children}</div>
        
        {/* Banner flutuante apenas para usuários free ou expirando */}
        {(status === 'free' || isSubscriptionExpiringSoon()) && (
          <div className="fixed bottom-6 right-6 z-50 max-w-sm">
            <PremiumBanner 
              onUpgrade={() => setShowPaywall(true)}
              compact={true}
            />
          </div>
        )}
        
        <StreamlinedPaywallModal
          isOpen={showPaywall}
          onClose={() => setShowPaywall(false)}
          showCloseButton={true}
        />
      </>
    );
  }

  // Status free - teste expirado - tela otimizada
  if (status === 'free') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-muted/10 to-primary/5">
        <Card className="w-full max-w-md shadow-2xl border-0 bg-white/95 backdrop-blur-sm">
          <div className="p-8 text-center space-y-6">
            {/* Header com animação */}
            <div className="space-y-4">
              <div className="relative mx-auto w-20 h-20">
                <div className="absolute inset-0 bg-gradient-to-r from-orange-400 to-red-500 rounded-full animate-pulse opacity-20" />
                <div className="relative w-full h-full bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center">
                  <Clock className="w-10 h-10 text-white" />
                </div>
              </div>
              
              <div>
                <h1 className="text-2xl font-bold mb-2">Teste Expirado</h1>
                <p className="text-muted-foreground">
                  Continue com <strong>acesso completo</strong> a todas as ofertas
                </p>
              </div>
            </div>

            {/* Preview do valor */}
            <Card className="p-4 bg-gradient-to-r from-primary/5 to-secondary/5 border border-primary/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Crown className="w-8 h-8 text-primary" />
                  <div className="text-left">
                    <div className="font-semibold text-primary">Premium</div>
                    <div className="text-xs text-muted-foreground">Acesso total</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-primary">
                    R$ {plan?.price?.toFixed(2) || '29,90'}
                  </div>
                  <div className="text-xs text-muted-foreground">/mês</div>
                </div>
              </div>
            </Card>

            {/* Benefícios rápidos */}
            <div className="space-y-3 text-sm">
              {[
                '🛒 Todas as ofertas disponíveis',
                '📊 Comparação completa de preços',
                '⚡ Alertas personalizados',
                '🎯 Economia garantida'
              ].map((benefit, index) => (
                <div key={index} className="flex items-center gap-2 text-left">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                  <span className="text-muted-foreground">{benefit}</span>
                </div>
              ))}
            </div>

            {/* CTA Principal */}
            <div className="space-y-3 pt-2">
              <Button 
                size="lg" 
                className="w-full bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white font-bold shadow-lg hover:shadow-xl transition-all duration-300"
                onClick={() => setShowPaywall(true)}
              >
                <Crown className="w-5 h-5 mr-2" />
                Ativar Premium Agora
              </Button>
              
              <p className="text-xs text-muted-foreground">
                Pagamento seguro • Cancele quando quiser
              </p>
            </div>
          </div>
        </Card>

        <StreamlinedPaywallModal
          isOpen={showPaywall}
          onClose={() => setShowPaywall(false)}
          title="Ativar Premium"
          subtitle="Acesso completo a todas as ofertas e recursos"
        />
      </div>
    );
  }

  // Status bloqueado - tela de erro
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-muted/30">
      <Card className="w-full max-w-md p-8 text-center space-y-6 border-destructive/20">
        <div className="space-y-4">
          <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center">
            <Shield className="w-8 h-8 text-destructive" />
          </div>
          
          <div>
            <h1 className="text-2xl font-bold text-destructive mb-2">
              Acesso Restrito
            </h1>
            <p className="text-muted-foreground">
              {status === 'suspended' 
                ? 'Sua conta foi suspensa temporariamente.'
                : 'Sua conta foi bloqueada.'
              }
            </p>
          </div>
        </div>

        <div className="p-4 bg-muted/50 rounded-lg">
          <p className="text-sm text-muted-foreground">
            Entre em contato com o suporte para mais informações.
          </p>
        </div>

        <Button 
          variant="outline"
          onClick={() => setShowPaywall(true)}
          className="w-full"
        >
          Renovar Acesso
        </Button>

        <StreamlinedPaywallModal
          isOpen={showPaywall}
          onClose={() => setShowPaywall(false)}
          title="Renovar Acesso"
          subtitle="Renove sua assinatura para continuar"
        />
      </Card>
    </div>
  );
}
