import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Edit, Trash2 } from 'lucide-react';
import { SubscriptionPlan } from '@/services/planService';
import { formatCurrency } from '@/utils/formatters';

interface PlanCardProps {
  plan: SubscriptionPlan;
  onEdit: (plan: SubscriptionPlan) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string, active: boolean) => void;
  isLoading?: boolean;
}

export const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  onEdit,
  onDelete,
  onToggleStatus,
  isLoading = false
}) => {
  return (
    <Card className={`transition-all duration-200 ${
      plan.active ? 'border-primary/20 bg-card' : 'border-border bg-muted/30'
    }`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">{plan.name}</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={plan.active ? 'default' : 'secondary'}>
              {plan.active ? 'Ativo' : 'Inativo'}
            </Badge>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Preço Mensal</span>
            <span className="text-xl font-bold text-primary">
              {formatCurrency(plan.price)}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Dias de Trial</span>
            <span className="font-medium">
              {plan.trial_days} {plan.trial_days === 1 ? 'dia' : 'dias'}
            </span>
          </div>
          
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Moeda</span>
            <span className="font-medium uppercase">{plan.currency}</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t">
          <div className="flex items-center gap-2">
            <Switch
              checked={plan.active}
              onCheckedChange={(checked) => onToggleStatus(plan.id, checked)}
              disabled={isLoading}
            />
            <span className="text-sm">
              {plan.active ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(plan)}
              disabled={isLoading}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(plan.id)}
              disabled={isLoading}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};