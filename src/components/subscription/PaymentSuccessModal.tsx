
import React, { useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CheckCircle, Crown, Sparkles } from 'lucide-react';
import { SubscriptionPlan } from '@/services/planService';

interface PaymentSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan?: SubscriptionPlan | null;
}

export function PaymentSuccessModal({ isOpen, onClose, plan }: PaymentSuccessModalProps) {
  useEffect(() => {
    if (isOpen) {
      // Auto close after 5 seconds
      const timer = setTimeout(() => {
        onClose();
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <div className="text-center space-y-6 p-4">
          {/* Success Icon */}
          <div className="mx-auto w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>

          <DialogHeader>
            <div className="space-y-2">
              <div className="flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-500" />
                <h2 className="text-2xl font-bold text-green-900">Parabéns!</h2>
                <Sparkles className="w-5 h-5 text-yellow-500" />
              </div>
              <p className="text-lg text-green-700">
                Sua assinatura foi ativada com sucesso!
              </p>
            </div>
          </DialogHeader>

          {/* Plan Details */}
          {plan && (
            <Card className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
              <div className="flex items-center justify-center gap-3">
                <Crown className="w-6 h-6 text-green-600" />
                <div className="text-center">
                  <h3 className="font-semibold text-green-900">{plan.name}</h3>
                  <p className="text-sm text-green-700">
                    R$ {plan.price.toFixed(2)}/mês
                  </p>
                  {plan.trial_days > 0 && (
                    <p className="text-xs text-green-600 mt-1">
                      {plan.trial_days} dias de acesso garantido
                    </p>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Benefits */}
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Agora você tem acesso a:</h4>
            <div className="grid grid-cols-1 gap-2 text-sm text-gray-600">
              {[
                'Comparação de preços em tempo real',
                'Listas de compras ilimitadas',
                'Histórico detalhado de compras',
                'Análises de economia',
                'Notificações de ofertas',
                'Suporte prioritário'
              ].map((benefit, index) => (
                <div key={index} className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Button */}
          <Button 
            onClick={onClose}
            className="w-full bg-green-600 hover:bg-green-700"
            size="lg"
          >
            Começar a Usar Premium
          </Button>

          {/* Auto close notice */}
          <p className="text-xs text-gray-500">
            Esta janela fechará automaticamente em alguns segundos
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
