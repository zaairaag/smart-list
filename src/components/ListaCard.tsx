
import { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Star, MoreVertical, Edit3, Copy, Trash2, Share, ShoppingBag, Calendar, DollarSign, Package, TrendingDown } from 'lucide-react';
import { formatPrice, formatRelativeDate } from '@/utils';
import { ListaCompras } from '@/services/listaService';

interface ListaCardProps {
  lista: ListaCompras;
  isListaDoDia: boolean;
  economia: number;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onShare: () => void;
}

const ListaCard = memo(({ 
  lista, 
  isListaDoDia, 
  economia,
  onEdit,
  onDuplicate,
  onDelete,
  onShare
}: ListaCardProps) => {
  const totalItens = lista.itens?.length || 0;
  
  // Calcular valores mais precisos
  const valorTotalComDesconto = lista.itens?.reduce((sum, item) => 
    sum + ((item.preco_oferta || item.preco_estimado || 0) * (item.quantidade || 1)), 0
  ) || 0;
  
  const valorTotalSemDesconto = lista.itens?.reduce((sum, item) => {
    const precoOriginal = item.preco_original || item.preco_pago || item.preco_estimado || 0;
    return sum + (precoOriginal * (item.quantidade || 1));
  }, 0) || 0;
  
  // Calcular percentual de desconto
  const percentualDesconto = valorTotalSemDesconto > 0 
    ? Math.round(((valorTotalSemDesconto - valorTotalComDesconto) / valorTotalSemDesconto) * 100)
    : 0;

  return (
    <Card className={`group hover:shadow-lg transition-all duration-200 ${isListaDoDia ? 'ring-2 ring-primary/50 bg-primary/5' : ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <CardTitle className="text-lg font-semibold truncate">
                {lista.nome}
              </CardTitle>
              <div className="flex items-center gap-1">
                {isListaDoDia && (
                  <Badge variant="default" className="text-xs">
                    <Star className="h-3 w-3 mr-1" />
                    Hoje
                  </Badge>
                )}
                {percentualDesconto > 0 && (
                  <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                    <TrendingDown className="h-3 w-3 mr-1" />
                    {percentualDesconto}% OFF
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-3 w-3" />
              <span>{formatRelativeDate(new Date(lista.data_criacao))}</span>
              <span>•</span>
              <Package className="h-3 w-3" />
              <span>{totalItens} itens</span>
            </div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}>
                <Edit3 className="h-4 w-4 mr-2" />
                Editar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDuplicate}>
                <Copy className="h-4 w-4 mr-2" />
                Duplicar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDelete} className="text-destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Deletar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Preços Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center justify-center gap-1 mb-1">
              <DollarSign className="h-4 w-4 text-red-600" />
              <span className="text-lg font-semibold text-red-600 line-through">
                {formatPrice(valorTotalSemDesconto)}
              </span>
            </div>
            <p className="text-xs text-red-600 font-medium">Você pagaria</p>
          </div>
          <div className="text-center p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-center gap-1 mb-1">
              <DollarSign className="h-4 w-4 text-green-600" />
              <span className="text-lg font-semibold text-green-600">
                {formatPrice(valorTotalComDesconto)}
              </span>
            </div>
            <p className="text-xs text-green-600 font-medium">Com PromoJUINA</p>
          </div>
        </div>

        {/* Ação Principal */}
        <div className="flex gap-2">
          <Button 
            onClick={onEdit}
            variant="outline" 
            className="flex-1"
          >
            <Edit3 className="h-4 w-4 mr-2" />
            Ver Lista
          </Button>
          <Button 
            onClick={onShare}
            className="flex-1 bg-green-600 hover:bg-green-700"
            disabled={totalItens === 0}
          >
            <Share className="h-4 w-4 mr-2" />
            Compartilhar
          </Button>
        </div>

        {/* Economia Highlight */}
        {economia > 0 && (
          <div className="text-center p-3 bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded-lg">
            <div className="flex items-center justify-center gap-2 mb-1">
              <TrendingDown className="h-4 w-4 text-green-700" />
              <span className="text-green-700 font-bold text-lg">
                {formatPrice(economia)}
              </span>
            </div>
            <p className="text-xs text-green-700 font-medium">
              💰 Economia Total ({percentualDesconto}% de desconto)
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
});

export default ListaCard;
