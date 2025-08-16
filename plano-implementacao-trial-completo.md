# Plano Completo de Implementação do Sistema de Trial

## 📊 Análise do Estado Atual

### Sistema Existente
- **Banco de Dados**: Já possui campos `trial_used`, `trial_end_date` e função `check_subscription_status`
- **Frontend**: Hook `useSubscription` com lógica básica de trial (30 dias padrão)
- **Migrações**: Várias migrações já criaram estrutura inicial de trial
- **Status**: Sistema funcional mas limitado - sem controle de recursos ou configuração dinâmica

### Gaps Identificados
1. Falta controle de recursos por usuário trial (ex: limite de listas)
2. Configuração de trial é hardcoded (7 ou 30 dias)
3. Não há interface administrativa para gerenciar trials
4. Falta tracking de uso de recursos
5. Sistema não é extensível para novos tipos de limites

## 🎯 Objetivos da Implementação

1. **Manter Compatibilidade**: Preservar toda lógica existente
2. **Adicionar Flexibilidade**: Sistema configurável via admin
3. **Controle de Recursos**: Limitar uso baseado em plano trial
4. **Extensibilidade**: Fácil adição de novos tipos de limites
5. **Observabilidade**: Métricas e analytics de trial

## 📋 Plano de Implementação Detalhado

### Fase 1: Preparação e Infraestrutura Base
**Duração**: 2-3 dias | **Risco**: Baixo | **Impacto**: Fundacional

#### 1.1 Análise e Documentação
```markdown
- [ ] Documentar fluxo atual de trial completo
- [ ] Mapear todas as referências a trial no código
- [ ] Criar diagrama de estado de transições de trial
- [ ] Identificar pontos de integração necessários
```

#### 1.2 Estrutura de Banco de Dados
```sql
-- Migration: 001_trial_settings_table.sql
CREATE TABLE IF NOT EXISTS public.trial_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value JSONB NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'general',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_trial_settings_key ON trial_settings(setting_key);
CREATE INDEX idx_trial_settings_active ON trial_settings(is_active);

-- Migration: 002_user_trial_usage_table.sql
CREATE TABLE IF NOT EXISTS public.user_trial_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_type TEXT NOT NULL,
  current_usage INTEGER DEFAULT 0,
  max_allowed INTEGER NOT NULL,
  reset_period TEXT DEFAULT 'never', -- daily, weekly, monthly, never
  last_reset_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, resource_type)
);

-- Índices otimizados
CREATE INDEX idx_user_trial_usage_user ON user_trial_usage(user_id);
CREATE INDEX idx_user_trial_usage_type ON user_trial_usage(resource_type);

-- Migration: 003_extend_profiles_table.sql
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS trial_start_date TIMESTAMPTZ DEFAULT now(),
ADD COLUMN IF NOT EXISTS trial_extended_days INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS trial_conversion_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS trial_metadata JSONB DEFAULT '{}';

-- Migration: 004_trial_audit_log.sql
CREATE TABLE IF NOT EXISTS public.trial_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  action TEXT NOT NULL,
  resource_type TEXT,
  old_value JSONB,
  new_value JSONB,
  performed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

#### 1.3 Seed de Configurações Iniciais
```sql
-- Migration: 005_seed_trial_settings.sql
INSERT INTO public.trial_settings (setting_key, setting_value, description, category) VALUES
  ('trial_duration_days', '{"value": 30, "min": 1, "max": 90}', 'Duração padrão do período trial em dias', 'general'),
  ('max_shopping_lists', '{"value": 5, "min": 1, "max": 20}', 'Número máximo de listas para usuários trial', 'limits'),
  ('max_items_per_list', '{"value": 50, "min": 10, "max": 100}', 'Número máximo de itens por lista', 'limits'),
  ('max_favorite_products', '{"value": 20, "min": 5, "max": 50}', 'Número máximo de produtos favoritos', 'limits'),
  ('max_price_alerts', '{"value": 10, "min": 1, "max": 30}', 'Número máximo de alertas de preço', 'limits'),
  ('allow_export', '{"value": false}', 'Permitir exportação de dados para trial', 'features'),
  ('allow_sharing', '{"value": true}', 'Permitir compartilhamento de listas', 'features'),
  ('trial_extension_allowed', '{"value": true, "max_extensions": 1, "days_per_extension": 7}', 'Configuração de extensão de trial', 'general')
ON CONFLICT (setting_key) DO NOTHING;
```

### Fase 2: Serviços e Lógica de Negócio
**Duração**: 3-4 dias | **Risco**: Médio | **Impacto**: Core

#### 2.1 Trial Configuration Service
```typescript
// src/services/trialConfigService.ts
import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { logger } from '@/utils/logger';

interface TrialSettingValue {
  value: number | boolean | string;
  min?: number;
  max?: number;
  [key: string]: any;
}

interface TrialSetting {
  id: string;
  setting_key: string;
  setting_value: TrialSettingValue;
  description: string;
  category: string;
  is_active: boolean;
}

export class TrialConfigService extends ServiceBase {
  private cache: Map<string, TrialSetting> = new Map();
  private cacheExpiry: Date | null = null;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

  async getTrialSettings(forceRefresh = false): Promise<ServiceResult<Record<string, TrialSetting>>> {
    return this.executeQuery(async () => {
      // Verificar cache
      if (!forceRefresh && this.isCacheValid()) {
        return Object.fromEntries(this.cache);
      }

      const { data, error } = await supabase
        .from('trial_settings')
        .select('*')
        .eq('is_active', true);

      if (error) throw error;

      // Atualizar cache
      this.cache.clear();
      data.forEach(setting => {
        this.cache.set(setting.setting_key, setting);
      });
      this.cacheExpiry = new Date(Date.now() + this.CACHE_DURATION);

      logger.info('Trial settings loaded', { count: data.length });
      return Object.fromEntries(this.cache);
    });
  }

  async getSetting(key: string): Promise<ServiceResult<TrialSettingValue | null>> {
    return this.executeQuery(async () => {
      const settings = await this.getTrialSettings();
      if (settings.data && settings.data[key]) {
        return settings.data[key].setting_value;
      }
      return null;
    });
  }

  async updateSetting(key: string, value: Partial<TrialSettingValue>): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      const { data: current } = await supabase
        .from('trial_settings')
        .select('setting_value')
        .eq('setting_key', key)
        .single();

      if (!current) throw new Error('Configuração não encontrada');

      const newValue = { ...current.setting_value, ...value };

      // Validar limites se existirem
      if ('min' in newValue && 'max' in newValue && 'value' in newValue) {
        if (newValue.value < newValue.min || newValue.value > newValue.max) {
          throw new Error(`Valor deve estar entre ${newValue.min} e ${newValue.max}`);
        }
      }

      const { error } = await supabase
        .from('trial_settings')
        .update({ 
          setting_value: newValue,
          updated_at: new Date().toISOString()
        })
        .eq('setting_key', key);

      if (error) throw error;

      // Invalidar cache
      this.cacheExpiry = null;

      // Audit log
      await this.logAudit('update_setting', key, current.setting_value, newValue);
    });
  }

  private isCacheValid(): boolean {
    return this.cacheExpiry !== null && new Date() < this.cacheExpiry;
  }

  private async logAudit(action: string, resourceType: string, oldValue: any, newValue: any) {
    const { user } = await supabase.auth.getUser();
    if (user) {
      await supabase.from('trial_audit_log').insert({
        user_id: user.id,
        action,
        resource_type: resourceType,
        old_value: oldValue,
        new_value: newValue,
        performed_by: user.id
      });
    }
  }
}

export const trialConfigService = new TrialConfigService();
```

#### 2.2 Trial Validation Service
```typescript
// src/services/trialValidationService.ts
import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { trialConfigService } from './trialConfigService';

export interface TrialValidationResult {
  isAllowed: boolean;
  reason?: string;
  currentUsage: number;
  limit: number;
  remainingUsage: number;
  percentage: number;
}

export interface ResourceUsage {
  user_id: string;
  resource_type: string;
  current_usage: number;
  max_allowed: number;
  last_reset_at: string;
}

export class TrialValidationService extends ServiceBase {
  
  async validateResourceAccess(
    userId: string, 
    resourceType: string,
    incrementBy: number = 0
  ): Promise<ServiceResult<TrialValidationResult>> {
    return this.executeQuery(async () => {
      // Verificar se usuário é trial
      const { data: profile } = await supabase
        .from('profiles')
        .select('subscription_status, trial_used')
        .eq('user_id', userId)
        .single();

      // Se não é trial, permitir tudo
      if (!profile || profile.subscription_status !== 'trial') {
        return {
          isAllowed: true,
          currentUsage: 0,
          limit: Infinity,
          remainingUsage: Infinity,
          percentage: 0
        };
      }

      // Buscar ou criar registro de uso
      const usage = await this.getOrCreateUsage(userId, resourceType);
      
      // Verificar limite
      const newUsage = usage.current_usage + incrementBy;
      const isAllowed = newUsage <= usage.max_allowed;
      
      return {
        isAllowed,
        reason: isAllowed ? undefined : `Limite de ${usage.max_allowed} ${this.getResourceLabel(resourceType)} atingido`,
        currentUsage: usage.current_usage,
        limit: usage.max_allowed,
        remainingUsage: Math.max(0, usage.max_allowed - usage.current_usage),
        percentage: (usage.current_usage / usage.max_allowed) * 100
      };
    });
  }

  async incrementResourceUsage(
    userId: string,
    resourceType: string,
    amount: number = 1
  ): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      // Validar primeiro
      const validation = await this.validateResourceAccess(userId, resourceType, amount);
      if (!validation.data?.isAllowed) {
        throw new Error(validation.data?.reason || 'Recurso não permitido');
      }

      // Incrementar uso
      const { error } = await supabase.rpc('increment_trial_usage', {
        p_user_id: userId,
        p_resource_type: resourceType,
        p_amount: amount
      });

      if (error) throw error;

      // Log
      await this.logAudit('increment_usage', resourceType, 
        { user_id: userId, amount });
    });
  }

  async decrementResourceUsage(
    userId: string,
    resourceType: string,
    amount: number = 1
  ): Promise<ServiceResult<void>> {
    return this.executeQuery(async () => {
      const { error } = await supabase.rpc('decrement_trial_usage', {
        p_user_id: userId,
        p_resource_type: resourceType,
        p_amount: amount
      });

      if (error) throw error;
    });
  }

  private async getOrCreateUsage(userId: string, resourceType: string): Promise<ResourceUsage> {
    // Buscar configuração do limite
    const settingKey = this.getSettingKeyForResource(resourceType);
    const setting = await trialConfigService.getSetting(settingKey);
    
    const maxAllowed = setting.data?.value as number || 10;

    // Buscar ou criar registro
    const { data, error } = await supabase
      .from('user_trial_usage')
      .select('*')
      .eq('user_id', userId)
      .eq('resource_type', resourceType)
      .single();

    if (data) return data;

    // Criar novo registro
    const { data: newUsage, error: createError } = await supabase
      .from('user_trial_usage')
      .insert({
        user_id: userId,
        resource_type: resourceType,
        current_usage: 0,
        max_allowed: maxAllowed
      })
      .select()
      .single();

    if (createError) throw createError;
    return newUsage;
  }

  private getSettingKeyForResource(resourceType: string): string {
    const mapping: Record<string, string> = {
      'shopping_lists': 'max_shopping_lists',
      'items_per_list': 'max_items_per_list',
      'favorite_products': 'max_favorite_products',
      'price_alerts': 'max_price_alerts'
    };
    return mapping[resourceType] || resourceType;
  }

  private getResourceLabel(resourceType: string): string {
    const labels: Record<string, string> = {
      'shopping_lists': 'listas de compras',
      'items_per_list': 'itens por lista',
      'favorite_products': 'produtos favoritos',
      'price_alerts': 'alertas de preço'
    };
    return labels[resourceType] || resourceType;
  }

  private async logAudit(action: string, resourceType: string, details: any) {
    await supabase.from('trial_audit_log').insert({
      action,
      resource_type: resourceType,
      new_value: details
    });
  }
}

export const trialValidationService = new TrialValidationService();
```

#### 2.3 Funções SQL Auxiliares
```sql
-- Migration: 006_trial_helper_functions.sql

-- Função para incrementar uso de recurso
CREATE OR REPLACE FUNCTION increment_trial_usage(
  p_user_id UUID,
  p_resource_type TEXT,
  p_amount INTEGER DEFAULT 1
) RETURNS VOID AS $$
BEGIN
  UPDATE user_trial_usage
  SET 
    current_usage = current_usage + p_amount,
    updated_at = now()
  WHERE user_id = p_user_id AND resource_type = p_resource_type;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para decrementar uso de recurso
CREATE OR REPLACE FUNCTION decrement_trial_usage(
  p_user_id UUID,
  p_resource_type TEXT,
  p_amount INTEGER DEFAULT 1
) RETURNS VOID AS $$
BEGIN
  UPDATE user_trial_usage
  SET 
    current_usage = GREATEST(0, current_usage - p_amount),
    updated_at = now()
  WHERE user_id = p_user_id AND resource_type = p_resource_type;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Função para resetar uso periódico
CREATE OR REPLACE FUNCTION reset_periodic_trial_usage() RETURNS VOID AS $$
BEGIN
  -- Reset diário
  UPDATE user_trial_usage
  SET 
    current_usage = 0,
    last_reset_at = now(),
    updated_at = now()
  WHERE reset_period = 'daily' 
    AND last_reset_at < CURRENT_DATE;

  -- Reset semanal
  UPDATE user_trial_usage
  SET 
    current_usage = 0,
    last_reset_at = now(),
    updated_at = now()
  WHERE reset_period = 'weekly' 
    AND last_reset_at < CURRENT_DATE - INTERVAL '7 days';

  -- Reset mensal
  UPDATE user_trial_usage
  SET 
    current_usage = 0,
    last_reset_at = now(),
    updated_at = now()
  WHERE reset_period = 'monthly' 
    AND last_reset_at < CURRENT_DATE - INTERVAL '1 month';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criar job para executar reset periódico (usar pg_cron se disponível)
```

### Fase 3: Hooks e Componentes Frontend
**Duração**: 3-4 dias | **Risco**: Médio | **Impacto**: UX

#### 3.1 Hook useTrialSettings
```typescript
// src/hooks/useTrialSettings.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { trialConfigService } from '@/services/trialConfigService';
import { toast } from 'sonner';

export function useTrialSettings() {
  const queryClient = useQueryClient();

  const { data: settings, isLoading, error } = useQuery({
    queryKey: ['trial-settings'],
    queryFn: async () => {
      const result = await trialConfigService.getTrialSettings();
      if (result.error) throw new Error(result.error);
      return result.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    gcTime: 10 * 60 * 1000
  });

  const updateSetting = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: any }) => {
      const result = await trialConfigService.updateSetting(key, value);
      if (result.error) throw new Error(result.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trial-settings'] });
      toast.success('Configuração atualizada com sucesso');
    },
    onError: (error) => {
      toast.error(`Erro ao atualizar: ${error.message}`);
    }
  });

  const getSetting = (key: string) => {
    return settings?.[key]?.setting_value || null;
  };

  const getSettingValue = (key: string): any => {
    const setting = getSetting(key);
    return setting?.value;
  };

  return {
    settings,
    isLoading,
    error,
    updateSetting: updateSetting.mutate,
    isUpdating: updateSetting.isPending,
    getSetting,
    getSettingValue
  };
}
```

#### 3.2 Hook useTrialValidation
```typescript
// src/hooks/useTrialValidation.ts
import { useQuery, useMutation } from '@tanstack/react-query';
import { trialValidationService } from '@/services/trialValidationService';
import { useAuth } from '@/providers/AuthProvider';
import { toast } from 'sonner';

export function useTrialValidation(resourceType: string) {
  const { user } = useAuth();

  const { data: validation, refetch } = useQuery({
    queryKey: ['trial-validation', user?.id, resourceType],
    queryFn: async () => {
      if (!user) return null;
      const result = await trialValidationService.validateResourceAccess(
        user.id,
        resourceType
      );
      return result.data;
    },
    enabled: !!user,
    staleTime: 30 * 1000 // 30 segundos
  });

  const incrementUsage = useMutation({
    mutationFn: async (amount: number = 1) => {
      if (!user) throw new Error('Usuário não autenticado');
      const result = await trialValidationService.incrementResourceUsage(
        user.id,
        resourceType,
        amount
      );
      if (result.error) throw new Error(result.error);
    },
    onSuccess: () => {
      refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const decrementUsage = useMutation({
    mutationFn: async (amount: number = 1) => {
      if (!user) throw new Error('Usuário não autenticado');
      const result = await trialValidationService.decrementResourceUsage(
        user.id,
        resourceType,
        amount
      );
      if (result.error) throw new Error(result.error);
    },
    onSuccess: () => {
      refetch();
    }
  });

  const checkCanPerformAction = (incrementBy: number = 1): boolean => {
    if (!validation) return true;
    return validation.currentUsage + incrementBy <= validation.limit;
  };

  return {
    validation,
    canPerformAction: validation?.isAllowed ?? true,
    checkCanPerformAction,
    incrementUsage: incrementUsage.mutate,
    decrementUsage: decrementUsage.mutate,
    isValidating: incrementUsage.isPending || decrementUsage.isPending
  };
}
```

#### 3.3 Componente TrialGate
```typescript
// src/components/trial/TrialGate.tsx
import { ReactNode } from 'react';
import { useTrialValidation } from '@/hooks/useTrialValidation';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface TrialGateProps {
  resourceType: string;
  children: ReactNode;
  fallback?: ReactNode;
  incrementBy?: number;
  onBlock?: () => void;
}

export function TrialGate({ 
  resourceType, 
  children, 
  fallback,
  incrementBy = 1,
  onBlock 
}: TrialGateProps) {
  const navigate = useNavigate();
  const { validation, checkCanPerformAction } = useTrialValidation(resourceType);

  if (!validation) return <>{children}</>;

  const canProceed = checkCanPerformAction(incrementBy);

  if (!canProceed) {
    if (onBlock) onBlock();

    return fallback || (
      <div className="p-6 text-center space-y-4 bg-muted/50 rounded-lg">
        <AlertCircle className="h-12 w-12 text-orange-500 mx-auto" />
        <h3 className="text-lg font-semibold">Limite do Plano Trial Atingido</h3>
        <p className="text-muted-foreground">
          Você atingiu o limite de {validation.limit} {getResourceLabel(resourceType)}.
        </p>
        <div className="text-sm text-muted-foreground">
          Uso atual: {validation.currentUsage} de {validation.limit}
        </div>
        <Button onClick={() => navigate('/perfil')} className="mt-4">
          Fazer Upgrade
        </Button>
      </div>
    );
  }

  return <>{children}</>;
}

function getResourceLabel(type: string): string {
  const labels: Record<string, string> = {
    'shopping_lists': 'listas de compras',
    'items_per_list': 'itens por lista',
    'favorite_products': 'produtos favoritos',
    'price_alerts': 'alertas de preço'
  };
  return labels[type] || type;
}
```

#### 3.4 Componente de Indicador de Uso
```typescript
// src/components/trial/TrialUsageIndicator.tsx
import { Progress } from '@/components/ui/progress';
import { useTrialValidation } from '@/hooks/useTrialValidation';
import { cn } from '@/lib/utils';

interface TrialUsageIndicatorProps {
  resourceType: string;
  className?: string;
  showLabel?: boolean;
  compact?: boolean;
}

export function TrialUsageIndicator({ 
  resourceType, 
  className,
  showLabel = true,
  compact = false
}: TrialUsageIndicatorProps) {
  const { validation } = useTrialValidation(resourceType);

  if (!validation || validation.limit === Infinity) return null;

  const percentage = validation.percentage;
  const isNearLimit = percentage >= 80;
  const isAtLimit = percentage >= 100;

  const progressColor = isAtLimit ? 'bg-red-500' : isNearLimit ? 'bg-orange-500' : 'bg-green-500';

  if (compact) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <Progress 
          value={percentage} 
          className="h-2 w-20"
          indicatorClassName={progressColor}
        />
        <span className="text-xs text-muted-foreground">
          {validation.currentUsage}/{validation.limit}
        </span>
      </div>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      {showLabel && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">
            {getResourceLabel(resourceType)}
          </span>
          <span className={cn(
            "font-medium",
            isAtLimit && "text-red-500",
            isNearLimit && !isAtLimit && "text-orange-500"
          )}>
            {validation.currentUsage} de {validation.limit}
          </span>
        </div>
      )}
      <Progress 
        value={percentage} 
        className="h-2"
        indicatorClassName={progressColor}
      />
      {validation.remainingUsage > 0 && validation.remainingUsage <= 3 && (
        <p className="text-xs text-orange-500">
          Restam apenas {validation.remainingUsage} {validation.remainingUsage === 1 ? 'uso' : 'usos'}
        </p>
      )}
    </div>
  );
}

function getResourceLabel(type: string): string {
  const labels: Record<string, string> = {
    'shopping_lists': 'Listas de Compras',
    'items_per_list': 'Itens por Lista',
    'favorite_products': 'Produtos Favoritos',
    'price_alerts': 'Alertas de Preço'
  };
  return labels[type] || type;
}
```

### Fase 4: Interface Administrativa
**Duração**: 2-3 dias | **Risco**: Baixo | **Impacto**: Admin UX

#### 4.1 Página de Configurações Trial
```typescript
// src/pages/admin/TrialSettingsPage.tsx
import { useState } from 'react';
import { useTrialSettings } from '@/hooks/useTrialSettings';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TrialSettingCard } from '@/components/admin/TrialSettingCard';
import { TrialAnalytics } from '@/components/admin/TrialAnalytics';
import { Loader2 } from 'lucide-react';

export default function TrialSettingsPage() {
  const { settings, isLoading, updateSetting } = useTrialSettings();
  const [activeTab, setActiveTab] = useState('general');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Agrupar configurações por categoria
  const groupedSettings = Object.entries(settings || {}).reduce((acc, [key, setting]) => {
    const category = setting.category || 'general';
    if (!acc[category]) acc[category] = [];
    acc[category].push({ key, ...setting });
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Configurações de Trial</h1>
        <p className="text-muted-foreground mt-2">
          Gerencie as configurações e limites para usuários em período trial
        </p>
      </div>

      <TrialAnalytics />

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="general">Geral</TabsTrigger>
          <TabsTrigger value="limits">Limites</TabsTrigger>
          <TabsTrigger value="features">Funcionalidades</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configurações Gerais</CardTitle>
              <CardDescription>
                Configurações básicas do período trial
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {groupedSettings.general?.map((setting) => (
                <TrialSettingCard
                  key={setting.key}
                  setting={setting}
                  onUpdate={(value) => updateSetting({ key: setting.key, value })}
                />
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="limits" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Limites de Recursos</CardTitle>
              <CardDescription>
                Configure os limites de uso para cada recurso
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {groupedSettings.limits?.map((setting) => (
                <TrialSettingCard
                  key={setting.key}
                  setting={setting}
                  onUpdate={(value) => updateSetting({ key: setting.key, value })}
                />
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Funcionalidades</CardTitle>
              <CardDescription>
                Habilite ou desabilite funcionalidades para usuários trial
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {groupedSettings.features?.map((setting) => (
                <TrialSettingCard
                  key={setting.key}
                  setting={setting}
                  onUpdate={(value) => updateSetting({ key: setting.key, value })}
                />
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

### Fase 5: Integração com Features Existentes
**Duração**: 2-3 dias | **Risco**: Alto | **Impacto**: Crítico

#### 5.1 Integração com Lista de Compras
```typescript
// Modificar src/services/listaService.ts
// Adicionar no método criarLista:

async criarLista(dados: Partial<ListaCompras>): Promise<ServiceResult<ListaCompras>> {
  return this.executeQuery(async () => {
    // Verificar limite de trial
    const validation = await trialValidationService.validateResourceAccess(
      this.userId,
      'shopping_lists',
      1
    );

    if (!validation.data?.isAllowed) {
      throw new Error(validation.data?.reason || 'Limite de listas atingido');
    }

    // Código existente de criação...
    const { data, error } = await supabase
      .from('listas_compras')
      .insert(dados)
      .select()
      .single();

    if (error) throw error;

    // Incrementar uso se for trial
    if (validation.data) {
      await trialValidationService.incrementResourceUsage(
        this.userId,
        'shopping_lists'
      );
    }

    return data;
  });
}

// Adicionar no método deletarLista:
async deletarLista(listaId: string): Promise<ServiceResult<void>> {
  return this.executeQuery(async () => {
    // Verificar se é trial antes de deletar
    const { data: profile } = await supabase
      .from('profiles')
      .select('subscription_status')
      .eq('user_id', this.userId)
      .single();

    // Código existente de deleção...
    const { error } = await supabase
      .from('listas_compras')
      .delete()
      .eq('id', listaId);

    if (error) throw error;

    // Decrementar uso se for trial
    if (profile?.subscription_status === 'trial') {
      await trialValidationService.decrementResourceUsage(
        this.userId,
        'shopping_lists'
      );
    }
  });
}
```

#### 5.2 Modificar Componente de Criação de Lista
```typescript
// Modificar src/components/lista/NovaListaButton.tsx
import { TrialGate } from '@/components/trial/TrialGate';
import { TrialUsageIndicator } from '@/components/trial/TrialUsageIndicator';
import { useSubscription } from '@/hooks/useSubscription';

export function NovaListaButton() {
  const { status } = useSubscription();
  const isTrialUser = status === 'trial';

  return (
    <div className="space-y-2">
      {isTrialUser && (
        <TrialUsageIndicator 
          resourceType="shopping_lists" 
          className="mb-4"
        />
      )}
      
      <TrialGate 
        resourceType="shopping_lists"
        incrementBy={1}
      >
        <Button onClick={handleCreateList} className="w-full">
          <Plus className="mr-2 h-4 w-4" />
          Nova Lista
        </Button>
      </TrialGate>
    </div>
  );
}
```

### Fase 6: Testes e Validação
**Duração**: 2-3 dias | **Risco**: Médio | **Impacto**: Qualidade

#### 6.1 Testes Unitários
```typescript
// src/__tests__/services/trialValidation.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { trialValidationService } from '@/services/trialValidationService';

describe('TrialValidationService', () => {
  const mockUserId = 'test-user-123';

  beforeEach(() => {
    // Setup mocks
  });

  describe('validateResourceAccess', () => {
    it('deve permitir acesso quando abaixo do limite', async () => {
      const result = await trialValidationService.validateResourceAccess(
        mockUserId,
        'shopping_lists'
      );

      expect(result.data?.isAllowed).toBe(true);
      expect(result.data?.remainingUsage).toBeGreaterThan(0);
    });

    it('deve bloquear acesso quando no limite', async () => {
      // Simular usuário no limite
      const result = await trialValidationService.validateResourceAccess(
        mockUserId,
        'shopping_lists',
        1
      );

      expect(result.data?.isAllowed).toBe(false);
      expect(result.data?.reason).toContain('limite');
    });
  });

  describe('incrementResourceUsage', () => {
    it('deve incrementar uso corretamente', async () => {
      const before = await trialValidationService.validateResourceAccess(
        mockUserId,
        'shopping_lists'
      );

      await trialValidationService.incrementResourceUsage(
        mockUserId,
        'shopping_lists'
      );

      const after = await trialValidationService.validateResourceAccess(
        mockUserId,
        'shopping_lists'
      );

      expect(after.data?.currentUsage).toBe(
        (before.data?.currentUsage || 0) + 1
      );
    });
  });
});
```

#### 6.2 Testes de Integração
```typescript
// src/__tests__/integration/trialFlow.test.ts
import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

describe('Trial Flow Integration', () => {
  it('deve mostrar indicador de uso para usuários trial', async () => {
    // Setup usuário trial
    render(<HomePage />);

    await waitFor(() => {
      expect(screen.getByText(/Listas de Compras/)).toBeInTheDocument();
      expect(screen.getByText(/3 de 5/)).toBeInTheDocument();
    });
  });

  it('deve bloquear criação quando limite atingido', async () => {
    // Setup usuário no limite
    render(<NovaListaButton />);

    const button = screen.getByText('Nova Lista');
    await userEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText(/Limite do Plano Trial Atingido/)).toBeInTheDocument();
      expect(screen.getByText(/Fazer Upgrade/)).toBeInTheDocument();
    });
  });
});
```

### Fase 7: Deploy e Monitoramento
**Duração**: 1-2 dias | **Risco**: Médio | **Impacto**: Operacional

#### 7.1 Estratégia de Deploy
```yaml
# deploy-strategy.yaml
phases:
  - name: "Database Migrations"
    steps:
      - Run migrations 001-005 (estrutura base)
      - Validate schema changes
      - Create database backups
    rollback: Restore from backup

  - name: "Backend Services"
    steps:
      - Deploy trial services
      - Enable feature flag: trial_management_enabled
      - Monitor error rates
    rollback: Disable feature flag

  - name: "Frontend Components"
    steps:
      - Deploy with feature flag check
      - A/B test with 10% of users
      - Monitor performance metrics
    rollback: Revert deployment

  - name: "Full Activation"
    steps:
      - Enable for all users
      - Monitor usage patterns
      - Collect feedback
    rollback: Disable for investigation
```

#### 7.2 Monitoramento e Alertas
```typescript
// src/utils/trialMonitoring.ts
import { logger } from '@/utils/logger';

export const trialMetrics = {
  trackLimitReached: (userId: string, resourceType: string) => {
    logger.warn('Trial limit reached', {
      userId,
      resourceType,
      timestamp: new Date().toISOString()
    });
    
    // Enviar para analytics
    if (window.gtag) {
      window.gtag('event', 'trial_limit_reached', {
        resource_type: resourceType
      });
    }
  },

  trackConversion: (userId: string, fromStatus: string, toStatus: string) => {
    logger.info('Trial conversion', {
      userId,
      fromStatus,
      toStatus,
      timestamp: new Date().toISOString()
    });
  },

  trackUsagePattern: (userId: string, usage: Record<string, number>) => {
    logger.info('Trial usage pattern', {
      userId,
      usage,
      timestamp: new Date().toISOString()
    });
  }
};
```

## 🔧 Configuração de Feature Flags

```typescript
// src/config/features.ts
export const features = {
  trialManagement: {
    enabled: process.env.VITE_TRIAL_MANAGEMENT_ENABLED === 'true',
    rolloutPercentage: parseInt(process.env.VITE_TRIAL_ROLLOUT_PERCENTAGE || '0'),
    adminOnly: process.env.VITE_TRIAL_ADMIN_ONLY === 'true'
  }
};

// Hook para verificar feature
export function useFeature(featureName: keyof typeof features) {
  const { user } = useAuth();
  const feature = features[featureName];
  
  if (!feature.enabled) return false;
  
  if (feature.adminOnly && user?.role !== 'admin') return false;
  
  if (feature.rolloutPercentage < 100) {
    // Simple hash para determinar se usuário está no rollout
    const hash = user?.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) || 0;
    return (hash % 100) < feature.rolloutPercentage;
  }
  
  return true;
}
```

## 📊 Métricas de Sucesso

### KPIs Principais
1. **Taxa de Conversão Trial → Premium**: Meta > 15%
2. **Engajamento durante Trial**: > 70% dos usuários ativos
3. **Tempo até Conversão**: < 15 dias em média
4. **Satisfação do Usuário**: NPS > 40

### Métricas Técnicas
1. **Performance**: Verificações de limite < 50ms
2. **Disponibilidade**: 99.9% uptime
3. **Taxa de Erro**: < 0.1%
4. **Adoção de Features**: > 80% em 30 dias

## 🚨 Plano de Contingência

### Cenários de Falha e Mitigação

1. **Falha no Banco de Dados**
   - Cache local de configurações
   - Modo degradado permitindo acesso básico
   - Alertas automáticos para equipe

2. **Bug em Validação de Limites**
   - Feature flag para desabilitar rapidamente
   - Logs detalhados para debug
   - Rollback automático se taxa de erro > 5%

3. **Performance Degradada**
   - Cache agressivo de validações
   - Rate limiting em endpoints
   - Escalonamento horizontal automático

4. **Usuários Insatisfeitos**
   - Canal direto de feedback
   - Ajustes rápidos de limites
   - Comunicação proativa sobre mudanças

## ✅ Checklist de Implementação

### Pré-Deploy
- [ ] Todas as migrações testadas em staging
- [ ] Testes automatizados com > 80% cobertura
- [ ] Documentação atualizada
- [ ] Plano de rollback aprovado
- [ ] Monitoramento configurado

### Deploy
- [ ] Feature flags configuradas
- [ ] Migrações executadas com sucesso
- [ ] Serviços deployados e saudáveis
- [ ] Métricas básicas funcionando
- [ ] Teste smoke em produção

### Pós-Deploy
- [ ] Monitorar métricas por 24h
- [ ] Coletar feedback inicial
- [ ] Ajustar configurações se necessário
- [ ] Documentar aprendizados
- [ ] Planejar próximas iterações

## 📝 Notas Finais

Este plano garante:
1. **Compatibilidade Total**: Preserva sistema existente
2. **Implementação Incremental**: Pode ser feita em fases
3. **Baixo Risco**: Feature flags e rollback fácil
4. **Escalabilidade**: Preparado para novos tipos de recursos
5. **Observabilidade**: Métricas e logs completos

O sistema resultante será robusto, flexível e preparado para crescimento futuro, mantendo a experiência do usuário e permitindo controle fino sobre o período trial.




