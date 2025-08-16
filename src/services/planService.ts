import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { logger } from '@/utils/logger';

// Interface do plano de assinatura
export interface SubscriptionPlan {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  currency: string;
  interval: 'day' | 'week' | 'month' | 'year';
  interval_count: number;
  trial_days: number;
  features?: string[] | null;
  highlight_text?: string | null;
  active: boolean;
  is_popular?: boolean;
  position?: number;
  mercadopago_plan_id?: string | null;
  billing_scheme?: string;
  free_trial_frequency?: number;
  transaction_amount?: number;
  repetitions?: number | null;
  frequency?: number;
  frequency_type?: 'days' | 'weeks' | 'months';
  billing_day?: number | null;
  billing_day_proportional?: boolean;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// Para criação, exigimos apenas nome e preço; demais campos terão defaults.
export type CreateSubscriptionPlan = Pick<SubscriptionPlan, 'name' | 'price'> & Partial<Omit<SubscriptionPlan, 'id' | 'created_at' | 'updated_at' | 'name' | 'price'>>;
export type UpdateSubscriptionPlan = Partial<Omit<SubscriptionPlan, 'id' | 'created_at' | 'updated_at'>>;

// Tipos para integração com Mercado Pago
export interface MercadoPagoPlanConfig {
  auto_recurring: {
    frequency: number;
    frequency_type: 'days' | 'weeks' | 'months';
    transaction_amount: number;
    currency_id: string;
    free_trial?: {
      frequency: number;
      frequency_type: 'days' | 'weeks' | 'months';
    };
  };
}

export interface SubscriptionPlanWithStats extends SubscriptionPlan {
  subscriber_count?: number;
  monthly_revenue?: number;
  active_subscribers?: number;
}

export class PlanService extends ServiceBase {
  async getAllPlans(): Promise<ServiceResult<SubscriptionPlan[]>> {
    return this.executeQuery(
      async () => {
        return await supabase
          .from('subscription_plans')
          .select('*')
          .order('created_at', { ascending: false });
      },
      'getAllPlans'
    );
  }

  async getActivePlans(): Promise<ServiceResult<SubscriptionPlan[]>> {
    return this.executeQuery(
      async () => {
        return await supabase
          .from('subscription_plans')
          .select('*')
          .eq('active', true)
          .order('price', { ascending: true });
      },
      'getActivePlans'
    );
  }

  async getPlanById(id: string): Promise<ServiceResult<SubscriptionPlan | null>> {
    return this.executeQuery(
      async () => {
        return await supabase
          .from('subscription_plans')
          .select('*')
          .eq('id', id)
          .single();
      },
      'getPlanById'
    );
  }

  async createPlan(data: CreateSubscriptionPlan): Promise<ServiceResult<SubscriptionPlan>> {
    return this.executeQuery(
      async () => {
        // Validação: preço deve ser maior que 0
        if (data.price <= 0) {
          throw new Error('O preço deve ser maior que zero');
        }

        // Definir defaults seguros quando não enviados pelo frontend
        const payload: Omit<SubscriptionPlan, 'id' | 'created_at' | 'updated_at'> = {
          name: data.name,
          price: data.price,
          currency: data.currency || 'BRL',
          interval: data.interval || 'month',
          interval_count: data.interval_count ?? 1,
          trial_days: data.trial_days ?? 0,
          features: data.features ?? null,
          highlight_text: data.highlight_text ?? null,
          active: data.active ?? true,
          is_popular: data.is_popular ?? false,
          position: data.position ?? 0,
          mercadopago_plan_id: data.mercadopago_plan_id ?? null,
          billing_scheme: data.billing_scheme,
          free_trial_frequency: data.free_trial_frequency,
          transaction_amount: data.transaction_amount,
          repetitions: data.repetitions ?? null,
          frequency: data.frequency,
          frequency_type: data.frequency_type,
          billing_day: data.billing_day ?? null,
          billing_day_proportional: data.billing_day_proportional ?? false,
          metadata: data.metadata || {}
        };

        // Validação: trial_days deve ser >= 0 (após defaults)
        if (payload.trial_days < 0) {
          throw new Error('Dias de trial deve ser maior ou igual a zero');
        }

        return await supabase
          .from('subscription_plans')
          .insert(payload)
          .select()
          .single();
      },
      'createPlan'
    );
  }

  async updatePlan(id: string, data: UpdateSubscriptionPlan): Promise<ServiceResult<SubscriptionPlan>> {
    return this.executeQuery(
      async () => {
        logger.info('[planService.updatePlan] iniciando via RPC', { id, data });
        
        // Validações se os campos estão sendo atualizados
        if (data.price !== undefined && data.price <= 0) {
          throw new Error('O preço deve ser maior que zero');
        }
        if (data.trial_days !== undefined && data.trial_days < 0) {
          throw new Error('Dias de trial deve ser maior ou igual a zero');
        }

        // Usar RPC SECURITY DEFINER para contornar RLS e garantir persistência
        const rpcResult = await supabase.rpc('admin_update_subscription_plan', {
          p_id: id,
          p_name: data.name || null,
          p_price: data.price || null,
          p_is_popular: data.is_popular || null,
          p_position: data.position || null,
          p_active: data.active || null
        });

        if (rpcResult.error) {
          logger.error('[planService.updatePlan] erro RPC', rpcResult.error);
          throw new Error(`Erro ao atualizar plano: ${rpcResult.error.message}`);
        }

        logger.info('[planService.updatePlan] RPC success', { id, name: rpcResult.data?.name });
        
        return {
          data: rpcResult.data,
          error: null
        };
      },
      'updatePlan'
    );
  }

  async deletePlan(id: string): Promise<ServiceResult<void>> {
    return this.executeQuery(
      async () => {
        // Verificar se existem assinaturas ativas para este plano
        const { data: subscriptions, error: checkError } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('status', 'active')
          .limit(1);

        if (checkError) throw checkError;

        if (subscriptions && subscriptions.length > 0) {
          throw new Error('Não é possível excluir um plano com assinaturas ativas');
        }

        const result = await supabase
          .from('subscription_plans')
          .delete()
          .eq('id', id);

        return result;
      },
      'deletePlan'
    );
  }

  async togglePlanStatus(id: string, active: boolean): Promise<ServiceResult<SubscriptionPlan>> {
    return this.updatePlan(id, { active });
  }

  // Método para criar ou atualizar plano integrado com Mercado Pago
  async createOrUpdateMercadoPagoPlan(data: {
    id?: string;
    name: string;
    description?: string;
    price: number;
    currency?: string;
    interval?: 'day' | 'week' | 'month' | 'year';
    interval_count?: number;
    trial_days?: number;
    features?: string[];
    highlight_text?: string;
    is_popular?: boolean;
    position?: number;
    active?: boolean;
    mercadopago_plan_id?: string;
    metadata?: Record<string, unknown>;
  }): Promise<ServiceResult<SubscriptionPlan>> {
    return this.executeQuery(
      async () => {
        const { data: result, error } = await supabase
          .rpc('create_or_update_mercadopago_plan', {
            p_id: data.id || null,
            p_name: data.name,
            p_description: data.description || null,
            p_price: data.price,
            p_currency: data.currency || 'BRL',
            p_interval: data.interval || 'month',
            p_interval_count: data.interval_count || 1,
            p_trial_days: data.trial_days || 0,
            p_features: data.features || null,
            p_highlight_text: data.highlight_text || null,
            p_is_popular: data.is_popular || false,
            p_position: data.position || 0,
            p_active: data.active ?? true,
            p_mercadopago_plan_id: data.mercadopago_plan_id || null,
            p_metadata: data.metadata || {}
          });

        if (error) throw error;
        return result;
      },
      'createOrUpdateMercadoPagoPlan'
    );
  }

  // Método para sincronizar plano com resposta do Mercado Pago
  async syncPlanWithMercadoPago(planId: string, mercadoPagoResponse: Record<string, unknown>): Promise<ServiceResult<SubscriptionPlan>> {
    return this.executeQuery(
      async () => {
        const { data, error } = await supabase
          .rpc('sync_plan_with_mercadopago', {
            p_plan_id: planId,
            p_mercadopago_response: mercadoPagoResponse
          });

        if (error) throw error;
        return data;
      },
      'syncPlanWithMercadoPago'
    );
  }

  // Método para obter planos com estatísticas
  async getPlansWithStats(): Promise<ServiceResult<SubscriptionPlanWithStats[]>> {
    return this.executeQuery(
      async () => {
        const { data, error } = await supabase
          .rpc('get_plans_with_stats');

        if (error) throw error;
        
        // Mapear os dados retornados para o formato esperado
        return data?.map((plan: Record<string, unknown>) => ({
          ...plan,
          interval: plan.plan_interval,
          position: plan.plan_position
        } as SubscriptionPlanWithStats)) || [];
      },
      'getPlansWithStats'
    );
  }

  // Método para criar plano no Mercado Pago via API
  async createMercadoPagoPlan(planData: {
    name: string;
    price: number;
    interval: 'day' | 'week' | 'month' | 'year';
    interval_count: number;
    trial_days?: number;
    currency?: string;
  }): Promise<ServiceResult<MercadoPagoPlanConfig>> {
    return this.executeQuery(
      async () => {
        // Configuração do plano para o Mercado Pago
        const mercadoPagoConfig: MercadoPagoPlanConfig = {
          auto_recurring: {
            frequency: planData.interval_count,
            frequency_type: planData.interval === 'month' ? 'months' : 
                           planData.interval === 'week' ? 'weeks' : 'days',
            transaction_amount: planData.price,
            currency_id: planData.currency || 'BRL',
          }
        };

        // Se houver período de teste
        if (planData.trial_days && planData.trial_days > 0) {
          mercadoPagoConfig.auto_recurring.free_trial = {
            frequency: planData.trial_days,
            frequency_type: 'days'
          };
        }

        // Aqui você faria a chamada real para a API do Mercado Pago
        // Por enquanto, retornamos um mock da resposta
        // TODO: Integrar com API real do Mercado Pago
        const mockResponse = {
          id: `plan_${Date.now()}`,
          status: 'active',
          ...mercadoPagoConfig
        };

        return { data: mockResponse, error: null };
      },
      'createMercadoPagoPlan'
    );
  }
}

export const planService = new PlanService();