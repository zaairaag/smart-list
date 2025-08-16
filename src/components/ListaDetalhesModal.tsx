
import { useState, useEffect } from 'react';
import { getServiceDataOrNull } from '@/utils/serviceHelpers';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { listaService, ListaCompras } from '@/services/listaService';
import { toast } from '@/hooks/use-toast';
import { calculateTotalEconomyFromService } from '@/services/economyService';

// Import new components
import { ListaHeader } from '@/components/lista/ListaHeader';
import { EconomiaCard } from '@/components/lista/EconomiaCard';
import { ItemCard } from '@/components/lista/ItemCard';
import { ListaModalSkeleton } from '@/components/lista/LoadingSkeleton';
import { EmptyState } from '@/components/lista/EmptyState';

interface ListaDetalhesModalProps {
  isOpen: boolean;
  onClose: () => void;
  listaId: string;
}

export default function ListaDetalhesModal({ isOpen, onClose, listaId }: ListaDetalhesModalProps) {
  const [lista, setLista] = useState<ListaCompras | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && listaId) {
      carregarDetalhes();
    }
  }, [isOpen, listaId]);

  const carregarDetalhes = async () => {
    try {
      setIsLoading(true);
      const listaResult = await listaService.buscarLista(listaId);
      setLista(getServiceDataOrNull(listaResult));
    } catch (error) {
      toast({
        title: "Erro ao carregar detalhes",
        description: "Não foi possível carregar os detalhes da lista.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const atualizarQuantidade = async (itemId: string, novaQuantidade: number) => {
    if (novaQuantidade <= 0) {
      await removerItem(itemId);
      return;
    }

    try {
      await listaService.atualizarItem(itemId, { quantidade: novaQuantidade });
      await carregarDetalhes();
      toast({
        title: "Quantidade atualizada",
        description: "A quantidade do item foi atualizada com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Erro ao atualizar quantidade",
        description: "Não foi possível atualizar a quantidade do item.",
        variant: "destructive"
      });
    }
  };

  const removerItem = async (itemId: string) => {
    try {
      await listaService.removerItem(itemId);
      await carregarDetalhes();
      toast({
        title: "Item removido",
        description: "O item foi removido da lista.",
      });
    } catch (error) {
      toast({
        title: "Erro ao remover item",
        description: "Não foi possível remover o item.",
        variant: "destructive"
      });
    }
  };

  const calcularEconomia = () => {
    if (!lista?.itens) return 0;
    return calculateTotalEconomyFromService(lista.itens);
  };

  if (!lista && !isLoading) return null;

  const economia = calcularEconomia();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="pb-4">
          <DialogTitle className="sr-only">
            Detalhes da Lista
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex-1 overflow-y-auto">
            <ListaModalSkeleton />
          </div>
        ) : lista ? (
          <div className="flex-1 overflow-y-auto space-y-6">
            {/* Header Section */}
            <ListaHeader lista={lista} />

            {/* Economy Section */}
            <EconomiaCard 
              economia={economia} 
              totalItens={lista.itens?.length || 0} 
            />

            <Separator />

            {/* Items Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">
                  Itens da Lista
                </h3>
                {lista.itens && lista.itens.length > 0 && (
                  <div className="text-sm text-muted-foreground">
                    {lista.itens.length} item{lista.itens.length !== 1 ? 's' : ''}
                  </div>
                )}
              </div>
              
              {lista.itens && lista.itens.length > 0 ? (
                <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
                  {lista.itens.map((item) => (
                    <ItemCard 
                      key={item.id} 
                      item={item}
                      onQuantidadeChange={(quantidade) => atualizarQuantidade(item.id, quantidade)}
                      onRemover={() => removerItem(item.id)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState />
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-center gap-3 pt-6 border-t border-border/50">
              <Button variant="outline" onClick={onClose}>
                Fechar
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
