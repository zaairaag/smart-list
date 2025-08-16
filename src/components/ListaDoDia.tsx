
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ShoppingBag, Plus, Calendar, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { listaService, ListaCompras } from '@/services/listaService';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { getServiceDataOrNull } from '@/utils/serviceHelpers';
import { calculateTotalEconomyFromService } from '@/services/economyService';
import { toast } from '@/hooks/use-toast';
import { logger } from '@/utils/logger';
import ListaCard from './ListaCard';
import { gerarMensagemWhatsAppCompleta, enviarWhatsApp } from '@/utils/whatsappUtils';

interface ListaDoDiaProps {
  onEdit: (listaId: string) => void;
}

export default function ListaDoDia({ onEdit }: ListaDoDiaProps) {
  const [listaDoDia, setListaDoDia] = useState<ListaCompras | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useSupabaseAuth();

  const calcularEconomia = useCallback((lista: ListaCompras) => {
    if (lista.concluida && lista.total_economia) {
      return lista.total_economia;
    }
    return calculateTotalEconomyFromService(lista.itens || []);
  }, []);

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      setListaDoDia(null);
      return;
    }

    let isActive = true;

    const carregarListaDoDia = async () => {
      try {
        setIsLoading(true);
        logger.debug('📋 Carregando lista do dia para destaque');

        const result = await listaService.buscarListaDoDia();
        const lista = getServiceDataOrNull(result);
        
        if (isActive) {
          setListaDoDia(lista);
          logger.debug('✅ Lista do dia carregada para destaque', { 
            lista: lista?.nome,
            temItens: (lista?.itens?.length || 0) > 0
          });
        }
      } catch (error: any) {
        logger.error('❌ Erro ao carregar lista do dia', error);
        if (isActive) {
          toast({
            title: "Erro ao carregar lista do dia",
            description: "Não foi possível carregar sua lista. Tente novamente.",
            variant: "destructive"
          });
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    carregarListaDoDia();

    return () => {
      isActive = false;
    };
  }, [user]);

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

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Calendar className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">Lista de Hoje</h2>
          <Badge variant="outline" className="bg-primary/10">
            <Star className="h-3 w-3 mr-1" />
            Destaque
          </Badge>
        </div>
        <Card className="border-2 border-primary/20 shadow-lg">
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
      </div>
    );
  }

  if (!listaDoDia) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Calendar className="h-5 w-5 text-primary" />
          <h2 className="text-xl font-semibold">Lista de Hoje</h2>
          <Badge variant="outline" className="bg-primary/10">
            <Star className="h-3 w-3 mr-1" />
            Destaque
          </Badge>
        </div>
        <Card className="border-2 border-primary/20 shadow-lg">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-lg">Nenhuma lista criada hoje</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="py-8 text-center">
            <div className="space-y-4">
              <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
                <Plus className="h-8 w-8 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">
                  Comece sua lista de hoje
                </h3>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Sua lista do dia é criada automaticamente quando você adiciona produtos na página inicial. 
                  Comece adicionando suas primeiras ofertas!
                </p>
              </div>
              <Button onClick={() => window.location.href = '/'} className="gap-2 mt-4">
                <Plus className="h-4 w-4" />
                Adicionar Produtos
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Calendar className="h-5 w-5 text-primary" />
        <h2 className="text-xl font-semibold">Lista de Hoje</h2>
        <Badge variant="default" className="bg-gradient-to-r from-primary to-primary/80 shadow-sm">
          <Star className="h-3 w-3 mr-1" />
          Ativa
        </Badge>
        {(listaDoDia.itens?.length || 0) > 0 && (
          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
            {listaDoDia.itens?.length} {(listaDoDia.itens?.length || 0) === 1 ? 'item' : 'itens'}
          </Badge>
        )}
      </div>
      
      <div className="relative">
        {/* Indicador visual de destaque */}
        <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-primary/10 rounded-lg blur opacity-75"></div>
        
        <div className="relative">
          <ListaCard
            lista={listaDoDia}
            isListaDoDia={true}
            economia={calcularEconomia(listaDoDia)}
            onEdit={() => onEdit(listaDoDia.id)}
            onDuplicate={() => duplicarLista(listaDoDia)}
            onDelete={() => {
              toast({
                title: "Não é possível deletar",
                description: "A lista de hoje não pode ser deletada.",
                variant: "destructive"
              });
            }}
            onShare={() => enviarWhatsAppLista(listaDoDia)}
          />
        </div>
      </div>
    </div>
  );
}
