
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { SupermercadoMetrics } from '@/services/analyticsService';

interface SupermercadoPerformanceChartProps {
  data: SupermercadoMetrics[];
}

export function SupermercadoPerformanceChart({ data }: SupermercadoPerformanceChartProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const chartData = data.map(item => ({
    nome: item.nome.length > 15 ? `${item.nome.substring(0, 15)}...` : item.nome,
    ofertas: item.ofertasAtivas,
    desconto: item.descontoMedio,
    economia: item.economia_gerada
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Performance dos Supermercados</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis 
                dataKey="nome" 
                angle={-45}
                textAnchor="end"
                height={100}
                fontSize={12}
                stroke="#64748b"
              />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip 
                formatter={(value: number, name: string) => {
                  if (name === 'economia') return [formatCurrency(value), 'Economia Gerada'];
                  if (name === 'desconto') return [`${value.toFixed(1)}%`, 'Desconto Médio'];
                  return [value, 'Ofertas Ativas'];
                }}
                labelFormatter={(label) => `Supermercado: ${label}`}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Bar 
                dataKey="ofertas" 
                fill="#3b82f6" 
                name="ofertas"
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="economia" 
                fill="#10b981" 
                name="economia"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        
        {/* Legenda personalizada */}
        <div className="flex justify-center mt-4 space-x-6">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-blue-500 rounded"></div>
            <span className="text-sm font-medium text-gray-600">Ofertas Ativas</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            <span className="text-sm font-medium text-gray-600">Economia Gerada</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
