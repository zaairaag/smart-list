# Implementação do Sistema de Trial - Fase 3: Componentes UI

## 🎯 Objetivo
Criar componentes visuais intuitivos para usuários trial e interface administrativa completa.

## 🎨 Componentes para Usuários

### 1. Indicador de Trial no Header
```typescript
// src/components/trial/TrialBanner.tsx
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Clock, Crown, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function TrialBanner() {
  const { isTrialUser, daysRemaining, isExpiringSoon } = useTrialStatus();
  const navigate = useNavigate();

  if (!isTrialUser) return null;

  const progressPercentage = Math.max(0, Math.min(100, (daysRemaining / 15) * 100));

  return (
    <div className={cn(
      "w-full py-2 px-4 flex items-center justify-between gap-4 transition-colors",
      isExpiringSoon ? "bg-orange-50 border-b border-orange-200" : "bg-blue-50 border-b border-blue-200"
    )}>
      <div className="flex items-center gap-3 flex-1">
        <div className={cn(
          "p-2 rounded-full",
          isExpiringSoon ? "bg-orange-100" : "bg-blue-100"
        )}>
          {isExpiringSoon ? (
            <AlertCircle className="h-4 w-4 text-orange-600" />
          ) : (
            <Clock className="h-4 w-4 text-blue-600" />
          )}
        </div>
        
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className={cn(
              "text-sm font-medium",
              isExpiringSoon ? "text-orange-900" : "text-blue-900"
            )}>
              {isExpiringSoon 
                ? `Seu período de teste expira em ${daysRemaining} ${daysRemaining === 1 ? 'dia' : 'dias'}!`
                : `${daysRemaining} dias restantes no período de teste`
              }
            </p>
          </div>
          
          <Progress 
            value={progressPercentage} 
            className="h-1.5 mt-1 max-w-xs"
            indicatorClassName={isExpiringSoon ? "bg-orange-500" : "bg-blue-500"}
          />
        </div>
      </div>

      <Button
        size="sm"
        variant={isExpiringSoon ? "default" : "outline"}
        onClick={() => navigate('/perfil')}
        className="shrink-0"
      >
        <Crown className="mr-1.5 h-3.5 w-3.5" />
        Fazer Upgrade
      </Button>
    </div>
  );
}
```

### 2. Indicador de Uso de Recursos
```typescript
// src/components/trial/ResourceUsageCard.tsx
import { useTrialResource } from '@/hooks/useTrialResource';
import { TrialResourceType } from '@/types/trial';
import { Progress } from '@/components/ui/progress';
import { Card } from '@/components/ui/card';
import { 
  ShoppingCart, 
  Heart, 
  Bell, 
  FileDown,
  AlertCircle,
  CheckCircle2 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ResourceUsageCardProps {
  resourceType: TrialResourceType;
  className?: string;
}

const resourceIcons = {
  [TrialResourceType.LISTS]: ShoppingCart,
  [TrialResourceType.FAVORITES]: Heart,
  [TrialResourceType.PRICE_ALERTS]: Bell,
  [TrialResourceType.EXPORTS]: FileDown,
  [TrialResourceType.ITEMS_PER_LIST]: ShoppingCart,
};

const resourceLabels = {
  [TrialResourceType.LISTS]: 'Listas de Compras',
  [TrialResourceType.FAVORITES]: 'Produtos Favoritos',
  [TrialResourceType.PRICE_ALERTS]: 'Alertas de Preço',
  [TrialResourceType.EXPORTS]: 'Exportações',
  [TrialResourceType.ITEMS_PER_LIST]: 'Itens por Lista',
};

export function ResourceUsageCard({ resourceType, className }: ResourceUsageCardProps) {
  const { validation, isNearLimit, hasReachedLimit } = useTrialResource(resourceType);

  if (!validation) return null;

  const Icon = resourceIcons[resourceType];
  const label = resourceLabels[resourceType];
  const percentage = validation.percentage;

  const getStatusColor = () => {
    if (hasReachedLimit) return 'text-red-600 bg-red-50';
    if (isNearLimit) return 'text-orange-600 bg-orange-50';
    return 'text-green-600 bg-green-50';
  };

  const getProgressColor = () => {
    if (hasReachedLimit) return 'bg-red-500';
    if (isNearLimit) return 'bg-orange-500';
    return 'bg-green-500';
  };

  return (
    <Card className={cn("p-4", className)}>
      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className={cn("p-2 rounded-lg", getStatusColor())}>
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <h4 className="font-medium text-sm">{label}</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                {validation.currentUsage} de {validation.limit} usados
              </p>
            </div>
          </div>
          
          <div className={cn("flex items-center gap-1 text-xs font-medium", 
            hasReachedLimit ? "text-red-600" : 
            isNearLimit ? "text-orange-600" : 
            "text-green-600"
          )}>
            {hasReachedLimit ? (
              <>
                <AlertCircle className="h-3 w-3" />
                Limite atingido
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3 w-3" />
                {validation.remainingUsage} disponíveis
              </>
            )}
          </div>
        </div>

        <div className="space-y-1">
          <Progress 
            value={percentage} 
            className="h-2"
            indicatorClassName={getProgressColor()}
          />
          <p className="text-xs text-right text-muted-foreground">
            {Math.round(percentage)}% utilizado
          </p>
        </div>

        {isNearLimit && !hasReachedLimit && (
          <div className="flex items-center gap-2 p-2 bg-orange-50 rounded-md">
            <AlertCircle className="h-3.5 w-3.5 text-orange-600 shrink-0" />
            <p className="text-xs text-orange-800">
              Você está próximo do limite. Considere fazer upgrade para continuar usando sem restrições.
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
```

### 3. Trial Gate Component
```typescript
// src/components/trial/TrialGate.tsx
import { ReactNode } from 'react';
import { useTrialResource } from '@/hooks/useTrialResource';
import { TrialResourceType } from '@/types/trial';
import { Button } from '@/components/ui/button';
import { Crown, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useState } from 'react';

interface TrialGateProps {
  resourceType: TrialResourceType;
  children: ReactNode;
  onBlock?: () => void;
  customMessage?: string;
  showUpgradeOption?: boolean;
}

export function TrialGate({ 
  resourceType, 
  children, 
  onBlock,
  customMessage,
  showUpgradeOption = true
}: TrialGateProps) {
  const navigate = useNavigate();
  const { canUseResource, validation } = useTrialResource(resourceType);
  const [showBlockDialog, setShowBlockDialog] = useState(false);

  // Se pode usar o recurso, renderizar children normalmente
  if (canUseResource) {
    return <>{children}</>;
  }

  // Se chegou aqui, recurso está bloqueado
  const handleBlock = () => {
    setShowBlockDialog(true);
    onBlock?.();
  };

  // Clonar elemento filho e adicionar onClick
  const childElement = children as React.ReactElement;
  const blockedElement = React.cloneElement(childElement, {
    onClick: handleBlock,
    disabled: true,
    className: `${childElement.props.className || ''} opacity-60 cursor-not-allowed`
  });

  return (
    <>
      {blockedElement}
      
      <AlertDialog open={showBlockDialog} onOpenChange={setShowBlockDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-100 rounded-full">
                <Lock className="h-6 w-6 text-orange-600" />
              </div>
              <AlertDialogTitle>Limite do Plano Trial Atingido</AlertDialogTitle>
            </div>
            <AlertDialogDescription className="space-y-3">
              <p>
                {customMessage || 
                  `Você atingiu o limite de ${validation?.limit} ${getResourceLabel(resourceType)} no plano trial.`
                }
              </p>
              {validation && (
                <div className="p-3 bg-muted rounded-md">
                  <p className="text-sm font-medium mb-1">Uso atual:</p>
                  <p className="text-sm text-muted-foreground">
                    {validation.currentUsage} de {validation.limit} utilizados
                  </p>
                </div>
              )}
              {showUpgradeOption && (
                <p className="font-medium">
                  Faça upgrade para o plano Premium e tenha acesso ilimitado a todos os recursos!
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Entendi</AlertDialogCancel>
            {showUpgradeOption && (
              <AlertDialogAction onClick={() => navigate('/perfil')}>
                <Crown className="mr-2 h-4 w-4" />
                Fazer Upgrade
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function getResourceLabel(type: TrialResourceType): string {
  const labels = {
    [TrialResourceType.LISTS]: 'listas de compras',
    [TrialResourceType.ITEMS_PER_LIST]: 'itens por lista',
    [TrialResourceType.FAVORITES]: 'produtos favoritos',
    [TrialResourceType.PRICE_ALERTS]: 'alertas de preço',
    [TrialResourceType.EXPORTS]: 'exportações'
  };
  return labels[type] || type;
}
```

### 4. Dashboard de Trial para Perfil
```typescript
// src/components/trial/TrialDashboard.tsx
import { useTrialStatus } from '@/hooks/useTrialStatus';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ResourceUsageCard } from './ResourceUsageCard';
import { TrialResourceType } from '@/types/trial';
import { Button } from '@/components/ui/button';
import { Crown, TrendingUp, Calendar, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function TrialDashboard() {
  const { status, isTrialUser, daysRemaining } = useTrialStatus();
  const navigate = useNavigate();

  if (!isTrialUser || !status) return null;

  const benefitsList = [
    'Listas ilimitadas de compras',
    'Histórico completo de economia',
    'Exportação de dados',
    'Alertas de preço personalizados',
    'Suporte prioritário'
  ];

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Status do Período de Teste
          </CardTitle>
          <CardDescription>
            Aproveite todos os recursos durante seu período de teste
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Período de teste</p>
              <p className="text-2xl font-bold">
                {daysRemaining} dias restantes
              </p>
              <p className="text-xs text-muted-foreground">
                Expira em {status.endDate.toLocaleDateString('pt-BR')}
              </p>
            </div>
            
            <div className="flex items-center justify-end">
              <Button 
                size="lg" 
                onClick={() => navigate('/perfil')}
                className="w-full md:w-auto"
              >
                <Crown className="mr-2 h-4 w-4" />
                Fazer Upgrade Agora
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Usage Cards */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Uso de Recursos</h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <ResourceUsageCard resourceType={TrialResourceType.LISTS} />
          <ResourceUsageCard resourceType={TrialResourceType.FAVORITES} />
          <ResourceUsageCard resourceType={TrialResourceType.PRICE_ALERTS} />
        </div>
      </div>

      {/* Benefits Card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Benefícios do Plano Premium
          </CardTitle>
          <CardDescription>
            Continue economizando sem limites após o período de teste
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 mb-4">
            {benefitsList.map((benefit, index) => (
              <li key={index} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm">{benefit}</span>
              </li>
            ))}
          </ul>
          <Button 
            variant="default" 
            className="w-full"
            onClick={() => navigate('/perfil')}
          >
            Garantir Acesso Premium
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
```

## 🛠️ Componentes Administrativos

### 5. Página de Configurações de Trial (Admin)
```typescript
// src/pages/admin/TrialSettingsPage.tsx
import { useState } from 'react';
import { useTrialConfig } from '@/hooks/useTrialConfig';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Loader2, Save, RefreshCw } from 'lucide-react';
import { TrialAnalyticsSection } from '@/components/admin/TrialAnalyticsSection';

export default function TrialSettingsPage() {
  const { config, isLoading, updateConfig, isUpdating } = useTrialConfig();
  const [localConfig, setLocalConfig] = useState(config);

  // Sincronizar quando config carregar
  React.useEffect(() => {
    if (config) {
      setLocalConfig(config);
    }
  }, [config]);

  const handleSave = async (key: keyof typeof config) => {
    if (!localConfig) return;
    await updateConfig({ key, value: localConfig[key] });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!localConfig) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Configurações de Trial</h1>
        <p className="text-muted-foreground mt-2">
          Gerencie as configurações e limites para usuários em período trial
        </p>
      </div>

      <Tabs defaultValue="general">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="general">Geral</TabsTrigger>
          <TabsTrigger value="limits">Limites</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações Gerais</CardTitle>
              <CardDescription>
                Configurações básicas do período trial
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Trial Habilitado */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="trial-enabled">Trial Habilitado</Label>
                  <p className="text-sm text-muted-foreground">
                    Ativar ou desativar período trial para novos usuários
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="trial-enabled"
                    checked={localConfig.trial_enabled}
                    onCheckedChange={(checked) => 
                      setLocalConfig(prev => ({ ...prev!, trial_enabled: checked }))
                    }
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSave('trial_enabled')}
                    disabled={isUpdating || localConfig.trial_enabled === config?.trial_enabled}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Duração do Trial */}
              <div className="space-y-2">
                <Label htmlFor="trial-days">Duração do Trial (dias)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="trial-days"
                    type="number"
                    min="1"
                    max="90"
                    value={localConfig.trial_days}
                    onChange={(e) => 
                      setLocalConfig(prev => ({ ...prev!, trial_days: Number(e.target.value) }))
                    }
                    className="max-w-[200px]"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSave('trial_days')}
                    disabled={isUpdating || localConfig.trial_days === config?.trial_days}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Número de dias que o usuário terá acesso ao trial
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="limits" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Limites de Recursos</CardTitle>
              <CardDescription>
                Configure os limites de uso para cada recurso durante o trial
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Limite de Listas */}
              <div className="space-y-2">
                <Label htmlFor="max-lists">Máximo de Listas</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="max-lists"
                    type="number"
                    min="1"
                    max="100"
                    value={localConfig.trial_max_lists}
                    onChange={(e) => 
                      setLocalConfig(prev => ({ ...prev!, trial_max_lists: Number(e.target.value) }))
                    }
                    className="max-w-[200px]"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSave('trial_max_lists')}
                    disabled={isUpdating || localConfig.trial_max_lists === config?.trial_max_lists}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Limite de Itens por Lista */}
              <div className="space-y-2">
                <Label htmlFor="max-items">Máximo de Itens por Lista</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="max-items"
                    type="number"
                    min="10"
                    max="200"
                    value={localConfig.trial_max_items_per_list}
                    onChange={(e) => 
                      setLocalConfig(prev => ({ ...prev!, trial_max_items_per_list: Number(e.target.value) }))
                    }
                    className="max-w-[200px]"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSave('trial_max_items_per_list')}
                    disabled={isUpdating || localConfig.trial_max_items_per_list === config?.trial_max_items_per_list}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Limite de Favoritos */}
              <div className="space-y-2">
                <Label htmlFor="max-favorites">Máximo de Favoritos</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="max-favorites"
                    type="number"
                    min="5"
                    max="100"
                    value={localConfig.trial_max_favorites}
                    onChange={(e) => 
                      setLocalConfig(prev => ({ ...prev!, trial_max_favorites: Number(e.target.value) }))
                    }
                    className="max-w-[200px]"
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleSave('trial_max_favorites')}
                    disabled={isUpdating || localConfig.trial_max_favorites === config?.trial_max_favorites}
                  >
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Funcionalidades */}
              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-medium">Funcionalidades</h4>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="allow-sharing">Permitir Compartilhamento</Label>
                    <p className="text-sm text-muted-foreground">
                      Usuários trial podem compartilhar listas
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="allow-sharing"
                      checked={localConfig.trial_allow_sharing}
                      onCheckedChange={(checked) => 
                        setLocalConfig(prev => ({ ...prev!, trial_allow_sharing: checked }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleSave('trial_allow_sharing')}
                      disabled={isUpdating || localConfig.trial_allow_sharing === config?.trial_allow_sharing}
                    >
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="allow-export">Permitir Exportação</Label>
                    <p className="text-sm text-muted-foreground">
                      Usuários trial podem exportar dados
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="allow-export"
                      checked={localConfig.trial_allow_export}
                      onCheckedChange={(checked) => 
                        setLocalConfig(prev => ({ ...prev!, trial_allow_export: checked }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleSave('trial_allow_export')}
                      disabled={isUpdating || localConfig.trial_allow_export === config?.trial_allow_export}
                    >
                      <Save className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <TrialAnalyticsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

### 6. Analytics de Trial (Admin)
```typescript
// src/components/admin/TrialAnalyticsSection.tsx
import { useQuery } from '@tanstack/react-query';
import { trialService } from '@/services/trialService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Users, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export function TrialAnalyticsSection() {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['trial-analytics'],
    queryFn: async () => {
      const result = await trialService.getTrialAnalytics();
      if (result.error) throw new Error(result.error);
      return result.data;
    },
    refetchInterval: 30000 // Atualizar a cada 30 segundos
  });

  if (isLoading) {
    return <div>Carregando analytics...</div>;
  }

  if (!analytics) return null;

  const { users, metrics } = analytics;

  return (
    <div className="space-y-6">
      {/* Métricas Resumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Usuários em Trial
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalTrialUsers}</div>
            <p className="text-xs text-muted-foreground">
              Ativos no momento
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Uso Médio de Listas
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.avgListsUsage}%</div>
            <p className="text-xs text-muted-foreground">
              Do limite disponível
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Próximos do Limite
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.nearLimitUsers}</div>
            <p className="text-xs text-muted-foreground">
              Usuários com uso ≥ 80%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Usuários */}
      <Card>
        <CardHeader>
          <CardTitle>Usuários em Trial</CardTitle>
          <CardDescription>
            Acompanhe o uso de recursos e dias restantes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>Dias Restantes</TableHead>
                <TableHead>Listas</TableHead>
                <TableHead>Uso de Listas</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user: any) => (
                <TableRow key={user.user_id}>
                  <TableCell className="font-medium">
                    {user.display_name || 'Usuário sem nome'}
                  </TableCell>
                  <TableCell>
                    <Badge variant={
                      user.trial_days_remaining <= 3 ? 'destructive' : 
                      user.trial_days_remaining <= 7 ? 'secondary' : 
                      'default'
                    }>
                      {user.trial_days_remaining} dias
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {user.lists_used} / {user.lists_limit}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress 
                        value={user.lists_usage_percentage} 
                        className="h-2 w-20"
                        indicatorClassName={
                          user.lists_usage_percentage >= 100 ? 'bg-red-500' :
                          user.lists_usage_percentage >= 80 ? 'bg-orange-500' :
                          'bg-green-500'
                        }
                      />
                      <span className="text-sm text-muted-foreground">
                        {Math.round(user.lists_usage_percentage)}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.lists_usage_percentage >= 100 ? (
                      <Badge variant="destructive" className="gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Limite atingido
                      </Badge>
                    ) : user.lists_usage_percentage >= 80 ? (
                      <Badge variant="secondary" className="gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Próximo do limite
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="gap-1">
                        <CheckCircle2 className="h-3 w-3" />
                        Normal
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
```

## 🔄 Integração com Componentes Existentes

### 7. Modificar HomePage para incluir Trial Banner
```typescript
// Em src/pages/HomePage.tsx, adicionar no topo:
import { TrialBanner } from '@/components/trial/TrialBanner';

// No return, após o header e antes do conteúdo principal:
<TrialBanner />
```

### 8. Modificar botão de criar lista
```typescript
// Em src/components/lista/NovaListaButton.tsx:
import { TrialGate } from '@/components/trial/TrialGate';
import { TrialResourceType } from '@/types/trial';

export function NovaListaButton() {
  return (
    <TrialGate 
      resourceType={TrialResourceType.LISTS}
      showUpgradeOption={true}
    >
      <Button onClick={handleCreateList} className="w-full">
        <Plus className="mr-2 h-4 w-4" />
        Nova Lista
      </Button>
    </TrialGate>
  );
}
```

### 9. Adicionar rota admin
```typescript
// Em src/App.tsx, adicionar na seção de rotas admin:
import TrialSettingsPage from '@/pages/admin/TrialSettingsPage';

// Dentro das rotas admin:
<Route path="trial" element={<TrialSettingsPage />} />
```

### 10. Adicionar item no menu admin
```typescript
// Em src/components/admin/AdminSidebar.tsx, adicionar:
import { TestTube } from 'lucide-react';

// No array de navigation items:
{
  name: 'Trial',
  href: '/admin/trial',
  icon: TestTube,
}
```

## ✅ Benefícios dos componentes:

1. **UX Intuitiva**: Feedback visual claro sobre limites
2. **Admin Completo**: Controle total sobre configurações
3. **Analytics**: Métricas para tomada de decisão
4. **Responsivo**: Funciona em todos os dispositivos
5. **Acessível**: Segue padrões de acessibilidade
6. **Performático**: Otimizado com React Query
7. **Customizável**: Fácil adaptar para novos recursos







