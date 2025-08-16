import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PlanForm } from './PlanForm';
import { SubscriptionPlan, CreateSubscriptionPlan, UpdateSubscriptionPlan } from '@/services/planService';

interface PlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan?: SubscriptionPlan;
  onSubmit: (data: CreateSubscriptionPlan | UpdateSubscriptionPlan) => Promise<void>;
  isLoading?: boolean;
}

export const PlanModal: React.FC<PlanModalProps> = ({
  isOpen,
  onClose,
  plan,
  onSubmit,
  isLoading = false
}) => {
  const handleSubmit = async (data: CreateSubscriptionPlan | UpdateSubscriptionPlan) => {
    await onSubmit(data);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {plan ? 'Editar Plano' : 'Criar Novo Plano'}
          </DialogTitle>
        </DialogHeader>
        
        <PlanForm
          plan={plan}
          onSubmit={handleSubmit}
          onCancel={onClose}
          isLoading={isLoading}
        />
      </DialogContent>
    </Dialog>
  );
};