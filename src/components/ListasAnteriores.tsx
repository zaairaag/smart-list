import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronDown, ChevronUp, ShoppingBag } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { listaService, ListaCompras } from '@/services/listaService';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { getServiceData, getServiceDataOrNull } from '@/utils/serviceHelpers';
import { calculateTotalEconomyFromService } from '@/services/economyService';
import { toast } from '@/hooks/use-toast';
import { logger } from '@/utils/logger';
import { usePagination } from '@/hooks/usePagination';
import ListaCard from './ListaCard';
import ListaFilters from './ListaFilters';
import ListaPagination from './ListaPagination';
import { gerarMensagemWhatsAppCompleta, enviarWhatsApp } from '@/utils/whatsappUtils';

interface ListasAnterioresProps {
  onEdit: (listaId: string) => void;
}

export default function ListasAnteriores({ onEdit }: ListasAnterioresProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [listas, setListas] = useState<ListaCompras[]>([]);
  const [totalListas, setTotalListas] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const { user } = useSupabaseAuth();

  // Estados para filtros (mantém a mesma funcionalidade)
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'data' | 'nome' | 'economia'>('data');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showConcluidas, setShowConcluidas] = useState(false);

  const calcularEconomia = useCallback((lista: ListaCompras) => {
    if (lista.concluida && lista.total_economia) {
      return lista.total_economia;
    }
    return calculateTotalEconomyFromService(lista.itens || []);
  }, []);

  // Filtrar e ordenar listas (mesma lógica da página original)
  const listasFiltradas = useMemo(() => {
    let filtered = listas.filter(lista => {
      if (!showConcluidas && lista.concluida) return false;
      
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        return lista.nome.toLowerCase().includes(searchLower) ||
               lista.descricao?.toLowerCase().includes(searchLower) ||
               lista.itens?.some(item => 
                 item.nome_produto.toLowerCase().includes(searchLower)
               );
      }
      
      return true;
    });

    filtered.sort((a, b) => {
      let comparison = 0;
      
      switch (sortBy) {
        case 'nome':
          comparison = a.nome.localeCompare(b.nome);
          break;
        case 'economia':
          comparison = calcularEconomia(a) - calcularEconomia(b);
          break;
        case 'data':
        default:
          comparison = new Date(a.data_criacao).getTime() - new Date(b.data_criacao).getTime();
          break;
      }
      
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    return filtered;
  }, [listas, searchTerm, sortBy, sortOrder, showConcluidas, calcularEconomia]);

  // Paginação (mesma lógica da página original)
  const {
    currentPage,
    totalPages,
    paginatedData,
    goToPage,
    nextPage,
    prevPage,
    reset: resetPagination
  } = usePagination({
    data: listasFiltradas,
    itemsPerPage: 6
  });

  // Reset pagination when filters change
  useEffect(() => {
    resetPagination();
  }, [searchTerm, sortBy, sortOrder, showConcluidas, resetPagination]);

  // Carregar total de listas ao abrir
  useEffect(() => {
    if (!user) return;

    const carregarTotal = async () => {
      try {
        const result = await listaService.contarListasAnteriores();
        const total = getServiceData(result, 0);
        setTotalListas(total);
      } catch (error) {
        logger.error('Erro ao carregar total de listas anteriores', error);
      }
    };

    carregarTotal();
  }, [user]);

  // Carregar listas quando abrir pela primeira vez
  useEffect(() => {
    if (!isOpen || hasLoaded || !user) return;

    let isActive = true;

    const carregarListas = async () => {
      try {
        setIsLoading(true);
        logger.debug('Carregando listas anteriores');

        // Carregar uma quantidade maior para permitir filtros locais
        const listasResult = await listaService.buscarListasAnteriores(0, 50);
        const listasCarregadas = getServiceData(listasResult, []);
        
        if (isActive) {
          setListas(listasCarregadas);
          setHasLoaded(true);
          logger.debug('Listas anteriores carregadas', { total: listasCarregadas.length });
        }
      } catch (error: any) {
        logger.error('Erro ao carregar listas anteriores', error);
        if (isActive) {
          toast({
            title: "Erro ao carregar listas",
            description: "Não foi possível carregar suas listas anteriores. Tente novamente.",
            variant: "destructive"
          });
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    carregarListas();

    return () => {
      isActive = false;
    };
  }, [isOpen, hasLoaded, user]);

  const deletarLista = async (id: string) => {
    try {
      await listaService.deletarLista(id);
      setListas(listas.filter(lista => lista.id !== id));
      setTotalListas(prev => prev - 1);
      toast({
        title: "Lista removida",
        description: "A lista foi removida com sucesso.",
      });
    } catch (error) {
      logger.error('Erro ao deletar lista:', error);
      toast({
        title: "Erro ao deletar",
        description: "Não foi possível deletar a lista. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const duplicarLista = async (lista: ListaCompras) => {
    if (!user) return;

    try {
      const listaDuplicadaResult = await listaService.criarLista({
        nome: `${lista.nome} (Cópia)`,
        descricao: lista.descricao,
        concluida: false,
        compartilhada: false
      });

      const listaDuplicada = getServiceDataOrNull(listaDuplicadaResult);
      if (listaDuplicada) {
        for (const item of lista.itens || []) {
          await listaService.adicionarItem(listaDuplicada.id, {
            nome_produto: item.nome_produto,
            categoria: item.categoria,
            quantidade: item.quantidade,
            unidade: item.unidade,
            preco_estimado: item.preco_estimado,
            comprado: false,
            supermercado: item.supermercado,
            observacoes: item.observacoes
          });
        }

        toast({
          title: "Lista duplicada!",
          description: `A lista "${listaDuplicada.nome}" foi criada com sucesso.`,
        });
      }
    } catch (error) {
      logger.error('Erro ao duplicar lista:', error);
      toast({
        title: "Erro ao duplicar",
        description: "Não foi possível duplicar a lista. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const enviarWhatsAppLista = (lista: ListaCompras) => {
    const produtosFormatados = lista.itens?.map(item => ({
      nome: item.nome_produto,
      preco: item.preco_oferta || item.preco_estimado || 0,
      precoOriginal: item.preco_original || item.preco_pago || undefined,
      quantidade: item.quantidade || 1,
      categoria: item.categoria || 'Outros',
      supermercado: item.supermercado || ''
    })) || [];

    const listaFormatada = {
      nome: lista.nome,
      data: lista.data_criacao,
      produtos: produtosFormatados
    };

    const mensagem = gerarMensagemWhatsAppCompleta(listaFormatada);
    enviarWhatsApp(mensagem);
  };

  if (totalListas === 0) {
    return null;
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button 
          variant="outline" 
          className="w-full flex items-center justify-between p-4 h-auto"
        >
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            <span className="text-lg font-semibold">
              Listas Anteriores ({totalListas} listas)
            </span>
          </div>
          {isOpen ? (
            <ChevronUp className="h-5 w-5" />
          ) : (
            <ChevronDown className="h-5 w-5" />
          )}
        </Button>
      </CollapsibleTrigger>
      
      <CollapsibleContent className="space-y-6 mt-6">
        {/* Filtros (mesmos da página original) */}
        <ListaFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          sortBy={sortBy}
          onSortChange={setSortBy}
          sortOrder={sortOrder}
          onSortOrderChange={setSortOrder}
          showConcluidas={showConcluidas}
          onShowConcluidasChange={setShowConcluidas}
          totalResults={listasFiltradas.length}
        />

        {/* Conteúdo */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Card key={index}>
                <div className="p-6 space-y-4">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <div className="grid grid-cols-2 gap-4">
                    <Skeleton className="h-16" />
                    <Skeleton className="h-16" />
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 flex-1" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : listasFiltradas.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ShoppingBag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchTerm ? 'Nenhuma lista encontrada' : 'Nenhuma lista anterior'}
              </h3>
              <p className="text-muted-foreground">
                {searchTerm 
                  ? 'Tente ajustar os filtros ou termos de busca' 
                  : 'Suas listas anteriores aparecerão aqui conforme você criar novas listas'
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Grid de Listas (mesmo da página original) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedData.map((lista) => (
                <ListaCard
                  key={lista.id}
                  lista={lista}
                  isListaDoDia={false}
                  economia={calcularEconomia(lista)}
                  onEdit={() => onEdit(lista.id)}
                  onDuplicate={() => duplicarLista(lista)}
                  onDelete={() => deletarLista(lista.id)}
                  onShare={() => enviarWhatsAppLista(lista)}
                />
              ))}
            </div>

            {/* Paginação (mesma da página original) */}
            <ListaPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={goToPage}
              itemsPerPage={6}
              totalItems={listasFiltradas.length}
            />
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}