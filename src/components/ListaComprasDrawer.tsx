import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingBag, Plus, Minus, Trash2, Navigation, MapPin, ExternalLink } from "lucide-react";
import { useListaCompras } from "@/hooks/useListaCompras";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState, useEffect } from "react";
import { toast } from "@/hooks/use-toast";
import { rotaService, RotaOtimizada } from "@/services/rotaService";
import { Separator } from "@/components/ui/separator";
import { logger } from "@/utils/logger";
import { gerarMensagemWhatsAppCompleta, enviarWhatsApp } from '@/utils/whatsappUtils';

export default function ListaComprasDrawer() {
  const { itens, total, totalItens, atualizarQuantidade, removerItem, nomeListaDoDia } = useListaCompras();
  const [rotaOtimizada, setRotaOtimizada] = useState<RotaOtimizada | null>(null);
  const [podeGerarRota, setPodeGerarRota] = useState(false);
  const [carregandoRota, setCarregandoRota] = useState(false);

  // Verificar se pode gerar rota sempre que itens mudarem
  useEffect(() => {
    const verificarRota = async () => {
      if (itens.length === 0) {
        setPodeGerarRota(false);
        return;
      }
      
      logger.info('=== VERIFICAÇÃO DE ROTA NO DRAWER ===');
      logger.info('Itens na lista:', {
        total: itens.length,
        comSupermercado: itens.filter(i => i.supermercado && i.supermercado.trim()).length,
        supermercados: [...new Set(itens.map(i => i.supermercado).filter(Boolean))]
      });
      
      const pode = await rotaService.podeGerarRota(itens);
      setPodeGerarRota(pode);
      
      logger.info('Resultado final no drawer:', { podeGerarRota: pode });
    };
    
    verificarRota();
  }, [itens]);

  const handleCompartilharWhatsApp = () => {
    const produtosFormatados = itens.map(item => ({
      nome: item.nome,
      preco: item.preco,
      precoOriginal: item.precoOriginal,
      quantidade: item.quantidade,
      categoria: item.categoria,
      supermercado: item.supermercado || ''
    }));

    const listaFormatada = {
      nome: nomeListaDoDia,
      data: new Date().toISOString(),
      produtos: produtosFormatados
    };

    const mensagem = gerarMensagemWhatsAppCompleta(listaFormatada);
    enviarWhatsApp(mensagem);
  };

  const handleGerarRota = async () => {
    try {
      setCarregandoRota(true);
      logger.info('Gerando rota no drawer');
      
      const rota = await rotaService.gerarRotaOtimizada(itens);
      
      if (!rota) {
        toast({
          title: "Não foi possível gerar a rota",
          description: "Verifique se os supermercados possuem coordenadas cadastradas.",
          variant: "destructive"
        });
        return;
      }
      
      setRotaOtimizada(rota);
      logger.info('Rota gerada com sucesso', { supermercados: rota.totalSupermercados });
      
    } catch (error) {
      logger.error('Erro ao gerar rota no drawer', error);
      toast({
        title: "Erro ao gerar rota",
        description: "Tente novamente em alguns instantes.",
        variant: "destructive"
      });
    } finally {
      setCarregandoRota(false);
    }
  };

  const abrirGoogleMaps = () => {
    if (rotaOtimizada?.googleMapsUrl) {
      window.open(rotaOtimizada.googleMapsUrl, '_blank');
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="relative bg-green-500 hover:bg-green-600 text-white border-green-500 hover:border-green-600"
        >
          <ShoppingBag className="h-4 w-4 mr-1" />
          Lista
          {totalItens > 0 && (
            <Badge 
              variant="secondary" 
              className="ml-2 px-1 py-0 text-xs bg-white text-green-700"
            >
              {totalItens}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[400px] sm:w-[540px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            {nomeListaDoDia}
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 py-6 space-y-4">
          {itens.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ShoppingBag className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Sua lista está vazia</p>
              <p className="text-sm">Adicione produtos das ofertas para começar</p>
            </div>
          ) : (
            <>
              {/* Debug info */}
              <div className="bg-muted/30 p-2 rounded text-xs">
                <p>🔍 Debug: {itens.length} itens, {itens.filter(i => i.supermercado).length} com supermercado</p>
                <p>Supermercados: {[...new Set(itens.map(i => i.supermercado).filter(Boolean))].join(', ')}</p>
                <p>Pode gerar rota: {podeGerarRota ? '✅' : '❌'}</p>
              </div>

              {/* Lista de itens */}
              {itens.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <h4 className="font-medium">{item.nome}</h4>
                    <p className="text-sm text-muted-foreground">{item.supermercado || 'Sem supermercado'}</p>
                    <p className="text-sm font-medium">
                      R$ {item.preco.toFixed(2)} × {item.quantidade} = R$ {(item.preco * item.quantidade).toFixed(2)}
                    </p>
                    {item.precoOriginal && item.precoOriginal > item.preco && (
                      <p className="text-xs text-green-600">
                        Economia: R$ {((item.precoOriginal - item.preco) * item.quantidade).toFixed(2)}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => atualizarQuantidade(item.id, item.quantidade - 1)}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center text-sm">{item.quantidade}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => atualizarQuantidade(item.id, item.quantidade + 1)}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removerItem(item.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}

              <div className="border-t pt-4 mt-4">
                <div className="flex justify-between text-lg font-semibold mb-4">
                  <span>Total:</span>
                  <span>R$ {total.toFixed(2)}</span>
                </div>
                
                <div className="space-y-3">
                  {/* Compartilhar no WhatsApp */}
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={handleCompartilharWhatsApp}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Compartilhar no WhatsApp
                  </Button>

                  {/* Botão Ver Rota */}
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={handleGerarRota}
                        disabled={carregandoRota}
                      >
                        <Navigation className="h-4 w-4 mr-2" />
                        {carregandoRota ? "Gerando Rota..." : "Ver Rota"}
                        <Badge variant={podeGerarRota ? "default" : "secondary"} className="ml-2 text-xs">
                          {podeGerarRota ? "OK" : "Debug"}
                        </Badge>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <MapPin className="h-5 w-5" />
                          Rota Otimizada
                        </DialogTitle>
                      </DialogHeader>
                      
                      {rotaOtimizada ? (
                        <div className="space-y-4">
                          <div className="bg-muted/50 p-4 rounded-lg">
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">Resumo da Rota</span>
                              <Badge variant="secondary">
                                {rotaOtimizada.totalSupermercados} supermercado(s)
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Total: R$ {rotaOtimizada.valorTotalRota.toFixed(2)}
                            </p>
                          </div>

                          <div className="space-y-3">
                            {rotaOtimizada.supermercados.map((supermercado, index) => (
                              <div key={supermercado.id} className="border rounded-lg p-3">
                                <div className="flex items-start justify-between mb-2">
                                  <div>
                                    <h4 className="font-medium flex items-center gap-2">
                                      <Badge variant="outline" className="text-xs">
                                        {index + 1}
                                      </Badge>
                                      {supermercado.nome}
                                    </h4>
                                    {supermercado.endereco && (
                                      <p className="text-xs text-muted-foreground">
                                        {supermercado.endereco}
                                      </p>
                                    )}
                                  </div>
                                  <div className="text-right">
                                    <p className="text-sm font-medium">
                                      R$ {supermercado.valorTotal.toFixed(2)}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      {supermercado.totalItens} item(s)
                                    </p>
                                  </div>
                                </div>
                                
                                <div className="space-y-1">
                                  {supermercado.produtos.map((produto, i) => (
                                    <div key={i} className="flex justify-between text-xs">
                                      <span>{produto.nome} ({produto.quantidade}x)</span>
                                      <span>R$ {(produto.preco * produto.quantidade).toFixed(2)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>

                          <Separator />
                          
                          <Button 
                            onClick={abrirGoogleMaps}
                            className="w-full bg-blue-500 hover:bg-blue-600"
                          >
                            <Navigation className="h-4 w-4 mr-2" />
                            Abrir Rota no Google Maps
                          </Button>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <Navigation className="h-12 w-12 mx-auto mb-3 opacity-50" />
                          <p>Não foi possível gerar a rota</p>
                          <p className="text-sm">Verifique se os supermercados possuem coordenadas cadastradas</p>
                          <div className="mt-4 text-xs bg-muted/30 p-2 rounded">
                            <p>Debug: Verificar console para mais detalhes</p>
                          </div>
                        </div>
                      )}
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
