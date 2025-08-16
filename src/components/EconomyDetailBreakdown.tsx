
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TrendingDown, Repeat, Coins, Crown, ShoppingCart, MapPin, Package, Store } from 'lucide-react';
import { Oferta } from '@/services/produtoService';
import { formatCurrency } from '@/utils/formatters';
import { useIconSize } from '@/hooks/useIconSize';

interface EconomyDetailBreakdownProps {
  melhorOferta: Oferta;
  ofertasComparacao: Oferta[];
  onAproveitar: (oferta: Oferta) => void;
  economiaTotal: number;
}

export function EconomyDetailBreakdown({ melhorOferta, ofertasComparacao, onAproveitar, economiaTotal }: EconomyDetailBreakdownProps) {
  const { getIconSize, getTouchTargetSize } = useIconSize();
  
  // Calcular economia histórica (desconto do produto)
  const temPrecoOriginal = melhorOferta.preco_original > melhorOferta.preco_oferta;
  const economiaHistorica = temPrecoOriginal 
    ? melhorOferta.preco_original - melhorOferta.preco_oferta 
    : 0;

  // Calcular economia comparativa (diferença entre mercados)
  const precoMaisCaro = Math.max(...ofertasComparacao.map(o => o.preco_oferta));
  const precoMaisBarato = Math.min(...ofertasComparacao.map(o => o.preco_oferta));
  const economiaComparativa = precoMaisCaro > precoMaisBarato ? precoMaisCaro - precoMaisBarato : 0;

  // Total de supermercados únicos
  const supermercadosUnicos = new Set(ofertasComparacao.map(o => o.supermercado_id)).size;
  
  // Se não há economia significativa, não mostrar o breakdown
  if (economiaTotal <= 0) return null;

  return (
    <Card className="bg-gradient-to-br from-green-500/15 via-green-400/10 to-emerald-500/15 border-2 border-green-300 dark:border-green-600/50 shadow-lg">
      <CardContent className="p-2 sm:p-3">
        {/* Header principal com tag de MELHOR ESCOLHA */}
        <div className="text-center mb-2 sm:mb-3">
          {/* Badge principal destacado */}
          <div className="flex items-center justify-center gap-1 mb-2">
            <div className="p-1.5 bg-gradient-to-r from-green-600 to-green-500 rounded-full shadow-md">
              <Crown className="h-4 w-4 text-white" />
            </div>
            <Badge className="bg-gradient-to-r from-green-600 to-green-500 text-white font-bold text-[10px] xs:text-xs px-2 py-1 shadow-md">
              <span className="hidden sm:inline">🏆 MELHOR ESCOLHA</span>
              <span className="sm:hidden">🏆 TOP</span>
            </Badge>
          </div>
          
          {/* Informações do produto escolhido */}
          <div className="mb-2 p-2 bg-white/50 dark:bg-gray-800/30 rounded-lg border border-green-200">
            {/* Nome do produto principal */}
            <div className="flex items-center justify-center gap-1 mb-1">
              <Package className="h-3 w-3 text-green-700" />
              <span className="font-bold text-xs sm:text-sm text-green-800 dark:text-green-200 line-clamp-1">
                {melhorOferta.produtos.nome}
              </span>
            </div>
            
            {/* Informações do supermercado e detalhes */}
            <div className="flex items-center justify-center gap-2 sm:gap-3 text-[10px] xs:text-xs text-gray-700 dark:text-gray-300 mb-1">
              <div className="flex items-center gap-1">
                <Store className="h-2.5 w-2.5" />
                <span className="font-semibold">{melhorOferta.supermercados.nome}</span>
              </div>
              
              {temPrecoOriginal && (
                <Badge variant="outline" className="bg-orange-100 text-orange-800 text-[9px] px-1 py-0 font-bold">
                  -{melhorOferta.desconto_percentual}% OFF
                </Badge>
              )}
              
              <Badge variant="outline" className="bg-blue-100 text-blue-800 text-[9px] px-1 py-0">
                <span className="hidden sm:inline">{supermercadosUnicos} mercados</span>
                <span className="sm:hidden">{supermercadosUnicos}m</span>
              </Badge>
            </div>
            
            {/* Preço destacado */}
            <div className="text-center">
              {temPrecoOriginal && (
                <div className="text-[10px] xs:text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span className="line-through">De {formatCurrency(melhorOferta.preco_original)}</span>
                </div>
              )}
              <div className="text-lg sm:text-xl font-black text-green-700 dark:text-green-300">
                {formatCurrency(melhorOferta.preco_oferta)}
              </div>
            </div>
          </div>
          
          {/* Economia total destacada */}
          <div className="mb-2">
            <h3 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-gray-100 mb-1">
              <span className="hidden md:inline">💰 Sua Economia Total</span>
              <span className="md:hidden">💰 Economia</span>
            </h3>
            
            <div className="text-xl sm:text-2xl font-black text-green-600 dark:text-green-400 mb-1">
              {formatCurrency(economiaTotal)}
            </div>
          </div>
        </div>

        {/* CTA Principal - Ainda mais destacado */}
        <div className="mb-2 sm:mb-3">
          <Button
            size="lg"
            onClick={() => onAproveitar(melhorOferta)}
            className={`
              bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 
              text-white font-bold shadow-lg hover:shadow-xl transition-all duration-200 
              w-full min-h-[42px] px-3 py-2 text-xs sm:text-sm
              rounded-lg border-2 border-green-400
            `}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            <span className="hidden md:inline">🎯 APROVEITAR MELHOR NEGÓCIO</span>
            <span className="md:hidden hidden sm:inline">🎯 APROVEITAR</span>
            <span className="sm:hidden">✅ OK</span>
          </Button>
        </div>

        {/* Breakdown da economia - Mantido mas mais compacto */}
        {(economiaHistorica > 0 || economiaComparativa > 0) && (
          <div className="flex flex-col gap-1.5 mb-2">
            {/* Economia histórica (desconto) */}
            {economiaHistorica > 0 && (
              <div className="p-1.5 bg-white/70 dark:bg-gray-800/50 rounded border border-orange-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <TrendingDown className="h-2.5 w-2.5 text-orange-600" />
                    <span className="text-[9px] xs:text-[10px] font-semibold text-gray-800 dark:text-gray-200">
                      📈 <span className="hidden sm:inline">Desconto do Produto</span>
                      <span className="sm:hidden">Desconto</span>
                    </span>
                  </div>
                  <span className="text-[10px] xs:text-xs font-bold text-orange-600">
                    +{formatCurrency(economiaHistorica)}
                  </span>
                </div>
              </div>
            )}

            {/* Economia comparativa */}
            {economiaComparativa > 0 && (
              <div className="p-1.5 bg-white/70 dark:bg-gray-800/50 rounded border border-blue-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <Repeat className="h-2.5 w-2.5 text-blue-600" />
                    <span className="text-[9px] xs:text-[10px] font-semibold text-gray-800 dark:text-gray-200">
                      🔍 <span className="hidden sm:inline">Melhor entre Mercados</span>
                      <span className="sm:hidden">Melhor Preço</span>
                    </span>
                  </div>
                  <span className="text-[10px] xs:text-xs font-bold text-blue-600">
                    +{formatCurrency(economiaComparativa)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Resumo motivacional - Compacto */}
        <div className="p-2 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded border border-green-200 dark:border-green-700/50">
          <div className="text-center">
            <div className="flex items-center justify-center gap-1 mb-1">
              <Crown className="h-3 w-3 text-green-600" />
              <span className="text-[10px] xs:text-xs font-bold text-green-800 dark:text-green-200">
                <span className="hidden sm:inline">🎯 Parabéns! Você encontrou o melhor negócio</span>
                <span className="sm:hidden">🎯 Melhor negócio!</span>
              </span>
            </div>
            <p className="text-[8px] xs:text-[9px] text-green-700 dark:text-green-300 leading-tight">
              {economiaHistorica > 0 && economiaComparativa > 0 ? (
                <>
                  <span className="hidden md:inline">
                    Produto com desconto de {formatCurrency(economiaHistorica)} + melhor preço do mercado = {formatCurrency(economiaTotal)} de economia total.
                  </span>
                  <span className="md:hidden">
                    Desconto + melhor preço = {formatCurrency(economiaTotal)} economizados.
                  </span>
                </>
              ) : economiaHistorica > 0 ? (
                `Este produto está com ${formatCurrency(economiaHistorica)} de desconto.`
              ) : (
                `A melhor opção disponível, economizando ${formatCurrency(economiaComparativa)}.`
              )}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
