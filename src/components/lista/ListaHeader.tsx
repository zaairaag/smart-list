
import { ShoppingCart, Calendar, Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatRelativeDate } from '@/utils';
import { ListaCompras } from '@/services/listaService';

interface ListaHeaderProps {
  lista: ListaCompras;
}

export function ListaHeader({ lista }: ListaHeaderProps) {
  return (
    <div className="space-y-4">
      {/* Title Section */}
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-gradient-to-br from-primary/10 to-primary/20">
          <ShoppingCart className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-xl font-semibold text-foreground truncate">
            {lista.nome}
          </h2>
          {lista.descricao && (
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
              {lista.descricao}
            </p>
          )}
        </div>
      </div>

      {/* Info Section */}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>Criada {formatRelativeDate(new Date(lista.data_criacao))}</span>
        </div>
        
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <Package className="h-4 w-4" />
          <span>{lista.itens?.length || 0} itens</span>
        </div>

        {lista.concluida && (
          <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
            ✓ Concluída
          </Badge>
        )}
      </div>
    </div>
  );
}
