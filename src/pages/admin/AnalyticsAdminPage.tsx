
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAnalyticsAdmin } from '@/hooks/useAnalyticsAdmin';
import { MetricCard } from '@/components/admin/MetricCard';
import { SupermercadoPerformanceChart } from '@/components/admin/SupermercadoPerformanceChart';
import { CategoriaDistributionChart } from '@/components/admin/CategoriaDistributionChart';
import { OfertasTimelineChart } from '@/components/admin/OfertasTimelineChart';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  ShoppingCart, 
  DollarSign, 
  Target, 
  Download, 
  RefreshCw,
  ArrowLeft
} from 'lucide-react';

export default function AnalyticsAdminPage() {
  const { 
    stats, 
    loading, 
    computedMetrics, 
    lastUpdated, 
    exportData, 
    refreshStats,
    updateFilters,
    filters
  } = useAnalyticsAdmin();

  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('json');

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatPercent = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => window.history.back()}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>
              <div className="flex items-center space-x-2">
                <BarChart3 className="h-6 w-6 text-primary" />
                <h1 className="text-xl font-bold">Analytics Administrativas</h1>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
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
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* KPIs Principais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Total de Ofertas"
            value={stats?.ofertas.totalOfertas || 0}
            icon={ShoppingCart}
            description={`${stats?.ofertas.ofertasAtivas || 0} ativas`}
            badge={{ text: "Ofertas", variant: "default" }}
          />
          
          <MetricCard
            title="Usuários Totais"
            value={stats?.usuarios.totalUsuarios || 0}
            icon={Users}
            description={`${stats?.usuarios.usuariosAtivos || 0} ativos`}
            badge={{ text: "Usuários", variant: "secondary" }}
          />
          
          <MetricCard
            title="Economia Total Real"
            value={formatCurrency(stats?.usuarios.economiaTotal || 0)}
            icon={DollarSign}
            description="De todas as listas criadas"
            badge={{ text: "Economia", variant: "outline" }}
          />
          
          <MetricCard
            title="Listas Criadas"
            value={stats?.usuarios.listasCreated || 0}
            icon={Target}
            description="Total de listas dos clientes"
            badge={{ text: "Listas", variant: "default" }}
          />
        </div>

        {/* Métricas Computadas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <MetricCard
            title="Gasto Médio por Usuário"
            value={formatCurrency(computedMetrics?.gastoMedioPorUsuario || 0)}
            icon={DollarSign}
            description="Baseado nas listas criadas"
          />
          
          <MetricCard
            title="Economia Média por Usuário"
            value={formatCurrency(computedMetrics?.economiaMediaPorUsuario || 0)}
            icon={TrendingUp}
            description="Economia real gerada"
          />
          
          <MetricCard
            title="Taxa de Conversão"
            value={formatPercent(computedMetrics?.taxaConversaoOfertas || 0)}
            icon={Target}
            description="Ofertas ativas vs total"
          />
        </div>

        {/* Gráficos */}
        <Tabs defaultValue="timeline" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="timeline">Evolução Temporal</TabsTrigger>
            <TabsTrigger value="supermercados">Supermercados</TabsTrigger>
            <TabsTrigger value="categorias">Categorias</TabsTrigger>
            <TabsTrigger value="rankings">Rankings</TabsTrigger>
          </TabsList>

          <TabsContent value="timeline" className="space-y-6">
            <OfertasTimelineChart data={stats?.timeline || []} />
          </TabsContent>

          <TabsContent value="supermercados" className="space-y-6">
            <SupermercadoPerformanceChart data={stats?.supermercados || []} />
          </TabsContent>

          <TabsContent value="categorias" className="space-y-6">
            <CategoriaDistributionChart data={stats?.categorias || []} />
          </TabsContent>

          <TabsContent value="rankings" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Supermercados */}
              <Card>
                <CardHeader>
                  <CardTitle>Top 5 Supermercados</CardTitle>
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

              {/* Top Categorias */}
              <Card>
                <CardHeader>
                  <CardTitle>Top 5 Categorias</CardTitle>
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
        </Tabs>

        {/* Resumo do Sistema */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Resumo do Sistema</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-primary">{stats?.ofertas.ofertasDestaque || 0}</p>
                <p className="text-sm text-muted-foreground">Ofertas em Destaque</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-orange-600">{stats?.ofertas.ofertasExpiradas || 0}</p>
                <p className="text-sm text-muted-foreground">Ofertas Expiradas</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600">{formatPercent(stats?.ofertas.descontoMedio || 0)}</p>
                <p className="text-sm text-muted-foreground">Desconto Médio Geral</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(stats?.usuarios.economiaTotal || 0)}</p>
                <p className="text-sm text-muted-foreground">Economia Total Real</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
