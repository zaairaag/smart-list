import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Clock, 
  Crown, 
  AlertCircle, 
  X, 
  Zap
} from 'lucide-react';
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { TrialUpgrade } from './TrialUpgrade';
import { cn } from '@/lib/utils';

interface TrialBannerProps {
  className?: string;
  dismissible?: boolean;
  compact?: boolean;
}

export const TrialBanner: React.FC<TrialBannerProps> = ({
  className,
  dismissible = true,
  compact = false
}) => {
  const { status: trialStatus, loading } = useTrialStatus();
  const [isDismissed, setIsDismissed] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);

  if (loading || !trialStatus || !trialStatus.isTrialUser || isDismissed) {
    return null;
  }

  const { daysRemaining, resources } = trialStatus;
  const isExpired = daysRemaining <= 0;
  const resourceUsage = resources || [];
  
  // Verificar se está próximo dos limites
  const nearLimits = resourceUsage.filter(usage => {
    const percentage = (usage.current_usage / usage.max_allowed) * 100;
    return percentage >= 80;
  });

  const isUrgent = isExpired || daysRemaining <= 3;
  const isWarning = daysRemaining <= 7 || nearLimits.length > 0;

  const getBannerStyle = () => {
    if (isExpired) {
      return 'bg-gradient-to-r from-red-500 to-red-600 text-white';
    }
    if (isUrgent) {
      return 'bg-gradient-to-r from-orange-500 to-red-500 text-white';
    }
    if (isWarning) {
      return 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white';
    }
    return 'bg-gradient-to-r from-blue-500 to-purple-600 text-white';
  };

  const getMessage = () => {
    if (isExpired) {
      return 'Seu trial expirou! Faça upgrade para continuar usando.';
    }
    if (daysRemaining <= 1) {
      return 'Último dia de trial! Não perca suas listas.';
    }
    if (daysRemaining <= 3) {
      return `Apenas ${daysRemaining} dias restantes no seu trial!`;
    }
    if (nearLimits.length > 0) {
      return 'Você está próximo dos limites do trial.';
    }
    return `${daysRemaining} dias restantes no seu trial gratuito!`;
  };

  const getActionText = () => {
    if (isExpired) return 'Reativar Agora';
    if (isUrgent) return 'Upgrade Urgente';
    return 'Ver Premium';
  };

  if (compact) {
    return (
      <div className={cn(
        'flex items-center justify-between p-3 rounded-lg shadow-sm',
        getBannerStyle(),
        className
      )}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {isUrgent ? (
              <AlertCircle className="h-4 w-4" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
            <span className="text-sm font-medium">{getMessage()}</span>
          </div>
          
          {!isExpired && (
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
              {daysRemaining} dias
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            className="bg-white/20 hover:bg-white/30 text-white border-white/30"
            onClick={() => setShowUpgrade(true)}
          >
            <Crown className="h-3 w-3 mr-1" />
            {getActionText()}
          </Button>
          
          {dismissible && (
            <Button
              size="sm"
              variant="ghost"
              className="text-white hover:bg-white/20 p-1"
              onClick={() => setIsDismissed(true)}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={cn(
        'relative overflow-hidden rounded-lg shadow-lg',
        getBannerStyle(),
        className
      )}>
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent transform -skew-x-12"></div>
        </div>

        <div className="relative p-6">
          <div className="flex items-center justify-between">
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-full">
                  {isUrgent ? (
                    <AlertCircle className="h-5 w-5" />
                  ) : (
                    <Crown className="h-5 w-5" />
                  )}
                </div>
                
                <div>
                  <h3 className="font-semibold text-lg">
                    {isExpired ? 'Trial Expirado' : 'Trial Ativo'}
                  </h3>
                  <p className="text-sm opacity-90">{getMessage()}</p>
                </div>
              </div>

              {!isExpired && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Progresso do trial</span>
                    <span className="font-medium">{daysRemaining} de 14 dias</span>
                  </div>
                  <Progress 
                    value={((14 - daysRemaining) / 14) * 100} 
                    className="h-2 bg-white/20"
                  />
                </div>
              )}

              {nearLimits.length > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <Zap className="h-4 w-4" />
                  <span>
                    {nearLimits.length} recurso{nearLimits.length > 1 ? 's' : ''} próximo{nearLimits.length > 1 ? 's' : ''} do limite
                  </span>
                </div>
              )}
            </div>



            {dismissible && (
              <Button
                size="sm"
                variant="ghost"
                className="absolute top-2 right-2 text-white hover:bg-white/20 p-1"
                onClick={() => setIsDismissed(true)}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Upgrade */}
      {showUpgrade && (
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
                onClick={() => setShowUpgrade(false)}
              >
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};