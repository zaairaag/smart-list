import { GastosChart } from '@/components/GastosChart';
import { NotificationCenter } from '@/components/NotificationCenter';
import { useNotifications } from '@/hooks/useNotifications';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Bell, TrendingUp, BarChart3 } from 'lucide-react';

export default function AnalyticsPage() {
  const { unreadCount } = useNotifications();

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-background border-b">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">Analytics & Notificações</h1>
            <div className="flex items-center space-x-2">
              <Bell className="h-5 w-5 text-muted-foreground" />
              {unreadCount > 0 && (
                <Badge variant="destructive" className="h-6 w-6 p-0 text-xs">
                  {unreadCount}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-6">
        {/* Cards de resumo */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                Análise de Gastos
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Visualize seus gastos por categoria, supermercado e período.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Bell className="h-5 w-5 text-blue-600" />
                Notificações
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Receba alertas sobre ofertas, preços e validades.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Gráficos de gastos */}
        <GastosChart />

        {/* Central de notificações */}
        <NotificationCenter />
      </div>
    </div>
  );
}