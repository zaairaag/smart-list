
import React from 'react';
import { EnhancedPlanSelector } from './subscription/EnhancedPlanSelector';
import { SubscriptionPlan } from '@/services/planService';

interface PlanSelectorProps {
  plans: SubscriptionPlan[];
  selectedPlanId?: string;
  onPlanSelect: (planId: string) => void;
  isLoading?: boolean;
  showPricing?: boolean;
}

// Wrapper para manter compatibilidade
export function PlanSelector({ onPlanSelect, ...props }: PlanSelectorProps) {
  return (
    <EnhancedPlanSelector
      {...props}
      onPlanSelect={onPlanSelect}
    />
  );
}
