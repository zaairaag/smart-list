
import { useState } from 'react';
import ListaDetalhesModal from '@/components/ListaDetalhesModal';
import ListaDoDia from '@/components/ListaDoDia';
import ListasAnteriores from '@/components/ListasAnteriores';
import { Separator } from '@/components/ui/separator';

export default function ListasPage() {
  const [detalhesModal, setDetalhesModal] = useState<{ isOpen: boolean; listaId: string }>({ isOpen: false, listaId: '' });

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-secondary/10 p-4 space-y-8 pb-20">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl font-bold">Minhas Listas</h1>
        <p className="text-muted-foreground">
          Gerencie suas listas de compras e acompanhe suas economias
        </p>
      </div>

      {/* Lista do Dia - SEMPRE EM DESTAQUE */}
      <div className="space-y-4">
        <ListaDoDia
          onEdit={(listaId) => setDetalhesModal({ isOpen: true, listaId })}
        />
      </div>

      {/* Separador visual */}
      <div className="flex items-center gap-4">
        <Separator className="flex-1" />
        <span className="text-sm text-muted-foreground font-medium px-2">
          Listas Anteriores
        </span>
        <Separator className="flex-1" />
      </div>

      {/* Listas Anteriores */}
      <div className="space-y-4">
        <ListasAnteriores
          onEdit={(listaId) => setDetalhesModal({ isOpen: true, listaId })}
        />
      </div>

      {/* Modal de Detalhes */}
      <ListaDetalhesModal
        isOpen={detalhesModal.isOpen}
        onClose={() => setDetalhesModal({ isOpen: false, listaId: '' })}
        listaId={detalhesModal.listaId}
      />
    </div>
  );
}
