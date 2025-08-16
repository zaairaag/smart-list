import React, { useState, useEffect, memo, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ShoppingCart, TrendingDown, Clock, BarChart3, Heart, Star, Users, Package, MapPin } from "lucide-react";
import { Oferta } from "@/services/produtoService";
import ProductComparison from "./ProductComparison";
import { ProductComparisonModal } from "./ProductComparisonModal";
import ProductDropAnimation from "./ProductDropAnimation";
import { formatCurrency, formatDate } from "@/utils/formatters";
import { calculateOfferEconomyInfo, getBadgeStyle, getDiscountGradient } from "@/services/economyService";
import { getOfertaExpirationInfo } from "@/utils/ofertaUtils";
import { useToast } from "@/hooks/use-toast";
import { useIconSize } from "@/hooks/useIconSize";
import { TrialLimitGuard } from "@/components/TrialLimitGuard";
import { TrialResourceType } from "@/types/trial";

interface OfertaCardProps {
  oferta: Oferta;
  onIncluirNaLista: (oferta: Oferta) => void;
  ofertasComparacao?: Oferta[];
  quantidadeSupermercados?: number;
  isFavorito?: boolean;
  onToggleFavorito?: () => void;
  tipoGrupo?: 'produto' | 'similar';
  produtosSimilares?: number;
}

const OfertaCard = memo(function OfertaCard({ 
  oferta, 
  onIncluirNaLista, 
  ofertasComparacao = [],
  quantidadeSupermercados = 1,
  isFavorito = false, 
  onToggleFavorito,
  tipoGrupo = 'produto',
  produtosSimilares = 1
}: OfertaCardProps) {
  const [showComparison, setShowComparison] = React.useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [ofertasParaComparacao, setOfertasParaComparacao] = useState<Oferta[]>(ofertasComparacao);
  const [carregandoSimilares, setCarregandoSimilares] = useState(false);
  const [showDropAnimation, setShowDropAnimation] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);
  const [buttonPosition, setButtonPosition] = useState<{ x: number; y: number } | undefined>();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const temComparacao = ofertasComparacao.length > 1;
  const { toast } = useToast();
  const { getIconSize, isMobile } = useIconSize();

  useEffect(() => {
    if (!oferta.data_fim) return;
    
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, [oferta.data_fim]);

  useEffect(() => {
    setOfertasParaComparacao(ofertasComparacao);
  }, [ofertasComparacao]);

  const expirationInfo = getOfertaExpirationInfo(oferta.data_fim);
  const economyInfo = calculateOfferEconomyInfo(oferta, ofertasComparacao);
  const badgeStyle = getBadgeStyle(economyInfo);
  const gradientStyle = getDiscountGradient(economyInfo);

  const handleIncluirNaLista = () => {
    if (expirationInfo.isExpired) {
      toast({
        title: "Que pena, essa promoção já terminou",
        description: "Esta oferta expirou e não pode mais ser adicionada à sua lista.",
        variant: "destructive",
      });
      return;
    }
    
    // Capturar posição do botão clicado
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setButtonPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2
      });
    }
    
    // Usar timestamp único para garantir que cada animação seja renderizada
    const uniqueKey = Date.now() + Math.random();
    setAnimationKey(uniqueKey);
    setShowDropAnimation(true);
    
    // Add to list
    onIncluirNaLista(oferta);
    
    // Haptic feedback on mobile
    if ('vibrate' in navigator) {
      navigator.vibrate(50);
    }
  };

  const handleAnimationComplete = useCallback(() => {
    // Reset animation state with a longer delay to ensure proper cleanup
    setTimeout(() => {
      setShowDropAnimation(false);
      setButtonPosition(undefined);
      // Force a state change to ensure component re-renders for next animation
      setAnimationKey(0);
    }, 150);
  }, []);

  const handleCompararPrecos = async () => {
    if (tipoGrupo === 'similar' && produtosSimilares > ofertasComparacao.length) {
      setCarregandoSimilares(true);
      try {

        
        const { produtoSimilaridadeService } = await import('@/services/produtoSimilaridadeService');
        const grupoCompleto = await produtoSimilaridadeService.buscarGrupoCompleto(oferta.produto_id);
        
        if (grupoCompleto.data && grupoCompleto.data.length > 0) {
          console.log('📦 Grupo completo de similaridade:', grupoCompleto.data);
          
          const supabase = (await import('@/integrations/supabase/client')).supabase;
          const { data: ofertasCompletas, error } = await supabase
            .from('ofertas')
            .select(`
              *,
              produtos!inner(
                id,
                nome,
                marca,
                categoria,
                unidade,
                permite_comparacao
              ),
              supermercados!inner(
                id,
                nome,
                logo_url
              )
            `)
            .in('produto_id', grupoCompleto.data)
            .eq('ativo', true)
            .eq('produtos.ativo', true)
            .or('data_fim.is.null,data_fim.gt.now()');
          
          console.log('🛒 Ofertas carregadas dos similares:', ofertasCompletas?.length || 0);
          
          if (ofertasCompletas && !error && Array.isArray(ofertasCompletas) && ofertasCompletas.length > 0) {
            setOfertasParaComparacao(ofertasCompletas);
          }
        }
      } catch (error) {
        console.error('❌ Erro ao carregar ofertas similares:', error);
        toast({
          title: "Erro ao carregar similares",
          description: "Não foi possível carregar todas as ofertas similares",
          variant: "destructive"
        });
      } finally {
        setCarregandoSimilares(false);
      }
    }
    
    setShowComparison(true);
  };

  const truncateName = (name: string) => {
    const width = typeof window !== 'undefined' ? window.innerWidth : 400;
    let maxLength;
    
    if (width <= 320) maxLength = 18;      // iPhone SE - mais restritivo
    else if (width <= 375) maxLength = 22; // iPhone padrão
    else if (width <= 414) maxLength = 26; // iPhone Plus
    else if (width <= 768) maxLength = 30; // Tablets pequenos
    else maxLength = 35;                   // Desktop
    
    if (name.length <= maxLength) return name;
    return name.substring(0, maxLength) + '...';
  };

  const temOpcoesComparacao = quantidadeSupermercados > 1 || (tipoGrupo === 'similar' && produtosSimilares > 1);

  return (
    <TooltipProvider>
      <Card className={`overflow-hidden hover:shadow-lg transition-all duration-200 border-0 bg-gradient-to-br ${gradientStyle} p-0.5 ${isMobile ? 'hover:scale-[1.01] active:scale-[0.99]' : 'hover:scale-[1.01]'} relative`}>
        <div className="bg-white rounded-lg h-full">
          <div className="flex flex-col justify-between min-h-[160px] xs:min-h-[168px] sm:min-h-[176px] md:min-h-[184px]">
            
            <div className="flex-1 px-2.5 sm:px-3 md:px-4 pt-1.5 sm:pt-2 pb-0.5">
              <div className="flex items-start justify-between gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5">
                    <h3 className="font-semibold text-gray-900 text-sm sm:text-base md:text-lg leading-tight flex-1 min-w-0">
                      {truncateName(oferta.produtos.nome)}
                    </h3>
                    
                    {economyInfo.showBadge && (
                      <div className={`
                        ${badgeStyle} px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full 
                        font-bold text-xs flex items-center gap-1
                        shadow-md flex-shrink-0
                      `}>
                        {economyInfo.type === 'comparative' ? (
                          <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        ) : (
                          <TrendingDown className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        )}
                        <span className="text-xs">
                          {economyInfo.badgeText.includes('%') ? economyInfo.badgeText.split('%')[0] + '%' : economyInfo.badgeText}
                        </span>
                      </div>
                    )}

                    {onToggleFavorito && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={onToggleFavorito}
                        className="p-0.5 sm:p-1 h-auto hover:bg-red-50 flex-shrink-0"
                      >
                        <Heart 
                          className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isFavorito ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} 
                        />
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                    {oferta.produtos.marca && (
                      <span className="text-gray-600 truncate max-w-[100px] sm:max-w-[120px]">{oferta.produtos.marca}</span>
                    )}
                    
                    {oferta.data_fim && (
                      <div className="flex items-center gap-0.5 sm:gap-1">
                        <Clock className={`h-2.5 w-2.5 sm:h-3 sm:w-3 ${
                          expirationInfo.isExpired 
                            ? 'text-red-600' 
                            : expirationInfo.isExpiringSoon 
                              ? 'text-red-500 animate-pulse' 
                              : 'text-amber-500'
                        }`} />
                        <span className={`text-xs font-medium ${
                          expirationInfo.isExpired 
                            ? 'text-red-600' 
                            : expirationInfo.isExpiringSoon 
                              ? 'text-red-500' 
                              : 'text-amber-600'
                        }`}>
                          {expirationInfo.isExpired ? 'Expirou' : expirationInfo.timeRemaining}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-1">
                      {oferta.destaque && (
                        <Badge className="bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-900 border-0 text-xs font-bold px-1 py-0.5">
                          ⚡
                        </Badge>
                      )}
                      {tipoGrupo === 'similar' && produtosSimilares > 1 && (
                        <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-xs px-1 py-0.5">
                          <Users className="h-2.5 w-2.5 mr-0.5" />
                          {produtosSimilares}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-2.5 sm:px-3 md:px-4 py-1 sm:py-1.5 bg-gray-50/50">
              <div className="flex items-center justify-between">
                <div className="flex items-baseline gap-2 sm:gap-3">
                  <div className="text-xl sm:text-2xl md:text-3xl font-bold text-green-600 leading-none">
                    {formatCurrency(oferta.preco_oferta)}
                  </div>
                  
                  {oferta.preco_original > oferta.preco_oferta && (
                    <div className="text-sm sm:text-base text-gray-500 line-through font-medium">
                      {formatCurrency(oferta.preco_original)}
                    </div>
                  )}
                </div>

                <div className={`text-right text-xs sm:text-sm font-semibold max-w-[80px] sm:max-w-none ${
                  economyInfo.type === 'comparative' || economyInfo.type === 'hybrid' ? 'text-blue-600' : 'text-green-600'
                }`}>
                  <span className="hidden sm:inline">{economyInfo.text}</span>
                  <span className="sm:hidden">{economyInfo.text.split(' ')[0]}</span>
                </div>
              </div>
            </div>

            <div className="px-2.5 sm:px-3 md:px-4 pt-1.5 sm:pt-2 pb-2 sm:pb-2.5">
              <div className="mb-1 sm:mb-1.5">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-1 sm:gap-1.5 cursor-default">
                      <MapPin className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-gray-500 flex-shrink-0" />
                      <span className="font-medium text-xs sm:text-sm text-gray-700 truncate">
                        {oferta.supermercados.nome}
                      </span>
                      {quantidadeSupermercados > 1 && (
                        <Badge variant="outline" className="text-xs border-gray-300 text-gray-600 bg-gray-50 px-1 py-0 ml-1 flex-shrink-0">
                          +{quantidadeSupermercados - 1}
                        </Badge>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-gray-900 text-white text-sm px-3 py-2 rounded-lg shadow-lg max-w-xs z-50">
                    <p className="font-medium">{oferta.supermercados.nome}</p>
                    {quantidadeSupermercados > 1 && (
                      <p className="text-xs text-gray-300">+{quantidadeSupermercados - 1} outros locais</p>
                    )}
                  </TooltipContent>
                </Tooltip>
              </div>

              <div className="flex gap-1 sm:gap-1.5">
                <TrialLimitGuard 
                  resourceType={TrialResourceType.ITEMS_PER_LIST}
                  showProgress={false}
                  fallback={
                    <button
                      className="flex-1 h-9 sm:h-10 md:h-11 flex items-center justify-center gap-1.5 sm:gap-2 
                                 font-bold text-xs sm:text-sm rounded-lg transition-all duration-200
                                 bg-gradient-to-r from-orange-400 to-red-400 text-white cursor-not-allowed opacity-75"
                      disabled
                    >
                      <span className="text-sm sm:text-lg">👑</span>
                      <span className="hidden xs:inline">UPGRADE</span>
                      <span className="xs:hidden">👑</span>
                    </button>
                  }
                >
                  <button
                    ref={buttonRef}
                    onClick={handleIncluirNaLista}
                    disabled={expirationInfo.isExpired}
                    className={`
                      flex-1 h-9 sm:h-10 md:h-11 flex items-center justify-center gap-1.5 sm:gap-2 
                      font-bold text-xs sm:text-sm rounded-lg transition-all duration-200
                      ${expirationInfo.isExpired 
                        ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
                        : 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white hover:shadow-lg active:scale-[0.98] hover:scale-[1.02]'
                      }
                    `}
                  >
                    {expirationInfo.isExpired ? (
                      <>
                        <span className="text-sm sm:text-lg">🚫</span>
                        <span className="hidden xs:inline">EXPIROU</span>
                        <span className="xs:hidden">EXP</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span className="hidden xs:inline">SALVAR</span>
                        <span className="xs:hidden">+</span>
                      </>
                    )}
                  </button>
                </TrialLimitGuard>

                {temOpcoesComparacao && (
                  <button
                    onClick={handleCompararPrecos}
                    disabled={carregandoSimilares || expirationInfo.isExpired}
                    className={`
                      flex-1 h-9 sm:h-10 md:h-11 flex items-center justify-center gap-1.5 sm:gap-2 
                      font-bold text-xs sm:text-sm rounded-lg transition-all duration-200
                      ${expirationInfo.isExpired 
                        ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
                        : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white hover:shadow-lg active:scale-[0.98] hover:scale-[1.02]'
                      }
                    `}
                  >
                    {carregandoSimilares ? (
                      <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-b-2 border-white"></div>
                    ) : expirationInfo.isExpired ? (
                      <>
                        <span className="text-sm sm:text-lg">🚫</span>
                        <span className="hidden xs:inline">EXPIROU</span>
                        <span className="xs:hidden">EXP</span>
                      </>
                    ) : (
                      <>
                        <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4" />
                        <span className="hidden xs:inline">COMPARAR</span>
                        <span className="xs:hidden">≡</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
          
          <ProductComparisonModal
            isOpen={showComparison}
            onClose={() => setShowComparison(false)}
            ofertas={ofertasParaComparacao}
            onIncluirNaLista={onIncluirNaLista}
          />
        </div>
      </Card>
      
      {/* Product Drop Animation with button position */}
      {showDropAnimation && (
        <ProductDropAnimation
          key={animationKey}
          isAnimating={showDropAnimation}
          onAnimationComplete={handleAnimationComplete}
          productName={oferta.produtos.nome}
          startPosition={buttonPosition}
        />
      )}
    </TooltipProvider>
  );
});

export default OfertaCard;
