import React from 'react';
import { TrialStatus } from '@/components/TrialStatus';
import { TrialBanner } from '@/components/trial/TrialBanner';
import { TrialLimitGuard } from '@/components/TrialLimitGuard';
import { TrialUpgrade } from '@/components/trial/TrialUpgrade';
import { TrialResourceType } from '@/types/trial';

interface TrialIntegrationProps {
  showStatus?: boolean;
  showBanner?: boolean;
  children?: React.ReactNode;
}

/**
 * Componente de integração que combina todos os elementos do sistema de trial
 * para facilitar a implementação em diferentes páginas
 */
export function TrialIntegration({ 
  showStatus = true, 
  showBanner = true, 
  children 
}: TrialIntegrationProps) {
  return (
    <div className="space-y-4">
      {showStatus && <TrialStatus />}
      {showBanner && <TrialBanner />}
      {children}
    </div>
  );
}

/**
 * Hook para facilitar o uso do TrialLimitGuard em componentes
 */
export function useTrialGuard() {
  const createGuard = (
    resourceType: TrialResourceType,
    children: React.ReactNode,
    fallback?: React.ReactNode
  ) => (
    <TrialLimitGuard 
      resourceType={resourceType} 
      fallback={fallback}
    >
      {children}
    </TrialLimitGuard>
  );

  return { createGuard, TrialLimitGuard };
}

/**
 * Componente para exibir upgrade em modais ou páginas específicas
 */
interface TrialUpgradeWrapperProps {
  variant?: 'card' | 'banner';
  showFeatures?: boolean;
}

export function TrialUpgradeWrapper({
  variant = 'card',
  showFeatures = true
}: TrialUpgradeWrapperProps) {
  return (
    <TrialUpgrade
      variant={variant}
      showFeatures={showFeatures}
    />
  );
}

// Exportar todos os componentes para facilitar importação
export {
  TrialStatus,
  TrialBanner,
  TrialLimitGuard,
  TrialUpgrade
};