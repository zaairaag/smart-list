
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { Loading } from '@/components/ui/loading';

interface PaymentStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'processing';
  paymentType?: 'credit_card' | 'pix';
  onRetry?: () => void;
}

export function PaymentStatusModal({ 
  isOpen, 
  onClose, 
  status, 
  paymentType,
  onRetry 
}: PaymentStatusModalProps) {
  const getStatusConfig = () => {
    switch (status) {
      case 'approved':
        return {
          icon: <CheckCircle className="w-12 h-12 text-green-500" />,
          title: 'Pagamento Aprovado!',
          description: 'Sua assinatura foi ativada com sucesso.',
          color: 'text-green-700',
          bgColor: 'bg-green-50 border-green-200',
          showRetry: false
        };
      case 'rejected':
        return {
          icon: <XCircle className="w-12 h-12 text-red-500" />,
          title: 'Pagamento Rejeitado',
          description: paymentType === 'pix' 
            ? 'O PIX não foi pago no prazo estipulado.'
            : 'Verifique os dados do cartão e tente novamente.',
          color: 'text-red-700',
          bgColor: 'bg-red-50 border-red-200',
          showRetry: true
        };
      case 'cancelled':
        return {
          icon: <XCircle className="w-12 h-12 text-gray-500" />,
          title: 'Pagamento Cancelado',
          description: 'O pagamento foi cancelado.',
          color: 'text-gray-700',
          bgColor: 'bg-gray-50 border-gray-200',
          showRetry: true
        };
      case 'processing':
        return {
          icon: <Loading size="lg" className="text-blue-500" />,
          title: 'Processando Pagamento',
          description: 'Aguarde enquanto processamos seu pagamento...',
          color: 'text-blue-700',
          bgColor: 'bg-blue-50 border-blue-200',
          showRetry: false
        };
      default: // pending
        return {
          icon: <Clock className="w-12 h-12 text-yellow-500" />,
          title: 'Pagamento Pendente',
          description: paymentType === 'pix'
            ? 'Aguardando confirmação do PIX.'
            : 'Seu pagamento está sendo analisado.',
          color: 'text-yellow-700',
          bgColor: 'bg-yellow-50 border-yellow-200',
          showRetry: false
        };
    }
  };

  const config = getStatusConfig();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">Status do Pagamento</DialogTitle>
        </DialogHeader>

        <div className={`p-6 rounded-lg border ${config.bgColor}`}>
          <div className="text-center space-y-4">
            {config.icon}
            
            <div className="space-y-2">
              <h3 className={`text-lg font-semibold ${config.color}`}>
                {config.title}
              </h3>
              <p className="text-sm text-gray-600">
                {config.description}
              </p>
            </div>

            {status === 'pending' && paymentType === 'pix' && (
              <div className="mt-4 p-3 bg-white rounded border text-xs">
                <div className="flex items-center space-x-2 text-blue-600">
                  <AlertCircle className="w-4 h-4" />
                  <span>O PIX expira em 30 minutos</span>
                </div>
              </div>
            )}

            <div className="flex space-x-3 mt-6">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Fechar
              </Button>
              
              {config.showRetry && onRetry && (
                <Button onClick={onRetry} className="flex-1">
                  Tentar Novamente
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
