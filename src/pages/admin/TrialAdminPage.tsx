import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  BarChart3, 
  Settings, 
  Users, 
  TrendingUp, 
  RefreshCw,
  Shield,
  AlertTriangle,
  Crown
} from 'lucide-react';
import TrialAnalytics from '@/components/admin/TrialAnalytics';
import TrialSettings from '@/components/admin/TrialSettings';
import { trialService, UserWithStatus } from '@/services/trialService';

export const TrialAdminPage: React.FC = () => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [users, setUsers] = useState<UserWithStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  // Buscar dados dos usuários para calcular métricas
  useEffect(() => {
    const fetchUsers = async () => {
      setIsLoading(true);
      try {
        const result = await trialService.getTrialAnalytics();
        if (result.data && result.data.users) {
          setUsers(result.data.users);
        }
      } catch (error) {
        console.error('Erro ao carregar usuários:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsers();
  }, [refreshKey]);

  // Calcular métricas baseadas na classificação unificada
  const metrics = useMemo(() => {
    const funnelUsers = users.filter(user => user.status !== 'admin');
    const activeTrials = users.filter(user => user.status === 'testing');
    
    // Trials expirando nos próximos 3 dias
    const trialsExpiring = activeTrials.filter(user => {
      if (!user.trial_end_date) return false;
      const trialEndDate = new Date(user.trial_end_date);
      const today = new Date();
      const daysRemaining = Math.ceil((trialEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return daysRemaining > 0 && daysRemaining <= 3;
    }).length;

    // Usuários próximos dos limites (>= 8 listas de 10)
    const nearLimitUsers = activeTrials.filter(user => (user.total_listas || 0) >= 8).length;

    return {
      trialsExpiring,
      activeTrialsCount: activeTrials.length,
      nearLimitUsers
    };
  }, [users]);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Administração do Trial</h1>
          <p className="text-muted-foreground">
            Gerencie configurações e monitore o uso do sistema de trial
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <Shield className="h-3 w-3 mr-1" />
            Admin
          </Badge>
          
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>



      {/* Main Content */}
      <Tabs defaultValue="analytics" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Análises e Relatórios
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Configurações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analytics" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Análises do Trial</h2>
              <p className="text-muted-foreground">
                Monitore o uso, conversões e tendências dos usuários em trial
              </p>
            </div>
          </div>

          {/* Alertas Importantes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-orange-200 bg-orange-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  <div>
                    <p className="font-medium text-orange-900">Trials Expirando</p>
                    <p className="text-sm text-orange-700">
                      {isLoading ? '...' : `${metrics.trialsExpiring} usuários nos próximos 3 dias`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="font-medium text-blue-900">Usuários Ativos</p>
                    <p className="text-sm text-blue-700">
                      {isLoading ? '...' : `${metrics.activeTrialsCount} usuários em trial ativo`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-200 bg-purple-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Crown className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="font-medium text-purple-900">Oportunidades</p>
                    <p className="text-sm text-purple-700">
                      {isLoading ? '...' : `${metrics.nearLimitUsers} usuários próximos dos limites`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <TrialAnalytics key={`analytics-${refreshKey}`} />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-semibold">Configurações do Trial</h2>
              <p className="text-muted-foreground">
                Configure limites, durações e parâmetros do sistema de trial
              </p>
            </div>
          </div>

          {/* Avisos de Configuração */}
          <Card className="border-yellow-200 bg-yellow-50">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <p className="font-medium text-yellow-900">Atenção</p>
                  <p className="text-sm text-yellow-800">
                    Alterações nas configurações afetam todos os usuários em trial. 
                    Mudanças em limites são aplicadas imediatamente.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <TrialSettings key={`settings-${refreshKey}`} />
        </TabsContent>
      </Tabs>

      {/* Footer Info */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>Sistema Trial v1.0</span>
              <span>•</span>
              <span>Última atualização: {new Date().toLocaleString('pt-BR')}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 bg-green-500 rounded-full"></div>
              <span>Sistema operacional</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};