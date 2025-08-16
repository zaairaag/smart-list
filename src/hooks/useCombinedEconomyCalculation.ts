
import { useMemo } from 'react';
import { Oferta } from '@/services/produtoService';

export interface CombinedEconomyData {
  economiaTotal: number;
  economiaHistorica: number;
  economiaComparativa: number;
  temEconomiaHistorica: boolean;
  temEconomiaComparativa: boolean;
  melhorOferta: Oferta;
  piorOferta: Oferta;
}

// Hook para calcular economia combinada (histórica + comparativa)
export function useCombinedEconomyCalculation(ofertas: Oferta[]): CombinedEconomyData | null {
  return useMemo(() => {
    if (ofertas.length === 0) return null;

    // Ordenar ofertas por preço
    const ofertasOrdenadas = ofertas.sort((a, b) => a.preco_oferta - b.preco_oferta);
    const melhorOferta = ofertasOrdenadas[0];
    const piorOferta = ofertasOrdenadas[ofertasOrdenadas.length - 1];

    // Calcular economia histórica (desconto do produto)
    const temPrecoOriginal = melhorOferta.preco_original > melhorOferta.preco_oferta;
    const economiaHistorica = temPrecoOriginal 
      ? melhorOferta.preco_original - melhorOferta.preco_oferta 
      : 0;

    // Calcular economia comparativa (diferença entre mercados)
    const economiaComparativa = ofertas.length > 1 
      ? piorOferta.preco_oferta - melhorOferta.preco_oferta 
      : 0;

    // Total combinado - usar sempre a MAIOR economia disponível
    const economiaTotal = Math.max(economiaHistorica + economiaComparativa, economiaComparativa, economiaHistorica);



    return {
      economiaTotal,
      economiaHistorica,
      economiaComparativa,
      temEconomiaHistorica: economiaHistorica > 0,
      temEconomiaComparativa: economiaComparativa > 0,
      melhorOferta,
      piorOferta
    };
  }, [ofertas]);
}
