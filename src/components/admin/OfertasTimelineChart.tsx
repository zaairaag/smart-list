
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TimeSeriesData } from '@/services/analyticsService';

interface OfertasTimelineChartProps {
  data: TimeSeriesData[];
}

export function OfertasTimelineChart({ data }: OfertasTimelineChartProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const chartData = data.map(item => ({
    ...item,
    data: new Date(item.periodo).toLocaleDateString('pt-BR', { 
      day: '2-digit', 
      month: '2-digit' 
    })
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Evolução Temporal - Últimos 30 Dias</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="data" 
                stroke="#64748b"
                fontSize={12}
              />
              <YAxis 
                yAxisId="left" 
                stroke="#64748b"
                fontSize={12}
              />
              <YAxis 
                yAxisId="right" 
                orientation="right" 
                stroke="#64748b"
                fontSize={12}
              />
              <Tooltip 
                formatter={(value: number, name: string) => {
                  if (name === 'economia') return [formatCurrency(value), 'Valor Total Estimado'];
                  if (name === 'ofertas') return [value, 'Ofertas'];
                  return [value, 'Usuários'];
                }}
                labelFormatter={(label) => `Data: ${label}`}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="ofertas" 
                stroke="#3b82f6"
                strokeWidth={3}
                name="ofertas"
                dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: '#3b82f6' }}
              />
              <Line 
                yAxisId="left"
                type="monotone" 
                dataKey="usuarios" 
                stroke="#10b981"
                strokeWidth={3}
                name="usuarios"
                dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: '#10b981' }}
              />
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="economia" 
                stroke="#f59e0b"
                strokeWidth={3}
                name="economia"
                dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, fill: '#f59e0b' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        
        {/* Legenda personalizada */}
        <div className="flex justify-center mt-4 space-x-6">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-600">Ofertas</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-600">Usuários</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-600">Valor Total Estimado</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
