
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Plus, Minus, Trash2, Tag, ShoppingBasket } from 'lucide-react';
import { formatPrice } from '@/utils';
import { ItemLista } from '@/services/listaService';
import { calculateItemEconomyFromService } from '@/services/economyService';

interface ItemCardProps {
  item: ItemLista;
  onQuantidadeChange: (quantidade: number) => void;
  onRemover: () => void;
}

export function ItemCard({ item, onQuantidadeChange, onRemover }: ItemCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const precoTotal = (item.preco_estimado || 0) * (item.quantidade || 1);
  const economyResult = calculateItemEconomyFromService(item);

  const handleQuantidadeChange = async (novaQuantidade: number) => {
    setIsLoading(true);
    try {
      await onQuantidadeChange(novaQuantidade);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="group relative bg-card rounded-xl border border-border p-4 transition-all duration-200 hover:shadow-md hover:border-primary/20">
      {/* Main Content */}
      <div className="space-y-3">
        {/* Header with product name and category */}
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h4 className="font-medium text-foreground line-clamp-2 flex-1">
              {item.nome_produto}
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={onRemover}
              className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
              disabled={isLoading}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm">
            <div className="flex items-center gap-1 text-muted-foreground">
              <ShoppingBasket className="h-3 w-3" />
              <span>{item.unidade || 'un'}</span>
            </div>
            
            {item.categoria && (
              <Badge variant="outline" className="text-xs flex items-center gap-1">
                <Tag className="h-3 w-3" />
                {item.categoria}
              </Badge>
            )}

            {item.supermercado && (
              <Badge variant="secondary" className="text-xs">
                {item.supermercado}
              </Badge>
            )}
          </div>
        </div>

        {/* Economy Section */}
        {economyResult.hasEconomy && (
          <div className="px-3 py-2 rounded-lg bg-green-50 border border-green-100">
            <div className="flex items-center gap-1.5 text-green-700">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-sm font-medium">
                Economia: {formatPrice(economyResult.amount)}
              </span>
            </div>
          </div>
        )}

        {/* Observations */}
        {item.observacoes && (
          <div className="px-3 py-2 rounded-lg bg-muted/50 border-l-2 border-primary/30">
            <p className="text-sm text-muted-foreground italic">
              {item.observacoes}
            </p>
          </div>
        )}

        {/* Bottom Section: Quantity Controls and Price */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          {/* Quantity Controls */}
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-input bg-background">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleQuantidadeChange((item.quantidade || 1) - 1)}
                disabled={isLoading || (item.quantidade || 1) <= 1}
                className="h-8 w-8 p-0 hover:bg-muted rounded-l-lg rounded-r-none"
              >
                <Minus className="h-3 w-3" />
              </Button>
              
              <div className="flex items-center justify-center min-w-[3rem] px-2 py-1 text-sm font-medium bg-background">
                {isLoading ? (
                  <div className="w-4 h-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                ) : (
                  item.quantidade || 1
                )}
              </div>
              
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleQuantidadeChange((item.quantidade || 1) + 1)}
                disabled={isLoading}
                className="h-8 w-8 p-0 hover:bg-muted rounded-r-lg rounded-l-none"
              >
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Price */}
          <div className="text-right">
            <div className="text-lg font-semibold text-foreground">
              {formatPrice(precoTotal)}
            </div>
            {(item.quantidade || 1) > 1 && (
              <div className="text-xs text-muted-foreground">
                {formatPrice(item.preco_estimado || 0)} / un
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
