import React, { useState, useEffect, useCallback } from 'react';
import { 
  CreditCard, 
  Key, 
  Globe, 
  Webhook, 
  AlertCircle, 
  CheckCircle,
  XCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Save,
  TestTube,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Clock,
  Activity
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { paymentConfigService, PaymentGatewayConfig, PaymentTransactionLog, DashboardStats } from '@/services/paymentConfigService';

export function PaymentConfigTab() {
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showKeys, setShowKeys] = useState(false);
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [config, setConfig] = useState<PaymentGatewayConfig>({
    gateway_name: 'mercadopago',
    environment: 'sandbox',
    public_key: '',
    access_token: '',
    client_id: '',
    client_secret: '',
    webhook_secret: '',
    webhook_url: '',
    webhook_events: [
      'payment.created',
      'payment.updated',
      'payment.approved',
      'payment.rejected',
      'payment.cancelled',
      'payment.refunded',
      'subscription.created',
      'subscription.updated',
      'subscription.cancelled',
      'subscription.paused'
    ],
    auto_capture: true,
    statement_descriptor: 'OFERTA SMART',
    notification_url: '',
    binary_mode: false,
    active: true
  });

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentLogs, setRecentLogs] = useState<PaymentTransactionLog[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Definir funções com useCallback
  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      console.log('[PaymentConfigTab] Carregando configuração...', { gateway: 'mercadopago', environment });
      const result = await paymentConfigService.getGatewayConfig('mercadopago', environment);
      console.log('[PaymentConfigTab] Resultado do carregamento:', result);
      
      if (result.data) {
        console.log('[PaymentConfigTab] Configuração carregada:', result.data);
        
        // Garantir que webhook_events seja sempre um array
        const loadedConfig = {
          ...result.data,
          webhook_events: result.data.webhook_events || [
            'payment.created',
            'payment.updated', 
            'payment.approved',
            'payment.rejected',
            'payment.cancelled',
            'payment.refunded',
            'subscription.created',
            'subscription.updated',
            'subscription.cancelled',
            'subscription.paused'
          ]
        };
        
        console.log('[PaymentConfigTab] Webhook events carregados:', loadedConfig.webhook_events);
        setConfig(loadedConfig);
      } else {
        console.log('[PaymentConfigTab] Nenhuma configuração encontrada, usando padrão');
        // Se não encontrou configuração, manter o estado inicial
      }
    } catch (error) {
      console.error('[PaymentConfigTab] Erro ao carregar configuração:', error);
    } finally {
      setLoading(false);
    }
  }, [environment]);

  const loadDashboard = useCallback(async () => {
    try {
      const [statsResult, logsResult] = await Promise.all([
        paymentConfigService.getDashboardStats(),
        paymentConfigService.getTransactionLogs({ limit: 20 })
      ]);

      if (statsResult.data) setStats(statsResult.data);
      if (logsResult.data) setRecentLogs(logsResult.data);
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
    }
  }, []);

  // Carregar configuração atual
  useEffect(() => {
    loadConfig();
    loadDashboard();
  }, [loadConfig, loadDashboard]);

  const handleSave = async () => {
    setLoading(true);
    try {
      console.log('[PaymentConfigTab] ===== INÍCIO SALVAMENTO =====');
      console.log('[PaymentConfigTab] Configuração sendo salva:', config);
      console.log('[PaymentConfigTab] webhook_events antes de salvar:', config.webhook_events);
      console.log('[PaymentConfigTab] webhook_events tipo:', typeof config.webhook_events);
      console.log('[PaymentConfigTab] webhook_events array?:', Array.isArray(config.webhook_events));
      
      const result = await paymentConfigService.saveGatewayConfig(config);
      
      console.log('[PaymentConfigTab] ===== RESULTADO SALVAMENTO =====');
      console.log('[PaymentConfigTab] Resultado completo:', result);
      console.log('[PaymentConfigTab] result.data:', result.data);
      console.log('[PaymentConfigTab] result.data.webhook_events:', result.data?.webhook_events);
      
      if (result.data) {
        console.log('[PaymentConfigTab] ===== RECARREGANDO DADOS =====');
        // Recarregar dados atualizados
        await loadConfig();
        toast.success('Configuração salva com sucesso!');
      } else if (result.error) {
        toast.error(`Erro ao salvar: ${result.error.message || 'Erro desconhecido'}`);
      }
    } catch (error) {
      console.error('[PaymentConfigTab] Erro ao salvar configuração:', error);
      toast.error(`Erro ao salvar configuração: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      console.log('[PaymentConfigTab] Iniciando teste de conexão...', config);
      
      const result = await paymentConfigService.testGatewayConnection(config);
      
      console.log('[PaymentConfigTab] Resultado do teste:', result);
      console.log('[PaymentConfigTab] Tipo do resultado:', typeof result);
      console.log('[PaymentConfigTab] Keys do resultado:', result ? Object.keys(result) : null);
      console.log('[PaymentConfigTab] result.data:', result?.data);
      console.log('[PaymentConfigTab] result.error:', result?.error);
      console.log('[PaymentConfigTab] result.data?.success:', result?.data?.success);
      console.log('[PaymentConfigTab] result.data?.message:', result?.data?.message);
      
      if (result.data?.success) {
        console.log('[PaymentConfigTab] Chamando toast.success com:', result.data.message);
        toast.success(result.data.message);
      } else if (result.error) {
        console.error('[PaymentConfigTab] Erro no resultado:', result.error);
        toast.error(`Erro: ${result.error.message || 'Falha no teste de conexão'}`);
      } else {
        console.warn('[PaymentConfigTab] Resultado inválido - não passou em nenhuma condição');
        console.warn('[PaymentConfigTab] result:', result);
        toast.error('Falha no teste de conexão - resultado inválido');
      }
    } catch (error) {
      console.error('[PaymentConfigTab] Erro ao testar conexão:', error);
      toast.error(`Erro ao testar conexão: ${error instanceof Error ? error.message : 'Erro desconhecido'}`);
    } finally {
      setTesting(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
    toast.success('Dashboard atualizado!');
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ReactNode }> = {
      success: { variant: 'default', icon: <CheckCircle className="h-3 w-3" /> },
      failed: { variant: 'destructive', icon: <XCircle className="h-3 w-3" /> },
      pending: { variant: 'secondary', icon: <Clock className="h-3 w-3" /> },
      processing: { variant: 'secondary', icon: <RefreshCw className="h-3 w-3 animate-spin" /> },
      refunded: { variant: 'outline', icon: <RefreshCw className="h-3 w-3" /> }
    };
    
    const config = variants[status] || { variant: 'outline', icon: null };
    
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        {config.icon}
        {status}
      </Badge>
    );
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="config" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="config">
            <Key className="h-4 w-4 mr-2" />
            Configuração
          </TabsTrigger>
          <TabsTrigger value="webhooks">
            <Webhook className="h-4 w-4 mr-2" />
            Webhooks
          </TabsTrigger>
          <TabsTrigger value="dashboard">
            <Activity className="h-4 w-4 mr-2" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="logs">
            <ScrollArea className="h-4 w-4 mr-2" />
            Logs
          </TabsTrigger>
        </TabsList>

        {/* Aba de Configuração */}
        <TabsContent value="config" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Configuração do Mercado Pago
                </span>
                <div className="flex items-center gap-2">
                  <Select value={environment} onValueChange={(v) => setEnvironment(v as 'sandbox' | 'production')}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sandbox">
                        <Badge variant="secondary">Sandbox</Badge>
                      </SelectItem>
                      <SelectItem value="production">
                        <Badge variant="destructive">Produção</Badge>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => setShowKeys(!showKeys)}
                  >
                    {showKeys ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </CardTitle>
              <CardDescription>
                Configure as credenciais e parâmetros do gateway de pagamento
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Credenciais Principais */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium">Credenciais de API</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="public_key">Public Key</Label>
                    <Input
                      id="public_key"
                      type={showKeys ? 'text' : 'password'}
                      value={config.public_key || ''}
                      onChange={(e) => setConfig({ ...config, public_key: e.target.value })}
                      placeholder="TEST-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="access_token">Access Token</Label>
                    <Input
                      id="access_token"
                      type={showKeys ? 'text' : 'password'}
                      value={config.access_token || ''}
                      onChange={(e) => setConfig({ ...config, access_token: e.target.value })}
                      placeholder="TEST-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="client_id">Client ID (Opcional)</Label>
                    <Input
                      id="client_id"
                      type={showKeys ? 'text' : 'password'}
                      value={config.client_id || ''}
                      onChange={(e) => setConfig({ ...config, client_id: e.target.value })}
                      placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxx"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="client_secret">Client Secret (Opcional)</Label>
                    <Input
                      id="client_secret"
                      type={showKeys ? 'text' : 'password'}
                      value={config.client_secret || ''}
                      onChange={(e) => setConfig({ ...config, client_secret: e.target.value })}
                      placeholder="xxxxxxxxxxxxxxxxxxxxxxxxxx"
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Configurações Gerais */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium">Configurações Gerais</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="statement_descriptor">Descrição no Extrato</Label>
                    <Input
                      id="statement_descriptor"
                      value={config.statement_descriptor || ''}
                      onChange={(e) => setConfig({ ...config, statement_descriptor: e.target.value })}
                      placeholder="OFERTA SMART"
                      maxLength={22}
                    />
                    <p className="text-xs text-muted-foreground">
                      Aparece no extrato do cartão do cliente
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notification_url">URL de Notificação</Label>
                    <Input
                      id="notification_url"
                      value={config.notification_url || ''}
                      onChange={(e) => setConfig({ ...config, notification_url: e.target.value })}
                      placeholder="https://seusite.com/api/notifications"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Captura Automática</Label>
                    <p className="text-xs text-muted-foreground">
                      Capturar pagamentos automaticamente após aprovação
                    </p>
                  </div>
                  <Switch
                    checked={config.auto_capture}
                    onCheckedChange={(checked) => setConfig({ ...config, auto_capture: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Modo Binário</Label>
                    <p className="text-xs text-muted-foreground">
                      Pagamentos aprovados ou rejeitados instantaneamente
                    </p>
                  </div>
                  <Switch
                    checked={config.binary_mode}
                    onCheckedChange={(checked) => setConfig({ ...config, binary_mode: checked })}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Gateway Ativo</Label>
                    <p className="text-xs text-muted-foreground">
                      Ativar/desativar processamento de pagamentos
                    </p>
                  </div>
                  <Switch
                    checked={config.active}
                    onCheckedChange={(checked) => setConfig({ ...config, active: checked })}
                  />
                </div>
              </div>

              {/* Botões de Ação */}
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={handleTest}
                  disabled={testing || !config.access_token || !config.public_key}
                >
                  {testing ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Testando...
                    </>
                  ) : (
                    <>
                      <TestTube className="h-4 w-4 mr-2" />
                      Testar Conexão
                    </>
                  )}
                </Button>
                <Button onClick={handleSave} disabled={loading}>
                  {loading ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar Configuração
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba de Webhooks */}
        <TabsContent value="webhooks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Webhook className="h-5 w-5" />
                Configuração de Webhooks
              </CardTitle>
              <CardDescription>
                Configure os webhooks para receber notificações de eventos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="webhook_url">URL do Webhook</Label>
                <Input
                  id="webhook_url"
                  value={config.webhook_url || ''}
                  onChange={(e) => setConfig({ ...config, webhook_url: e.target.value })}
                  placeholder="https://seusite.com/api/webhooks/mercadopago"
                />
                <p className="text-xs text-muted-foreground">
                  URL que receberá as notificações do Mercado Pago
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhook_secret">Webhook Secret</Label>
                <Input
                  id="webhook_secret"
                  type={showKeys ? 'text' : 'password'}
                  value={config.webhook_secret || ''}
                  onChange={(e) => setConfig({ ...config, webhook_secret: e.target.value })}
                  placeholder="Chave secreta para validação"
                />
                <p className="text-xs text-muted-foreground">
                  Usado para validar a autenticidade dos webhooks recebidos
                </p>
              </div>
              <div className="space-y-2">
                <Label>Eventos para Monitorar</Label>
                <div className="grid grid-cols-2 gap-2 p-4 border rounded-lg">
                  {[
                    'payment.created',
                    'payment.updated',
                    'payment.approved',
                    'payment.rejected',
                    'payment.cancelled',
                    'payment.refunded',
                    'subscription.created',
                    'subscription.updated',
                    'subscription.cancelled',
                    'subscription.paused'
                  ].map((event) => (
                    <div key={event} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={event}
                        checked={config.webhook_events?.includes(event)}
                        onChange={(e) => {
                          const events = config.webhook_events || [];
                          if (e.target.checked) {
                            setConfig({ ...config, webhook_events: [...events, event] });
                          } else {
                            setConfig({ ...config, webhook_events: events.filter(e => e !== event) });
                          }
                        }}
                        className="rounded border-gray-300"
                      />
                      <Label htmlFor={event} className="text-sm font-normal cursor-pointer">
                        {event}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex gap-2">
                  <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-blue-900">
                      Configuração no Mercado Pago
                    </p>
                    <p className="text-sm text-blue-700">
                      Adicione esta URL nas configurações de webhook do seu painel Mercado Pago:
                    </p>
                    <code className="block mt-2 p-2 bg-white rounded text-xs">
                      {config.webhook_url || 'https://seusite.com/api/webhooks/mercadopago'}
                    </code>
                  </div>
                </div>
              </div>

              {/* Botão de Salvar Webhooks */}
              <div className="flex justify-end gap-2 pt-4">
                <Button onClick={handleSave} disabled={loading}>
                  {loading ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Salvar Webhooks
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba de Dashboard */}
        <TabsContent value="dashboard" className="space-y-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Visão Geral de Pagamentos</h3>
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
            </Button>
          </div>

          {stats && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {/* Card Hoje */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Hoje</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(stats.today.total_revenue)}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats.today.total_transactions} transações
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    {stats.today.success_rate > 70 ? (
                      <TrendingUp className="h-3 w-3 text-green-600" />
                    ) : (
                      <TrendingDown className="h-3 w-3 text-red-600" />
                    )}
                    <span className="text-xs">
                      {stats.today.success_rate.toFixed(1)}% aprovadas
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Card Ontem */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Ontem</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(stats.yesterday.total_revenue)}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats.yesterday.total_transactions} transações
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    {stats.yesterday.success_rate > 70 ? (
                      <TrendingUp className="h-3 w-3 text-green-600" />
                    ) : (
                      <TrendingDown className="h-3 w-3 text-red-600" />
                    )}
                    <span className="text-xs">
                      {stats.yesterday.success_rate.toFixed(1)}% aprovadas
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Card 7 Dias */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Últimos 7 dias</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(stats.last7Days.total_revenue)}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats.last7Days.total_transactions} transações
                  </p>
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-green-600">Aprovadas:</span>
                      <span>{stats.last7Days.successful_payments}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-red-600">Falhas:</span>
                      <span>{stats.last7Days.failed_payments}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Card 30 Dias */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Últimos 30 dias</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(stats.last30Days.total_revenue)}</div>
                  <p className="text-xs text-muted-foreground">
                    {stats.last30Days.total_transactions} transações
                  </p>
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>Taxa de sucesso:</span>
                      <span className="font-medium">
                        {stats.last30Days.success_rate.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>Reembolsos:</span>
                      <span>{formatCurrency(stats.last30Days.total_refunded || 0)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Transações Recentes no Dashboard */}
          <Card>
            <CardHeader>
              <CardTitle>Transações Recentes</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                <div className="space-y-2">
                  {stats?.recentTransactions.map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                      <div className="flex items-center gap-3">
                        {getStatusBadge(log.status)}
                        <div>
                          <p className="text-sm font-medium">{log.event_type}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(log.created_at).toLocaleString('pt-BR')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        {log.amount && (
                          <p className="text-sm font-medium">{formatCurrency(log.amount)}</p>
                        )}
                        {log.payment_id && (
                          <p className="text-xs text-muted-foreground">ID: {log.payment_id}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Aba de Logs */}
        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Logs de Transações</CardTitle>
              <CardDescription>
                Histórico completo de todas as transações e eventos de pagamento
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px]">
                <div className="space-y-2">
                  {recentLogs.map((log) => (
                    <div key={log.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getStatusBadge(log.status)}
                          <span className="text-sm font-medium">{log.event_type}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(log.created_at).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {log.payment_id && (
                          <div>
                            <span className="text-muted-foreground">Payment ID:</span>
                            <span className="ml-1 font-mono">{log.payment_id}</span>
                          </div>
                        )}
                        {log.transaction_id && (
                          <div>
                            <span className="text-muted-foreground">Transaction ID:</span>
                            <span className="ml-1 font-mono">{log.transaction_id}</span>
                          </div>
                        )}
                        {log.amount && (
                          <div>
                            <span className="text-muted-foreground">Valor:</span>
                            <span className="ml-1 font-medium">{formatCurrency(log.amount)}</span>
                          </div>
                        )}
                        {log.webhook_id && (
                          <div>
                            <span className="text-muted-foreground">Webhook ID:</span>
                            <span className="ml-1 font-mono">{log.webhook_id}</span>
                          </div>
                        )}
                      </div>

                      {log.gateway_error && (
                        <div className="mt-2 p-2 bg-red-50 rounded text-xs">
                          <span className="font-medium text-red-700">Erro:</span>
                          <pre className="mt-1 text-red-600">
                            {JSON.stringify(log.gateway_error, null, 2)}
                          </pre>
                        </div>
                      )}

                      {log.metadata && Object.keys(log.metadata).length > 0 && (
                        <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                          <span className="font-medium">Metadata:</span>
                          <pre className="mt-1 text-muted-foreground">
                            {JSON.stringify(log.metadata, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
