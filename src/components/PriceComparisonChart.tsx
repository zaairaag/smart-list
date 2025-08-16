import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingDown, Crown, MapPin } from 'lucide-react';
import React from 'react';
import { formatPrice } from '@/utils';
import { ComparacaoSupermercado } from '@/types';

interface PriceComparisonChartProps {
  comparacao: ComparacaoSupermercado[];
  melhorSupermercado?: ComparacaoSupermercado;
}

const PriceComparisonChart = React.memo(({ 
  comparacao, 
  melhorSupermercado 
}: PriceComparisonChartProps) => {
  
  if (!comparacao || comparacao.length === 0) {
    return null;
  }

  // Encontrar o maior total para calcular a largura das barras
  const maiorTotal = Math.max(...comparacao.map(c => c.total));
  
  // Ordenar por preço (menor primeiro)
  const comparacaoOrdenada = [...comparacao].sort((a, b) => a.total - b.total);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <TrendingDown className="h-5 w-5 text-primary" />
          <span>Comparação de Preços</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {comparacaoOrdenada.map((supermercado, index) => {
          const larguraBarra = (supermercado.total / maiorTotal) * 100;
          const isMelhor = melhorSupermercado?.supermercado.id === supermercado.supermercado.id;
          const economia = index === 0 ? 0 : supermercado.total - comparacaoOrdenada[0].total;
          
          return (
            <div key={supermercado.supermercado.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {isMelhor && <Crown className="h-4 w-4 text-yellow-500" />}
                  <span className="font-medium">{supermercado.supermercado.nome}</span>
                  {index === 0 && (
                    <Badge variant="default" className="text-xs">
                      Melhor Preço
                    </Badge>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-bold text-lg">{formatPrice(supermercado.total)}</p>
                  {economia > 0 && (
                    <p className="text-xs text-destructive">
                      +{formatPrice(economia)}
                    </p>
                  )}
                </div>
              </div>

              {/* Barra de Progresso */}
              <div className="relative w-full bg-muted rounded-full h-3 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    index === 0 
                      ? 'bg-gradient-to-r from-accent to-accent-light' 
                      : 'bg-gradient-to-r from-muted-foreground to-muted-foreground/70'
                  }`}
                  style={{ width: `${larguraBarra}%` }}
                />
                {index === 0 && (
                  <div className="absolute inset-0 bg-gradient-to-r from-accent/20 to-transparent animate-pulse" />
                )}
              </div>

              {/* Detalhes do Supermercado */}
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <div className="flex items-center space-x-2">
                  <MapPin className="h-3 w-3" />
                  <span>{supermercado.supermercado.endereco || 'Localização não informada'}</span>
                </div>
                <span>{supermercado.items.length} {supermercado.items.length === 1 ? 'item' : 'itens'}</span>
              </div>

              {/* Economia destacada para o melhor */}
              {index === 0 && comparacaoOrdenada.length > 1 && (
                <div className="bg-accent-light border border-accent rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <TrendingDown className="h-4 w-4 text-accent" />
                      <span className="text-sm font-medium">Você economiza:</span>
                    </div>
                    <span className="font-bold text-accent">
                      {formatPrice(comparacaoOrdenada[comparacaoOrdenada.length - 1].total - supermercado.total)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Resumo da comparação */}
        <div className="pt-4 border-t">
          <div className="grid grid-cols-2 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-accent">
                {formatPrice(comparacaoOrdenada[0].total)}
              </p>
              <p className="text-xs text-muted-foreground">Menor preço</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-destructive">
                {formatPrice(comparacaoOrdenada[comparacaoOrdenada.length - 1].total - comparacaoOrdenada[0].total)}
              </p>
              <p className="text-xs text-muted-foreground">Economia máxima</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

PriceComparisonChart.displayName = 'PriceComparisonChart';

export default PriceComparisonChart;