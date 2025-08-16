
import { Package, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  onAddItem?: () => void;
}

export function EmptyState({ onAddItem }: EmptyStateProps) {
  return (
    <div className="text-center py-12 px-4">
      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-muted/50 mb-6">
        <Package className="h-10 w-10 text-muted-foreground" />
      </div>
      
      <div className="space-y-3 max-w-sm mx-auto">
        <h3 className="text-lg font-medium text-foreground">
          Lista vazia
        </h3>
        <p className="text-muted-foreground">
          Esta lista não possui itens ainda. Adicione produtos para começar a economizar!
        </p>
        
        {onAddItem && (
          <Button 
            onClick={onAddItem}
            className="mt-4 gap-2"
          >
            <Plus className="h-4 w-4" />
            Adicionar primeiro item
          </Button>
        )}
      </div>
    </div>
  );
}
