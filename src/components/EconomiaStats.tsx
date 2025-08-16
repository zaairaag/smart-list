
import { memo } from "react";
import { ShoppingCart, Wallet, Target, Loader2, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { InfoTooltip } from "@/components/ui/InfoTooltip";
import { ExplanationModal } from "@/components/ui/ExplanationModal";
import { explanations } from "@/utils/explanations";
import { generateStableKey } from "@/utils/listHelpers";

interface EconomiaStatsProps {
  totalOfertas: number;
  potencialEconomia: number;
  economiaTotal: number;
  isCalculatingEconomy?: boolean;
}

const EconomiaStats = memo(function EconomiaStats({ 
  totalOfertas, 
  potencialEconomia, 
  economiaTotal,
  isCalculatingEconomy = false
}: EconomiaStatsProps) {
  // Garantir keys únicas para cada stat card
  const statsData = [
    {
      id: 'ofertas-hoje',
      icon: ShoppingCart,
      value: totalOfertas,
      label: 'Ofertas Hoje',
      explanation: explanations.ofertasHoje
    },
    {
      id: 'potencial-hoje', 
      icon: Target,
      value: `R$ ${potencialEconomia.toFixed(0)}`,
      label: 'Potencial Hoje',
      explanation: explanations.potencialHoje
    },
    {
      id: 'economizado',
      icon: Wallet, 
      value: isCalculatingEconomy ? (
        <div className="flex items-center gap-1">
          <RefreshCw className="h-3 w-3 animate-spin text-green-400" />
          <span className="text-sm text-green-200">Calculando...</span>
        </div>
      ) : `R$ ${economiaTotal.toFixed(0)}`,
      label: 'Economizado',
      explanation: explanations.economizado,
      showBadge: economiaTotal > 0 && !isCalculatingEconomy,
      isCalculating: isCalculatingEconomy
    }
  ];

  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-4">
      {statsData.map((stat, index) => {
        const IconComponent = stat.icon;
        const key = generateStableKey(stat, index, 'economia-stat');
        
        return (
          <div 
            key={key}
            className={`text-center bg-white/10 backdrop-blur rounded-xl p-3 border border-white/20 relative transition-all duration-300 ${
              stat.isCalculating ? 'animate-pulse bg-white/15 border-green-400/30' : ''
            }`}
          >
            {stat.id === 'economizado' && !stat.isCalculating && (
              <div className="absolute top-2 right-2">
                <ExplanationModal 
                  {...stat.explanation}
                  triggerClassName="text-white hover:text-white/70 h-4 w-4"
                />
              </div>
            )}
            
            <div className={`flex items-center justify-center w-8 h-8 mx-auto mb-1 bg-white/20 backdrop-blur rounded-full transition-all duration-300 ${
              stat.isCalculating ? 'bg-green-500/30 border border-green-400/50' : ''
            }`}>
              <IconComponent className={`h-4 w-4 ${stat.isCalculating ? 'text-green-300' : 'text-white'}`} />
            </div>
            
            <div className="text-lg sm:text-xl font-bold text-white min-h-[28px] flex items-center justify-center">
              {stat.value}
            </div>
            
            <div className="flex items-center justify-center gap-1">
              <p className="text-white/80 text-xs font-medium">{stat.label}</p>
              {stat.id !== 'economizado' && (
                <ExplanationModal 
                  {...stat.explanation}
                  triggerClassName="text-white/60 hover:text-white"
                />
              )}
            </div>
            
            {stat.showBadge && (
              <Badge variant="secondary" className="bg-yellow-400/80 text-yellow-900 text-xs mt-1 border-0 px-2 py-0 animate-bounce">
                🏆
              </Badge>
            )}
            
            {stat.isCalculating && (
              <div className="absolute inset-0 bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <div className="text-xs text-green-200 animate-pulse font-medium">
                  Atualizando...
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
});

export default EconomiaStats;
