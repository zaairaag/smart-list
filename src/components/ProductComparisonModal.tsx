import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { MapPin, Clock, ShoppingCart, Crown, TrendingDown, Package } from 'lucide-react';
import { Oferta } from '@/services/produtoService';
import { formatCurrency } from '@/utils/formatters';
import { getOfertaExpirationInfo } from '@/utils/ofertaUtils';
import { useToast } from '@/hooks/use-toast';
import { useDeviceDetection } from '@/hooks/useDeviceDetection';
import { useIconSize } from '@/hooks/useIconSize';
import { ErrorBoundary } from '@/components/ui/error-boundary';
import { EconomyDetailBreakdown } from './EconomyDetailBreakdown';
import { useCombinedEconomyCalculation } from '@/hooks/useCombinedEconomyCalculation';

interface ProductComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  ofertas: Oferta[];
  onIncluirNaLista: (oferta: Oferta) => void;
}

// Componente interno com error boundary
function ProductComparisonContent({ 
  isOpen, 
  onClose, 
  ofertas, 
  onIncluirNaLista 
}: ProductComparisonModalProps) {
  const { toast } = useToast();
  const { isSamsungS22, isHighDensity, pixelRatio } = useDeviceDetection();
  const { getIconSize, getTouchTargetSize } = useIconSize();
  const combinedEconomyData = useCombinedEconomyCalculation(ofertas);
  
  if (ofertas.length === 0) return null;

  const produto = ofertas[0].produtos;
  const ofertasOrdenadas = ofertas.sort((a, b) => a.preco_oferta - b.preco_oferta);
  const melhorOferta = ofertasOrdenadas[0];
  const piorOferta = ofertasOrdenadas[ofertasOrdenadas.length - 1];

  // Filtrar a melhor oferta da lista inferior
  const ofertasAlternativas = ofertasOrdenadas.filter(oferta => oferta.id !== melhorOferta.id);

  const handleIncluirNaLista = (oferta: Oferta) => {
    const expirationInfo = getOfertaExpirationInfo(oferta.data_fim);
    
    if (expirationInfo.isExpired) {
      toast({
        title: "Que pena, essa promoção já terminou",
        description: "Esta oferta expirou e não pode mais ser adicionada à sua lista.",
        variant: "destructive",
      });
      return;
    }
    
    onIncluirNaLista(oferta);
    onClose();
  };



  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className="
          w-[96vw] max-w-lg
          h-[90vh] max-h-[90vh]
          overflow-hidden
          flex flex-col
          p-0
          gap-0
          mx-2
        "
      >
        {/* Header mais compacto */}
        <DialogHeader className="px-2 sm:px-3 py-2 border-b shrink-0 bg-gradient-to-r from-gray-50 to-white dark:from-gray-900 dark:to-gray-800">
          <DialogTitle className="text-sm sm:text-base font-bold text-gray-900 dark:text-gray-100 line-clamp-2 leading-tight">
            💰 Comparando Produtos Similares
          </DialogTitle>
          <p className="text-[10px] xs:text-xs text-gray-600 dark:text-gray-400">
            {ofertas.length} opções • Escolha a melhor
          </p>
        </DialogHeader>

        {/* Conteúdo principal com scroll otimizado */}
        <div className="flex-1 overflow-y-auto px-2 sm:px-3 py-2 space-y-2">
          {/* Breakdown da economia total - Melhor escolha destacada */}
          {combinedEconomyData && combinedEconomyData.economiaTotal > 0 && (
            <div className="mb-2">
              <EconomyDetailBreakdown 
                melhorOferta={combinedEconomyData.melhorOferta}
                ofertasComparacao={ofertas}
                onAproveitar={handleIncluirNaLista}
                economiaTotal={combinedEconomyData.economiaTotal}
              />
            </div>
          )}

          {/* Lista de ofertas alternativas - Somente se houver mais de uma opção */}
          {ofertasAlternativas.length > 0 && (
            <div className="flex-1">
              <h3 className="text-xs sm:text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5 flex items-center gap-1">
                🔍 <span className="hidden sm:inline">Outras Opções</span>
                <span className="sm:hidden">Outras</span>
                <Badge variant="outline" className="text-[9px] xs:text-[10px] px-1">
                  {ofertasAlternativas.length}
                </Badge>
              </h3>
              
              <div className="space-y-1.5">
                {ofertasAlternativas.map((oferta, index) => {
                  const isPiorPreco = oferta.id === piorOferta.id && ofertas.length > 1;
                  const economiaVsMelhor = oferta.preco_oferta - melhorOferta.preco_oferta;
                  const temPrecoOriginal = oferta.preco_original > oferta.preco_oferta;
                  const expirationInfo = getOfertaExpirationInfo(oferta.data_fim);
                  
                  return (
                    <Card 
                      key={oferta.id} 
                      className="transition-all duration-200 border border-gray-200 hover:border-gray-300 hover:shadow-sm"
                    >
                      <CardContent className="p-2">
                        <div className="flex items-start justify-between gap-2">
                          {/* Informações do produto e supermercado */}
                          <div className="flex-1 min-w-0">
                            {/* Badges no topo - Mais compactas */}
                            <div className="flex items-center gap-0.5 mb-1 flex-wrap">
                              {expirationInfo.isExpired && (
                                <Badge variant="destructive" className="bg-red-600 text-white text-[8px] font-bold px-1 py-0">
                                  🚫 <span className="hidden sm:inline">EXPIRADA</span>
                                </Badge>
                              )}
                              {!expirationInfo.isExpired && isPiorPreco && ofertas.length > 2 && (
                                <Badge variant="destructive" className="text-[8px] px-1 py-0">
                                  <span className="hidden sm:inline">MAIS CARO</span>
                                  <span className="sm:hidden">+$</span>
                                </Badge>
                              )}
                              {temPrecoOriginal && (
                                <Badge className="bg-orange-500 text-white text-[8px] flex items-center gap-0.5 px-1 py-0">
                                  <TrendingDown className="h-2 w-2" />
                                  {oferta.desconto_percentual}%
                                </Badge>
                              )}
                              <Badge variant="secondary" className="text-[8px] px-1 py-0">
                                <span className="hidden sm:inline">ALTERNATIVA</span>
                                <span className="sm:hidden">ALT</span>
                              </Badge>
                            </div>
                            
                            {/* Nome específico do produto */}
                            <div className="flex items-center gap-1 mb-1">
                              <Package className="h-3 w-3 text-gray-500 shrink-0" />
                              <h4 className="font-semibold text-xs text-gray-800 dark:text-gray-200 line-clamp-1">
                                {oferta.produtos.nome}
                              </h4>
                            </div>
                            
                            {/* Nome do supermercado */}
                            <div className="flex items-center gap-1 mb-1">
                              <MapPin className="h-3 w-3 text-blue-500 shrink-0" />
                              <h5 className="font-bold text-xs text-blue-700 dark:text-blue-400 truncate">
                                {oferta.supermercados.nome}
                              </h5>
                            </div>
                            
                            {/* Preços */}
                            <div className="space-y-0.5">
                              {/* Preço original se disponível */}
                              {temPrecoOriginal && (
                                <div className="text-[9px] xs:text-[10px] text-gray-500 dark:text-gray-400">
                                  <span className="line-through">
                                    <span className="hidden sm:inline">De </span>
                                    {formatCurrency(oferta.preco_original)}
                                  </span>
                                </div>
                              )}
                              
                              {/* Preço atual */}
                              <div className="text-sm sm:text-base font-black text-gray-900 dark:text-gray-100">
                                {formatCurrency(oferta.preco_oferta)}
                              </div>
                              
                              {/* Informação comparativa */}
                              <div className="text-[8px] xs:text-[9px] text-red-600">
                                +{formatCurrency(economiaVsMelhor)} 
                                <span className="hidden sm:inline"> mais caro que a melhor opção</span>
                                <span className="sm:hidden"> mais caro</span>
                              </div>
                            </div>
                            
                            {/* Validade */}
                            {oferta.data_fim && (
                              <div className={`flex items-center gap-1 text-[8px] xs:text-[9px] mt-1 ${
                                expirationInfo.isExpired ? 'text-red-600' : 'text-orange-600'
                              }`}>
                                <Clock className="h-2 w-2 shrink-0" />
                                <span className="truncate">
                                  {expirationInfo.isExpired ? 'Expirou ' : 'Válido até '}
                                  {new Date(oferta.data_fim).toLocaleDateString('pt-BR', { 
                                    day: '2-digit', 
                                    month: '2-digit' 
                                  })}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Botão de ação - Mais compacto e responsivo */}
                          <div className="shrink-0">
                            <Button
                              size="sm"
                              disabled={expirationInfo.isExpired}
                              onClick={() => handleIncluirNaLista(oferta)}
                              className={`
                                whitespace-nowrap font-bold text-[9px] xs:text-[10px] sm:text-xs
                                min-h-[32px] min-w-[50px] px-2 py-1
                                ${expirationInfo.isExpired
                                  ? 'bg-gray-400 text-gray-600 cursor-not-allowed hover:bg-gray-400'
                                  : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white'
                                }
                              `}
                            >
                              {expirationInfo.isExpired ? (
                                <>
                                  🚫 <span className="hidden sm:inline">Exp</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingCart className="h-3 w-3 mr-0.5" />
                                  <span className="hidden sm:inline">Add</span>
                                  <span className="sm:hidden">+</span>
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mensagem quando há apenas uma opção */}
          {ofertasAlternativas.length === 0 && (
            <div className="text-center py-4">
              <div className="text-green-600 mb-2">
                <Crown className="h-6 w-6 mx-auto mb-1" />
              </div>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1">
                🎯 Única opção disponível
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Esta é a melhor e única opção encontrada para este produto.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Componente principal com Error Boundary
export function ProductComparisonModal(props: ProductComparisonModalProps) {
  return (
    <ErrorBoundary
      fallback={
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 p-6 rounded-lg max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Erro na Comparação</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Ocorreu um problema ao carregar a comparação de produtos. Isso pode acontecer em alguns dispositivos Samsung.
            </p>
            <Button onClick={props.onClose} className="w-full">
              Fechar
            </Button>
          </div>
        </div>
      }
      onError={(error) => {
        console.error('Erro no ProductComparisonModal:', error);
      }}
    >
      <ProductComparisonContent {...props} />
    </ErrorBoundary>
  );
}
