import React, { useState, useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { AlertTriangle, Crown, Zap } from 'lucide-react';
import { TrialResourceType } from '@/types/trial';
import { useTrialStatus } from '@/hooks/useTrialStatus';

interface TrialLimitGuardProps {
  resourceType: TrialResourceType;
  incrementBy?: number;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  showProgress?: boolean;
  onUpgradeClick?: () => void;
}

export const TrialLimitGuard: React.FC<TrialLimitGuardProps> = ({
  resourceType,
  incrementBy = 1,
  children,
  fallback,
  showProgress = true,
  onUpgradeClick
}) => {
  const { 
    isTrialUser, 
    validateResourceAccess, 
    getResourceUsage,
    loading 
  } = useTrialStatus();
  
  const [canAccess, setCanAccess] = useState(true);
  const [validationResult, setValidationResult] = useState<any>(null);

  useEffect(() => {
    const checkAccess = async () => {
      if (!isTrialUser) {
        setCanAccess(true);
        return;
      }

      const result = await validateResourceAccess(resourceType, incrementBy);
      setValidationResult(result);
      setCanAccess(result?.isAllowed || false);
    };

    checkAccess();
  }, [isTrialUser, resourceType, incrementBy, validateResourceAccess]);

  const resourceUsage = getResourceUsage(resourceType);

  const getResourceLabel = (type: TrialResourceType) => {
    switch (type) {
      case TrialResourceType.LISTS:
        return 'listas de compras';
      case TrialResourceType.FAVORITES:
        return 'produtos favoritos';
      case TrialResourceType.ITEMS_PER_LIST:
        return 'itens por lista';
      case TrialResourceType.PRICE_ALERTS:
        return 'alertas de preço';
      case TrialResourceType.EXPORTS:
        return 'exportações';
      default:
        return 'recursos';
    }
  };

  if (loading) {
    return <div className="animate-pulse bg-gray-200 h-8 rounded"></div>;
  }

  // Se não é usuário trial, permitir tudo
  if (!isTrialUser) {
    return <>{children}</>;
  }

  // Se pode acessar, mostrar conteúdo com progresso opcional
  if (canAccess) {
    return (
      <div className="space-y-2">
        {showProgress && resourceUsage && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{getResourceLabel(resourceType)}</span>
              <span>{resourceUsage.current}/{resourceUsage.limit}</span>
            </div>
            <Progress 
              value={resourceUsage.percentage} 
              className="h-1"
              style={{
                '--progress-background': resourceUsage.percentage >= 80 ? '#ef4444' : 
                                       resourceUsage.percentage >= 70 ? '#f59e0b' : '#10b981'
              } as React.CSSProperties}
            />
            {resourceUsage.percentage > 80 && (
              <p className="text-xs text-yellow-600 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                Próximo do limite ({resourceUsage.limit - resourceUsage.current} restantes)
              </p>
            )}
          </div>
        )}
        {children}
      </div>
    );
  }

  // Se não pode acessar, mostrar bloqueio
  const defaultFallback = (
    <Alert className="border-orange-200 bg-orange-50">
      <Crown className="h-4 w-4 text-orange-600" />
      <AlertDescription className="space-y-3">
        <div>
          <p className="font-medium text-orange-800">
            Limite de {getResourceLabel(resourceType)} atingido
          </p>
          <p className="text-sm text-orange-700">
            {validationResult?.reason || `Você atingiu o limite de ${resourceUsage?.limit || 0} ${getResourceLabel(resourceType)} no seu trial.`}
          </p>
        </div>
        
        {resourceUsage && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-orange-700">
              <span>Uso atual</span>
              <span>{resourceUsage.current}/{resourceUsage.limit}</span>
            </div>
            <Progress value={100} className="h-2 bg-orange-100" />
          </div>
        )}

        <Button 
          onClick={onUpgradeClick}
          className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
          size="sm"
        >
          <Zap className="h-4 w-4 mr-2" />
          Fazer Upgrade Agora
        </Button>
      </AlertDescription>
    </Alert>
  );

  return fallback || defaultFallback;
};