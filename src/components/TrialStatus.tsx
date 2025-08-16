import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, Crown } from 'lucide-react';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { TrialUpgrade } from '@/components/trial/TrialUpgrade';

export function TrialStatus() {
  const { status, loading, error } = useTrialStatus();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  if (loading) {
    return (
      <Card className="w-full">
        <CardContent className="p-4">
          <div className="animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
            <div className="h-2 bg-gray-200 rounded w-full"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return null; // Não mostrar erro para não atrapalhar a UX
  }

  if (!status) {
    return null;
  }

  if (!status.isTrialUser) {
    return null; // Não mostrar para usuários não-trial
  }

  const { daysRemaining } = status;
  const isExpiringSoon = daysRemaining <= 3;
  const isExpired = daysRemaining <= 0;

  return (
    <>
      <Card className={`w-full border-2 ${isExpired ? 'border-red-500 bg-red-50' : isExpiringSoon ? 'border-orange-500 bg-orange-50' : 'border-blue-500 bg-blue-50'}`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Crown className={`h-5 w-5 ${isExpired ? 'text-red-600' : isExpiringSoon ? 'text-orange-600' : 'text-blue-600'}`} />
            Status do Trial
            <Badge variant={isExpired ? 'destructive' : isExpiringSoon ? 'secondary' : 'default'}>
              {isExpired ? 'Expirado' : isExpiringSoon ? 'Expirando' : 'Ativo'}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Dias restantes */}
          <div className="flex items-center gap-2">
            <Clock className={`h-4 w-4 ${isExpired ? 'text-red-600' : isExpiringSoon ? 'text-orange-600' : 'text-blue-600'}`} />
            <span className="text-sm font-medium">
              {isExpired ? 'Trial expirado' : `${daysRemaining} dias restantes`}
            </span>
          </div>



          {/* Botão de upgrade */}
          {(isExpired || isExpiringSoon) && (
            <Button 
              onClick={() => setShowUpgradeModal(true)}
              className={`w-full ${isExpired ? 'bg-red-600 hover:bg-red-700' : 'bg-orange-600 hover:bg-orange-700'}`}
            >
              {isExpired ? 'Renovar Agora' : 'Fazer Upgrade'}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Modal de upgrade */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="max-w-md w-full max-h-[90vh] overflow-y-auto bg-white rounded-lg">
            <TrialUpgrade
              variant="card"
              showFeatures={true}
            />
            <div className="p-4">
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => setShowUpgradeModal(false)}
              >
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}