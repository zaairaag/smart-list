
import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAnalyticsAdmin } from '@/hooks/useAnalyticsAdmin';
import { SupermercadoPerformanceChart } from '@/components/admin/SupermercadoPerformanceChart';
import { CategoriaDistributionChart } from '@/components/admin/CategoriaDistributionChart';
import { OfertasTimelineChart } from '@/components/admin/OfertasTimelineChart';
import { GastosChart } from '@/components/GastosChart';
import { formatCurrency, formatPercent } from '@/utils/formatters';
import { 
  TrendingUp,
  Users,
  Package,
  ShoppingCart,
  Store,
  DollarSign,
  Download,
  RefreshCw,
  BarChart3,
  Target,
  Wifi,
  AlertCircle
} from 'lucide-react';

export function AdminDashboard() {
  const { 
    stats, 
    loading, 
    error,
    computedMetrics, 
    lastUpdated, 
    exportData, 
    refreshStats,
    updateFilters,
    filters
  } = useAnalyticsAdmin();

  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('json');

  // Stats carregadas - sem logs para manter performance

  const quickStats = stats ? [
    {
      title: 'Ofertas Ativas',
      value: stats.ofertas.ofertasAtivas.toString(),
      icon: ShoppingCart,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      title: 'Usuários Totais',
      value: stats.usuarios.totalUsuarios.toString(),
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      title: 'Total de Ofertas',
      value: stats.ofertas.totalOfertas.toString(),
      icon: Package,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    },
    {
      title: 'Economia Total',
      value: formatCurrency(stats.usuarios.economiaTotal || 0),
      icon: DollarSign,
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    }
  ] : [];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard Analytics</h1>
          <p className="text-muted-foreground text-sm">Carregando dados...</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="p-5">
              <div className="space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-3 w-20" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard Analytics</h1>
          <p className="text-muted-foreground text-sm">Erro ao carregar dados</p>
        </div>
        <Card className="p-6">
          <div className="text-center space-y-4">
            <div className="text-red-600">
              <AlertCircle className="h-12 w-12 mx-auto mb-4" />
              <h3 className="text-lg font-semibold">Erro ao carregar dados</h3>
              <p className="text-sm text-muted-foreground">
                Não foi possível carregar os dados do dashboard.
              </p>
            </div>
            <Button onClick={refreshStats} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Tentar Novamente
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard Analytics</h1>
          <p className="text-muted-foreground text-sm">
            Visão completa das métricas do sistema
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Wifi className="h-4 w-4 text-green-600" />
            <span className="text-sm text-green-600">Tempo Real</span>
          </div>
          
          {lastUpdated && (
            <div className="text-sm text-muted-foreground">
              Última atualização: {lastUpdated.toLocaleTimeString('pt-BR')}
            </div>
          )}
          
          <Select value={filters.periodo} onValueChange={(value: any) => updateFilters({ periodo: value })}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">7 dias</SelectItem>
              <SelectItem value="30d">30 dias</SelectItem>
              <SelectItem value="90d">90 dias</SelectItem>
              <SelectItem value="6m">6 meses</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" size="sm" onClick={refreshStats}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          
          <Select value={exportFormat} onValueChange={(value: any) => setExportFormat(value)}>
            <SelectTrigger className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="json">JSON</SelectItem>
              <SelectItem value="csv">CSV</SelectItem>
            </SelectContent>
          </Select>
          
          <Button variant="outline" size="sm" onClick={() => exportData(exportFormat)}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Métricas Principais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickStats.map((stat, index) => (
          <Card key={index} className="p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </p>
                <p className="text-2xl font-semibold text-foreground">
                  {stat.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-lg ${stat.bgColor}`}>
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Métricas Computadas */}
      {computedMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taxa de Conversão</p>
                <p className="text-2xl font-bold text-accent">{formatPercent(computedMetrics.taxaConversaoOfertas)}</p>
              </div>
              <Target className="h-8 w-8 text-accent" />
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Gasto Médio/Usuário</p>
                <p className="text-2xl font-bold text-primary">{formatCurrency(computedMetrics.gastoMedioPorUsuario)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-primary" />
            </div>
          </Card>
          
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Economia Média/Usuário</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(computedMetrics.economiaMediaPorUsuario)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </Card>
        </div>
      )}

      {/* Gráficos */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="timeline">Evolução</TabsTrigger>
          <TabsTrigger value="supermercados">Supermercados</TabsTrigger>
          <TabsTrigger value="categorias">Categorias</TabsTrigger>
          <TabsTrigger value="rankings">Rankings</TabsTrigger>
          <TabsTrigger value="gastos">Gastos</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card className="p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-accent/10 rounded-lg">
                  <Store className="h-4 w-4 text-accent" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">Sistema</h3>
                  <p className="text-xs text-muted-foreground">Estatísticas gerais</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-2 rounded hover:bg-muted/20">
                  <span className="text-sm text-muted-foreground">Economia Total Real</span>
                  <span className="text-sm font-semibold text-green-600">
                    {formatCurrency(stats.usuarios.economiaTotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between p-2 rounded hover:bg-muted/20">
                  <span className="text-sm text-muted-foreground">Listas Criadas</span>
                  <span className="text-sm font-semibold">{stats.usuarios.listasCreated}</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded hover:bg-muted/20">
                  <span className="text-sm text-muted-foreground">Usuários Totais</span>
                  <span className="text-sm font-semibold">{stats.usuarios.totalUsuarios}</span>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-secondary/10 rounded-lg">
                  <TrendingUp className="h-4 w-4 text-secondary-foreground" />
                </div>
                <div>
                  <h3 className="text-base font-semibold">Performance</h3>
                  <p className="text-xs text-muted-foreground">Métricas de economia</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-semibold text-green-600">
                    {formatCurrency(stats.usuarios.economiaTotal)}
                  </div>
                  <div className="text-xs text-green-700 font-medium">Economia Total</div>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-semibold text-blue-600">
                    {stats.usuarios.listasCreated}
                  </div>
                  <div className="text-xs text-blue-700 font-medium">Listas Criadas</div>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="timeline" className="space-y-6">
          <OfertasTimelineChart data={stats.timeline || []} />
        </TabsContent>

        <TabsContent value="supermercados" className="space-y-6">
          <SupermercadoPerformanceChart data={stats.supermercados || []} />
        </TabsContent>

        <TabsContent value="categorias" className="space-y-6">
          <CategoriaDistributionChart data={stats.categorias || []} />
        </TabsContent>

        <TabsContent value="rankings" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Store className="h-5 w-5" />
                  Top 5 Supermercados
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {computedMetrics?.topSupermercados.map((super_, index) => (
                    <div key={super_.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Badge variant="outline">{index + 1}º</Badge>
                        <div>
                          <p className="font-medium">{super_.nome}</p>
                          <p className="text-sm text-muted-foreground">
                            {super_.ofertasAtivas} ofertas ativas
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{formatPercent(super_.descontoMedio)}</p>
                        <p className="text-sm text-muted-foreground">desconto médio</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Top 5 Categorias
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {computedMetrics?.topCategorias.map((cat, index) => (
                    <div key={cat.categoria} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Badge variant="outline">{index + 1}º</Badge>
                        <div>
                          <p className="font-medium">{cat.categoria}</p>
                          <p className="text-sm text-muted-foreground">
                            {cat.popularidade} produtos
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold">{cat.totalOfertas}</p>
                        <p className="text-sm text-muted-foreground">ofertas</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="gastos" className="space-y-6">
          <GastosChart />
        </TabsContent>
      </Tabs>
    </div>
  );
}
