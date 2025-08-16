import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SubscriptionPlan, CreateSubscriptionPlan, UpdateSubscriptionPlan } from '@/services/planService';

const planSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório').max(100, 'Nome muito longo'),
  price: z.number().min(0.01, 'Preço deve ser maior que zero'),
  currency: z.string().min(1, 'Moeda é obrigatória'),
  trial_days: z.number().min(0, 'Dias de trial deve ser maior ou igual a zero'),
  active: z.boolean()
});

type PlanFormData = z.infer<typeof planSchema>;

interface PlanFormProps {
  plan?: SubscriptionPlan;
  onSubmit: (data: CreateSubscriptionPlan | UpdateSubscriptionPlan) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

export const PlanForm: React.FC<PlanFormProps> = ({
  plan,
  onSubmit,
  onCancel,
  isLoading = false
}) => {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<PlanFormData>({
    resolver: zodResolver(planSchema),
    defaultValues: {
      name: plan?.name || '',
      price: plan?.price || 29.90,
      currency: plan?.currency || 'BRL',
      trial_days: plan?.trial_days || 7,
      active: plan?.active ?? true
    }
  });

  const watchedCurrency = watch('currency');
  const watchedActive = watch('active');

  const handleFormSubmit = async (data: PlanFormData) => {
    await onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Nome do Plano</Label>
        <Input
          id="name"
          {...register('name')}
          placeholder="Ex: Premium"
          disabled={isLoading}
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="price">Preço (Mensal)</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            {...register('price', { valueAsNumber: true })}
            placeholder="29.90"
            disabled={isLoading}
          />
          {errors.price && (
            <p className="text-sm text-destructive">{errors.price.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="currency">Moeda</Label>
          <Select value={watchedCurrency} onValueChange={(value) => setValue('currency', value)}>
            <SelectTrigger disabled={isLoading}>
              <SelectValue placeholder="Selecione a moeda" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BRL">BRL - Real Brasileiro</SelectItem>
              <SelectItem value="USD">USD - Dólar Americano</SelectItem>
              <SelectItem value="EUR">EUR - Euro</SelectItem>
            </SelectContent>
          </Select>
          {errors.currency && (
            <p className="text-sm text-destructive">{errors.currency.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="trial_days">Dias de Trial Gratuito</Label>
        <Input
          id="trial_days"
          type="number"
          {...register('trial_days', { valueAsNumber: true })}
          placeholder="7"
          disabled={isLoading}
        />
        {errors.trial_days && (
          <p className="text-sm text-destructive">{errors.trial_days.message}</p>
        )}
        <p className="text-xs text-muted-foreground">
          Número de dias que o usuário pode usar gratuitamente antes de ser cobrado
        </p>
      </div>

      <div className="flex items-center space-x-2">
        <Switch
          id="active"
          checked={watchedActive}
          onCheckedChange={(checked) => setValue('active', checked)}
          disabled={isLoading}
        />
        <Label htmlFor="active">Plano ativo</Label>
      </div>

      <div className="flex gap-3 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Salvando...' : plan ? 'Atualizar' : 'Criar'} Plano
        </Button>
      </div>
    </form>
  );
};