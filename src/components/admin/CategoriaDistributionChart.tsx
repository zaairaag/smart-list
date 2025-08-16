
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { CategoriaMetrics } from '@/services/analyticsService';

interface CategoriaDistributionChartProps {
  data: CategoriaMetrics[];
}

const COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Green
  '#f59e0b', // Yellow
  '#ef4444', // Red
  '#8b5cf6', // Purple
  '#06b6d4', // Cyan
  '#f97316', // Orange
  '#84cc16', // Lime
  '#ec4899', // Pink
  '#6b7280'  // Gray
];

export function CategoriaDistributionChart({ data }: CategoriaDistributionChartProps) {
  const chartData = data
    .filter(item => item.totalOfertas > 0)
    .map(item => ({
      categoria: item.categoria.length > 15 ? 
        `${item.categoria.substring(0, 15)}...` : item.categoria,
      value: item.totalOfertas,
      desconto: item.descontoMedio,
      popularidade: item.popularidade
    }))
    .slice(0, 10); // Top 10 categorias

  return (
    <Card>
      <CardHeader>
        <CardTitle>Distribuição de Ofertas por Categoria</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ categoria, percent }) => 
                  `${categoria} (${(percent * 100).toFixed(0)}%)`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                stroke="#ffffff"
                strokeWidth={2}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: number, name: string, props) => [
                  `${value} ofertas`,
                  `${props.payload.categoria} - Desconto médio: ${props.payload.desconto.toFixed(1)}%`
                ]}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
