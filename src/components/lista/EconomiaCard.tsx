
import { DollarSign, TrendingUp, Percent } from 'lucide-react';
import { formatPrice } from '@/utils';

interface EconomiaCardProps {
  economia: number;
  totalItens?: number;
}

export function EconomiaCard({ economia, totalItens = 0 }: EconomiaCardProps) {
  const economiaPercentual = totalItens > 0 ? Math.round((economia / (economia + 100)) * 100) : 0;

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100 p-6">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-4 right-4 w-20 h-20 rounded-full bg-green-500" />
        <div className="absolute bottom-4 left-4 w-16 h-16 rounded-full bg-emerald-500" />
      </div>

      {/* Content */}
      <div className="relative space-y-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-green-500/10">
            <DollarSign className="h-5 w-5 text-green-600" />
          </div>
          <h3 className="font-medium text-green-800">Economia Total</h3>
        </div>

        <div className="space-y-2">
          <div className="text-3xl font-bold text-green-700">
            {formatPrice(economia)}
          </div>
          
          {economia > 0 && (
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1 text-green-600">
                <TrendingUp className="h-4 w-4" />
                <span className="font-medium">Economizando!</span>
              </div>
              
              <div className="flex items-center gap-1 text-green-600">
                <Percent className="h-4 w-4" />
                <span>~{economiaPercentual}% de desconto</span>
              </div>
            </div>
          )}
        </div>

        {economia === 0 && (
          <p className="text-sm text-green-600">
            Adicione produtos com ofertas para ver sua economia! 💰
          </p>
        )}
      </div>
    </div>
  );
}
