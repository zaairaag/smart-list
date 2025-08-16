import React, { useState, useEffect, memo, useMemo, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart } from 'lucide-react';
import { logger } from '@/utils/logger';
import { calculateTotalEconomyFromService } from '@/services/economyService';
import { ExplanationModal } from '@/components/ui/ExplanationModal';
import { explanations } from '@/utils/explanations';

interface GastoData {
  periodo: string;
  total_gasto: number;
  total_economia: number;
  supermercados_utilizados: string[];
}

interface CategoryData {
  categoria: string;
  total: number;
  count: number;
}

interface StoreData {
  supermercado: string;
  total: number;
  economia: number;
}

interface GastosChartProps {
  isAdminView?: boolean;
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', '#8884d8', '#82ca9d', '#ffc658'];

export const GastosChart = memo(({ isAdminView = false }: GastosChartProps) => {
  const [gastosData, setGastosData] = useState<GastoData[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryData[]>([]);
  const [storeData, setStoreData] = useState<StoreData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalStats, setTotalStats] = useState({
    totalGasto: 0,
    totalEconomia: 0,
    totalListas: 0
  });
  const { user } = useSupabaseAuth();

  useEffect(() => {
    if (isAdminView || user) {
      fetchAnalyticsData();
    }
  }, [user, isAdminView]);

  const fetchAnalyticsData = async () => {
    try {
      let query = supabase
        .from('listas_compras')
        .select(`
          *,
          itens_lista(
            nome_produto,
            preco_estimado,
            quantidade,
            categoria,
            supermercado
          )
        `)
        .order('data_criacao', { ascending: false });

      // Se não for admin view, filtrar apenas listas do usuário atual
      if (!isAdminView && user) {
        query = query.eq('user_id', user.id);
      }

      // Se for admin view, excluir listas de usuários admin
      if (isAdminView) {
        // Buscar IDs de usuários admin
        const { data: adminProfiles, error: adminError } = await supabase
          .from('profiles')
          .select('user_id')
          .eq('subscription_status', 'admin');

        if (!adminError && adminProfiles && adminProfiles.length > 0) {
          const adminUserIds = (adminProfiles as any[]).map(p => p.user_id);
          query = query.not('user_id', 'in', `(${adminUserIds.map(id => `'${id}'`).join(',')})`);
        }
      }

      const { data: listas, error: listasError } = await query;

      if (listasError) {
        logger.error('Erro ao buscar listas de compras', listasError);
        return;
      }

      // Processar dados de gastos por mês
      const gastosGrouped = (listas as any[]).reduce((acc: { [key: string]: GastoData }, lista) => {
        const month = new Date((lista as any).data_criacao).toLocaleDateString('pt-BR', { 
          year: 'numeric', 
          month: 'short' 
        });
        
        if (!acc[month]) {
          acc[month] = {
            periodo: month,
            total_gasto: 0,
            total_economia: 0,
            supermercados_utilizados: []
          };
        }
        
        // Calcular gasto total da lista
        const itens = (lista as any).itens_lista || [];
        const gastoLista = itens.reduce((sum, item) => {
          const preco = Number(item.preco_estimado) || 0;
          const quantidade = Number(item.quantidade) || 1;
          return sum + (preco * quantidade);
        }, 0);
        
        // Calcular economia da lista
        const economiaLista = calculateTotalEconomyFromService(itens);
        
        acc[month].total_gasto += gastoLista;
        acc[month].total_economia += economiaLista;
        
        // Adicionar supermercados utilizados
        const supermercadosLista = [...new Set(itens.map(item => item.supermercado).filter(Boolean))];
        acc[month].supermercados_utilizados = [
          ...new Set([...acc[month].supermercados_utilizados, ...supermercadosLista])
        ] as string[];
        
        return acc;
      }, {});

      // Processar dados por categoria
      const categoryMap: { [key: string]: CategoryData } = {};
      (listas as any[]).forEach(lista => {
        const itens = (lista as any).itens_lista || [];
        itens.forEach(item => {
          const categoria = item.categoria || 'Sem categoria';
          const preco = Number(item.preco_estimado) || 0;
          const quantidade = Number(item.quantidade) || 1;
          const total = preco * quantidade;
          
          if (!categoryMap[categoria]) {
            categoryMap[categoria] = {
              categoria,
              total: 0,
              count: 0
            };
          }
          
          categoryMap[categoria].total += total;
          categoryMap[categoria].count += quantidade;
        });
      });

      // Processar dados por supermercado
      const storeMap: { [key: string]: StoreData } = {};
      (listas as any[]).forEach(lista => {
        const itens = (lista as any).itens_lista || [];
        itens.forEach(item => {
          const supermercado = item.supermercado || 'Não informado';
          const preco = Number(item.preco_estimado) || 0;
          const quantidade = Number(item.quantidade) || 1;
          const total = preco * quantidade;
          
          if (!storeMap[supermercado]) {
            storeMap[supermercado] = {
              supermercado,
              total: 0,
              economia: 0
            };
          }
          
          storeMap[supermercado].total += total;
        });
      });

      // Calcular economia por supermercado
      (listas as any[]).forEach(lista => {
        const itens = (lista as any).itens_lista || [];
        const itensPorSupermercado = itens.reduce((acc, item) => {
          const supermercado = item.supermercado || 'Não informado';
          if (!acc[supermercado]) acc[supermercado] = [];
          acc[supermercado].push(item);
          return acc;
        }, {} as { [key: string]: any[] });

        Object.entries(itensPorSupermercado).forEach(([supermercado, itensSupermercado]) => {
          const economia = calculateTotalEconomyFromService(itensSupermercado as any[]);
          if (storeMap[supermercado]) {
            storeMap[supermercado].economia += economia;
          }
        });
      });

      // Calcular estatísticas totais
      const totalGasto = (listas as any[]).reduce((sum, lista) => {
        const itens = (lista as any).itens_lista || [];
        const gastoLista = itens.reduce((itemSum, item) => {
          const preco = Number(item.preco_estimado) || 0;
          const quantidade = Number(item.quantidade) || 1;
          return itemSum + (preco * quantidade);
        }, 0);
        return sum + gastoLista;
      }, 0);

      const totalEconomia = (listas as any[]).reduce((sum, lista) => {
        const itens = (lista as any).itens_lista || [];
        const economiaLista = calculateTotalEconomyFromService(itens);
        return sum + economiaLista;
      }, 0);

      const stats = {
        totalGasto,
        totalEconomia,
        totalListas: (listas as any[]).length
      };

      setGastosData(Object.values(gastosGrouped).slice(0, 6) as GastoData[]);
      setCategoryData(Object.values(categoryMap));
      setStoreData(Object.values(storeMap));
      setTotalStats(stats);
    } catch (error) {
      logger.error('Erro ao buscar dados de analytics', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatCurrency = useCallback((value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  }, []);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Analytics de Gastos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/2" />
            <div className="h-64 bg-muted rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cards de estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    {isAdminView ? 'Total Gasto (Clientes)' : 'Total Gasto'}
                  </p>
                  <ExplanationModal {...explanations.totalGasto} />
                </div>
                <p className="text-2xl font-bold">{formatCurrency(totalStats.totalGasto)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    {isAdminView ? 'Total Economizado (Clientes)' : 'Total Economizado'}
                  </p>
                  <ExplanationModal {...explanations.totalEconomizado} />
                </div>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(totalStats.totalEconomia)}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-muted-foreground">
                    {isAdminView ? 'Listas Criadas (Clientes)' : 'Listas Criadas'}
                  </p>
                  <ExplanationModal {...explanations.listasCriadas} />
                </div>
                <p className="text-2xl font-bold">{totalStats.totalListas}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>
              {isAdminView ? 'Analytics de Gastos - Clientes' : 'Analytics de Gastos'}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="monthly" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="monthly" className="flex items-center gap-1">
                Gastos Mensais
                <ExplanationModal {...explanations.gastosMensais} triggerClassName="h-2.5 w-2.5" />
              </TabsTrigger>
              <TabsTrigger value="category" className="flex items-center gap-1">
                Por Categoria
                <ExplanationModal {...explanations.gastosPorCategoria} triggerClassName="h-2.5 w-2.5" />
              </TabsTrigger>
              <TabsTrigger value="store" className="flex items-center gap-1">
                Por Supermercado
                <ExplanationModal {...explanations.gastosPorSupermercado} triggerClassName="h-2.5 w-2.5" />
              </TabsTrigger>
            </TabsList>

            <TabsContent value="monthly" className="space-y-4">
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gastosData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="periodo" />
                    <YAxis tickFormatter={(value) => `R$ ${value}`} />
                    <Tooltip 
                      formatter={(value: number, name: string) => [
                        formatCurrency(value),
                        name === 'total_gasto' ? 'Gasto' : 'Economia'
                      ]}
                    />
                    <Bar dataKey="total_gasto" fill="hsl(var(--primary))" name="total_gasto" />
                    <Bar dataKey="total_economia" fill="hsl(var(--secondary))" name="total_economia" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            <TabsContent value="category" className="space-y-4">
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ categoria, percent }) => `${categoria} (${(percent * 100).toFixed(0)}%)`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="total"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            <TabsContent value="store" className="space-y-4">
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={storeData} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" tickFormatter={(value) => `R$ ${value}`} />
                    <YAxis dataKey="supermercado" type="category" width={100} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    <Bar dataKey="total" fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
});

GastosChart.displayName = 'GastosChart';
