import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { 
  Settings, 
  Save, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle,
  Clock,
  Shield
} from 'lucide-react';
import { trialService } from '@/services/trialService';
import type { TrialConfig } from '@/types/trial';

interface TrialSetting {
  key: keyof TrialConfig;
  label: string;
  value: number | boolean;
  type: 'number' | 'boolean';
  description: string;
}

const TrialSettings: React.FC = () => {
  // Estado inicial vazio - será preenchido com dados do banco
  const [settings, setSettings] = useState<TrialSetting[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Função para inicializar configurações padrão
  const initializeDefaultSettings = () => {
    const defaultSettings: TrialSetting[] = [
      {
        key: 'trial_days',
        label: 'Duração do Trial (dias)',
        value: 20,
        type: 'number',
        description: 'Número de dias que o trial permanece ativo'
      },
      {
        key: 'trial_max_lists',
        label: 'Máximo de Listas',
        value: 10,
        type: 'number',
        description: 'Número máximo de listas que um usuário trial pode criar'
      },
      {
        key: 'trial_max_favorites',
        label: 'Máximo de Favoritos',
        value: 20,
        type: 'number',
        description: 'Número máximo de produtos favoritos'
      },
      {
        key: 'trial_max_items_per_list',
        label: 'Máximo de Itens por Lista',
        value: 50,
        type: 'number',
        description: 'Número máximo de itens por lista'
      },
      {
        key: 'trial_allow_sharing',
        label: 'Permitir Compartilhamento',
        value: true,
        type: 'boolean',
        description: 'Permitir que usuários trial compartilhem listas'
      },
      {
        key: 'trial_allow_export',
        label: 'Permitir Exportação',
        value: false,
        type: 'boolean',
        description: 'Permitir que usuários trial exportem dados'
      },
      {
        key: 'trial_enabled',
        label: 'Trial Habilitado',
        value: true,
        type: 'boolean',
        description: 'Se o trial está habilitado para novos usuários'
      },
      {
        key: 'trial_max_price_alerts',
        label: 'Máximo de Alertas de Preço',
        value: 10,
        type: 'number',
        description: 'Número máximo de alertas de preço para trial'
      }
    ];
    
    console.log('🔧 Inicializando com configurações padrão:', defaultSettings);
    setSettings(defaultSettings);
  };

  // Carregar configurações do banco de dados
  useEffect(() => {
    const loadTrialConfig = async () => {
      try {
        setLoading(true);
        console.log('🔄 Carregando configurações de trial do banco...');
        
        // Forçar refresh para garantir que sempre busque do banco
        const result = await trialService.getTrialConfig(true); // forceRefresh = true
        

        
        if (result.error) {
          console.error('❌ Erro ao carregar configurações:', result.error);
          setError('Erro ao carregar configurações: ' + result.error.message);
          // Mesmo com erro, inicializar com valores padrão
          initializeDefaultSettings();
          return;
        }

        if (result.data) {
          // Criar settings com os valores do banco
          const settingsTemplate: TrialSetting[] = [
            {
              key: 'trial_days',
              label: 'Duração do Trial (dias)',
              value: result.data.trial_days,
              type: 'number',
              description: 'Número de dias que o trial permanece ativo'
            },
            {
              key: 'trial_max_lists',
              label: 'Máximo de Listas',
              value: result.data.trial_max_lists,
              type: 'number',
              description: 'Número máximo de listas que um usuário trial pode criar'
            },
            {
              key: 'trial_max_favorites',
              label: 'Máximo de Favoritos',
              value: result.data.trial_max_favorites,
              type: 'number',
              description: 'Número máximo de produtos favoritos'
            },
            {
              key: 'trial_max_items_per_list',
              label: 'Máximo de Itens por Lista',
              value: result.data.trial_max_items_per_list,
              type: 'number',
              description: 'Número máximo de itens por lista'
            },
            {
              key: 'trial_allow_sharing',
              label: 'Permitir Compartilhamento',
              value: result.data.trial_allow_sharing,
              type: 'boolean',
              description: 'Permitir que usuários trial compartilhem listas'
            },
            {
              key: 'trial_allow_export',
              label: 'Permitir Exportação',
              value: result.data.trial_allow_export,
              type: 'boolean',
              description: 'Permitir que usuários trial exportem dados'
            },
            {
              key: 'trial_enabled',
              label: 'Trial Habilitado',
              value: result.data.trial_enabled,
              type: 'boolean',
              description: 'Se o trial está habilitado para novos usuários'
            },
            {
              key: 'trial_max_price_alerts',
              label: 'Máximo de Alertas de Preço',
              value: result.data.trial_max_price_alerts,
              type: 'number',
              description: 'Número máximo de alertas de preço para trial'
            }
          ];
          
          console.log('🔧 Inicializando interface com configurações do banco:', settingsTemplate);
          setSettings(settingsTemplate);
        }
      } catch (error: unknown) {
        console.error('❌ Erro ao carregar configurações:', error);
        const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido ao carregar configurações';
        toast.error(`Erro ao carregar configurações: ${errorMessage}`);
        // Inicializar com valores padrão em caso de erro
        initializeDefaultSettings();
      } finally {
        setLoading(false);
      }
    };

    loadTrialConfig();
  }, []);

  const handleSettingChange = (key: string, value: number | boolean) => {
    setSettings(prev => prev.map(setting => 
      setting.key === key ? { ...setting, value } : setting
    ));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      
      let trialDaysChanged = false;
      let newTrialDays = 0;
      
      // Salvar cada configuração no banco de dados
      for (const setting of settings) {
        console.log('🔧 Salvando configuração:', { 
          key: setting.key, 
          value: setting.value, 
          valueType: typeof setting.value,
          label: setting.label 
        });
        
        const result = await trialService.updateTrialConfig(setting.key as keyof TrialConfig, setting.value);
        
        console.log('📊 Resultado do salvamento:', { 
          hasError: result.error !== null, 
          error: result.error,
          hasData: result.data !== null,
          data: result.data 
        });
        
        // Verificar se houve erro (result.error não é null)
        if (result.error !== null) {
          const errorMessage = result.error?.message || 'Erro desconhecido';
          console.error('❌ Erro ao salvar configuração:', { setting: setting.key, error: result.error });
          throw new Error(`Erro ao salvar ${setting.label}: ${errorMessage}`);
        }
        

        
        // Verificar se a duração do trial foi alterada
        if (setting.key === 'trial_days') {
          trialDaysChanged = true;
          newTrialDays = setting.value as number;
        }
      }
      
      console.log('🎉 Todas as configurações foram salvas com sucesso!');
      
      // Recarregar configurações do banco para garantir que a interface reflita os valores salvos
      const refreshResult = await trialService.getTrialConfig(true); // forceRefresh = true
      if (refreshResult.data) {
        console.log('🔄 Atualizando interface com valores do banco:', refreshResult.data);
        setSettings(prev => prev.map(setting => ({
          ...setting,
          value: refreshResult.data![setting.key] ?? setting.value
        })));
      }
      
      // Mensagem de sucesso personalizada
      if (trialDaysChanged) {
        setSuccess(`Configurações salvas com sucesso! Todos os usuários em trial agora têm ${newTrialDays} dias de período.`);
        toast.success(`Configurações salvas! Trial agora tem ${newTrialDays} dias.`);
      } else {
        setSuccess('Configurações salvas com sucesso!');
        toast.success('Configurações salvas com sucesso!');
      }
      
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erro ao salvar configurações';
      setError(errorMessage);
      setTimeout(() => setError(null), 5000);
      console.error('Erro ao salvar configurações:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      setLoading(true);
      // Recarregar configurações do banco de dados
      const result = await trialService.getTrialConfig(true); // forceRefresh = true
      
      if (result.error) {
        setError('Erro ao recarregar configurações: ' + result.error.message);
        return;
      }

      if (result.data) {
        setSettings(prev => prev.map(setting => ({
          ...setting,
          value: result.data![setting.key] ?? setting.value
        })));
      }
      
      setSuccess('Configurações recarregadas!');
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError('Erro ao recarregar configurações');
      console.error('Erro ao recarregar configurações:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-8 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Alertas */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          <AlertTriangle className="h-4 w-4" />
          {error}
        </div>
      )}
      
      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700">
          <CheckCircle className="h-4 w-4" />
          {success}
        </div>
      )}

      {/* Configurações */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {settings.map((setting) => (
          <Card key={setting.key} className={setting.key === 'trial_days' ? 'border-blue-200 bg-blue-50' : ''}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                {setting.type === 'number' ? (
                  <Shield className="h-4 w-4" />
                ) : (
                  <Settings className="h-4 w-4" />
                )}
                {setting.label}
                {setting.key === 'trial_days' && (
                  <Badge variant="secondary" className="ml-2">
                    Aplica a todos
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {setting.description}
                {setting.key === 'trial_days' && (
                  <span className="block mt-1 text-blue-600 font-medium">
                    ⚠️ Esta alteração será aplicada imediatamente a todos os usuários que estão em trial.
                  </span>
                )}
              </p>
              
              <div className="space-y-2">
                <Label htmlFor={setting.key}>Valor</Label>
                {setting.type === 'number' ? (
                  <Input
                    id={setting.key}
                    type="number"
                    value={setting.value as number}
                    onChange={(e) => handleSettingChange(setting.key, parseInt(e.target.value) || 0)}
                    min="0"
                  />
                ) : (
                  <div className="flex items-center space-x-2">
                    <Switch
                      id={setting.key}
                      checked={setting.value as boolean}
                      onCheckedChange={(checked) => handleSettingChange(setting.key, checked)}
                    />
                    <Label htmlFor={setting.key}>
                      {setting.value ? 'Habilitado' : 'Desabilitado'}
                    </Label>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Aviso importante */}
      <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
          <div>
            <h4 className="font-medium text-amber-800">Importante sobre Duração do Trial</h4>
            <p className="text-sm text-amber-700 mt-1">
              Ao alterar a duração do trial, o sistema automaticamente atualizará o período de 
              <strong> todos os usuários que estão atualmente em trial</strong>, não apenas os novos usuários.
            </p>
          </div>
        </div>
      </div>

      {/* Ações */}
      <div className="flex justify-end gap-4">
        <Button
          variant="outline"
          onClick={handleReset}
          disabled={saving}
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Recarregar do Banco
        </Button>
        
        <Button
          onClick={handleSave}
          disabled={saving}
          className={saving ? 'bg-blue-600' : ''}
        >
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Salvando e Sincronizando...' : 'Salvar Configurações'}
        </Button>
      </div>
    </div>
  );
};

export default TrialSettings;