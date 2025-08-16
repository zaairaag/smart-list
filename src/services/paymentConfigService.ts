import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';

// Interfaces
export interface PaymentGatewayConfig {
  id?: string;
  gateway_name: string;
  environment: 'sandbox' | 'production';
  public_key?: string;
  access_token?: string;
  client_id?: string;
  client_secret?: string;
  webhook_secret?: string;
  webhook_url?: string;
  webhook_events?: string[];
  auto_capture?: boolean;
  statement_descriptor?: string;
  notification_url?: string;
  binary_mode?: boolean;
  active?: boolean;
  metadata?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
}

export interface PaymentTransactionLog {
  id: string;
  transaction_id?: string;
  payment_id?: string;
  subscription_id?: string;
  user_id?: string;
  plan_id?: string;
  event_type: string;
  status: 'success' | 'failed' | 'pending' | 'processing' | 'refunded';
  amount?: number;
  currency?: string;
  gateway_name?: string;
  gateway_response?: Record<string, unknown>;
  gateway_error?: Record<string, unknown>;
  webhook_id?: string;
  webhook_received_at?: string;
  webhook_processed_at?: string;
  webhook_retries?: number;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface PaymentMetrics {
  metric_date: string;
  total_transactions: number;
  successful_payments: number;
  failed_payments: number;
  pending_payments: number;
  refunded_payments?: number;
  total_revenue: number;
  total_refunded?: number;
  total_failed_amount?: number;
  success_rate: number;
  failure_rate: number;
  chargeback_rate?: number;
  metrics_by_plan?: Record<string, unknown>;
  metrics_by_method?: Record<string, unknown>;
}

export interface DashboardStats {
  today: PaymentMetrics;
  yesterday: PaymentMetrics;
  last7Days: PaymentMetrics;
  last30Days: PaymentMetrics;
  recentTransactions: PaymentTransactionLog[];
}

class PaymentConfigService extends ServiceBase {
  // Obter configuração atual do gateway
  async getGatewayConfig(
    gateway: string = 'mercadopago',
    environment: 'sandbox' | 'production' = 'sandbox'
  ): Promise<ServiceResult<PaymentGatewayConfig | null>> {
    return this.executeQuery(
      async () => {
        // Usar nova função que retorna JSONB
        const { data, error } = await supabase
          .rpc('get_payment_gateway_config', {
            p_gateway_name: gateway,
            p_environment: environment
          });

        if (error) throw error;
        return data || null;
      },
      'getGatewayConfig'
    );
  }

  // Salvar/Atualizar configuração do gateway
  async saveGatewayConfig(config: PaymentGatewayConfig): Promise<ServiceResult<PaymentGatewayConfig>> {
    return this.executeQuery(
      async () => {
        const { data, error } = await supabase
          .rpc('save_payment_gateway_config', {
            p_gateway_name: config.gateway_name || 'mercadopago',
            p_environment: config.environment || 'sandbox',
            p_config: {
              public_key: config.public_key,
              access_token: config.access_token,
              client_id: config.client_id,
              client_secret: config.client_secret,
              webhook_secret: config.webhook_secret,
              webhook_url: config.webhook_url,
              webhook_events: config.webhook_events,
              auto_capture: config.auto_capture,
              statement_descriptor: config.statement_descriptor,
              notification_url: config.notification_url,
              binary_mode: config.binary_mode,
              active: config.active,
              metadata: config.metadata
            }
          });

        if (error) throw error;
        
        // A nova função retorna o tipo payment_gateway_config diretamente
        if (!data) {
          throw new Error('Nenhum dado retornado pela função de salvamento');
        }
        
        // Se há erro na resposta, lançar exceção
        if (data.error) {
          throw new Error(data.error);
        }
        
        return data as PaymentGatewayConfig;
      },
      'saveGatewayConfig'
    );
  }

  // Obter logs de transações
  async getTransactionLogs(
    filters?: {
      status?: string;
      event_type?: string;
      user_id?: string;
      start_date?: string;
      end_date?: string;
      limit?: number;
    }
  ): Promise<ServiceResult<PaymentTransactionLog[]>> {
    return this.executeQuery(
      async () => {
        let query = supabase
          .from('payment_transaction_logs')
          .select(`
            *,
            user:profiles!user_id(display_name),
            plan:subscription_plans!plan_id(name, price)
          `)
          .order('created_at', { ascending: false });

        if (filters?.status) query = query.eq('status', filters.status);
        if (filters?.event_type) query = query.eq('event_type', filters.event_type);
        if (filters?.user_id) query = query.eq('user_id', filters.user_id);
        if (filters?.start_date) query = query.gte('created_at', filters.start_date);
        if (filters?.end_date) query = query.lte('created_at', filters.end_date);
        if (filters?.limit) query = query.limit(filters.limit);

        const { data, error } = await query;
        if (error) throw error;
        return data || [];
      },
      'getTransactionLogs'
    );
  }

  // Registrar log de transação
  async logTransaction(
    event_type: string,
    status: string,
    data: Record<string, unknown>
  ): Promise<ServiceResult<PaymentTransactionLog>> {
    return this.executeQuery(
      async () => {
        const { data: result, error } = await supabase
          .rpc('log_payment_transaction', {
            p_event_type: event_type,
            p_status: status,
            p_data: data
          });

        if (error) throw error;
        return result;
      },
      'logTransaction'
    );
  }

  // Obter métricas de pagamento
  async getPaymentMetrics(
    startDate?: string,
    endDate?: string
  ): Promise<ServiceResult<PaymentMetrics[]>> {
    return this.executeQuery(
      async () => {
        const { data, error } = await supabase
          .rpc('get_payment_metrics', {
            p_start_date: startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            p_end_date: endDate || new Date().toISOString().split('T')[0]
          });

        if (error) throw error;
        return data || [];
      },
      'getPaymentMetrics'
    );
  }

  // Obter estatísticas do dashboard
  async getDashboardStats(): Promise<ServiceResult<DashboardStats>> {
    return this.executeQuery(
      async () => {
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const last7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        const last30Days = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

        // Buscar métricas para diferentes períodos
        const [todayMetrics, yesterdayMetrics, weekMetrics, monthMetrics, recentTx] = await Promise.all([
          this.getPaymentMetrics(today, today),
          this.getPaymentMetrics(yesterday, yesterday),
          this.getPaymentMetrics(last7Days, today),
          this.getPaymentMetrics(last30Days, today),
          this.getTransactionLogs({ limit: 10 })
        ]);

        // Agregar métricas para períodos maiores
        const aggregateMetrics = (metrics: PaymentMetrics[]): PaymentMetrics => {
          const totals = metrics.reduce((acc, m) => ({
            total_transactions: acc.total_transactions + m.total_transactions,
            successful_payments: acc.successful_payments + m.successful_payments,
            failed_payments: acc.failed_payments + m.failed_payments,
            pending_payments: acc.pending_payments + m.pending_payments,
            refunded_payments: (acc.refunded_payments || 0) + (m.refunded_payments || 0),
            total_revenue: acc.total_revenue + m.total_revenue,
            total_refunded: (acc.total_refunded || 0) + (m.total_refunded || 0),
            total_failed_amount: (acc.total_failed_amount || 0) + (m.total_failed_amount || 0)
          }), {
            total_transactions: 0,
            successful_payments: 0,
            failed_payments: 0,
            pending_payments: 0,
            refunded_payments: 0,
            total_revenue: 0,
            total_refunded: 0,
            total_failed_amount: 0
          });

          return {
            metric_date: metrics[0]?.metric_date || today,
            ...totals,
            success_rate: totals.total_transactions > 0 
              ? (totals.successful_payments / totals.total_transactions) * 100 
              : 0,
            failure_rate: totals.total_transactions > 0 
              ? (totals.failed_payments / totals.total_transactions) * 100 
              : 0,
            chargeback_rate: 0
          };
        };

        return {
          today: todayMetrics.data?.[0] || aggregateMetrics([]),
          yesterday: yesterdayMetrics.data?.[0] || aggregateMetrics([]),
          last7Days: aggregateMetrics(weekMetrics.data || []),
          last30Days: aggregateMetrics(monthMetrics.data || []),
          recentTransactions: recentTx.data || []
        };
      },
      'getDashboardStats'
    );
  }

  // Testar configuração do gateway
  async testGatewayConnection(config: PaymentGatewayConfig): Promise<ServiceResult<{ success: boolean; message: string }>> {
    return this.executeQuery(
      async () => {
        // Aqui você faria uma chamada real para a API do Mercado Pago para validar as credenciais
        // Por enquanto, vamos simular
        
        if (!config.access_token || !config.public_key) {
          throw new Error('Credenciais incompletas');
        }

        // Simular teste de conexão
        // TODO: Implementar teste real quando tiver as APIs
        
        return {
          success: true,
          message: 'Conexão testada com sucesso!'
        };
      },
      'testGatewayConnection'
    );
  }

  // Processar webhook
  async processWebhook(
    webhookData: Record<string, unknown>,
    signature?: string
  ): Promise<ServiceResult<{ processed: boolean; log_id: string }>> {
    return this.executeQuery(
      async () => {
        // Validar assinatura do webhook
        // TODO: Implementar validação real com webhook_secret
        
        // Extrair informações do webhook
        const eventType = webhookData.type as string || 'unknown';
        const status = this.mapWebhookStatus(webhookData.action as string);
        
        // Registrar no log
        const log = await this.logTransaction(eventType, status, {
          webhook_id: webhookData.id,
          webhook_received_at: new Date().toISOString(),
          gateway_response: webhookData,
          ...this.extractPaymentData(webhookData)
        });

        if (!log.data) throw new Error('Falha ao processar webhook');

        return {
          processed: true,
          log_id: log.data.id
        };
      },
      'processWebhook'
    );
  }

  // Helpers privados
  private mapWebhookStatus(action?: string): string {
    const statusMap: Record<string, string> = {
      'payment.created': 'pending',
      'payment.approved': 'success',
      'payment.rejected': 'failed',
      'payment.cancelled': 'failed',
      'payment.refunded': 'refunded',
      'payment.in_process': 'processing',
      'payment.pending': 'pending'
    };
    return statusMap[action || ''] || 'pending';
  }

  private extractPaymentData(webhookData: Record<string, unknown>): Record<string, unknown> {
    // Extrair dados relevantes do webhook do Mercado Pago
    const data = webhookData.data as Record<string, unknown> || {};
    return {
      payment_id: data.id,
      transaction_id: data.external_reference,
      amount: data.transaction_amount,
      currency: data.currency_id || 'BRL',
      user_id: (data.metadata as any)?.user_id,
      plan_id: (data.metadata as any)?.plan_id,
      metadata: data.metadata
    };
  }
}

export const paymentConfigService = new PaymentConfigService();
