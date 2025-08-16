
import { useState, memo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useCarrinho } from '@/hooks/useCarrinho';
import { TrendingDown, Star, ShoppingCart, Zap, MapPin, Users } from 'lucide-react';
import { Oferta } from '@/types';
import { formatCurrency } from '@/utils/formatters';

interface ProductComparisonProps {
  ofertas: Oferta[];
}

const ProductComparison = memo(function ProductComparison({ ofertas }: ProductComparisonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { adicionarItem } = useCarrinho();

  if (!ofertas || ofertas.length === 0) return null;

  const bestOffer = ofertas.reduce((best, current) => 
    current.preco_oferta < best.preco_oferta ? current : best
  );

  const worstOffer = ofertas.reduce((worst, current) => 
    current.preco_oferta > worst.preco_oferta ? current : worst
  );

  const totalSavings = worstOffer.preco_oferta - bestOffer.preco_oferta;

  // Verificar se há produtos similares (diferentes produto_id)
  const produtosUnicos = new Set(ofertas.map(o => o.produto_id));
  const temProdutosSimilares = produtosUnicos.size > 1;
  
  // Agrupar por produto para melhor exibição
  const ofertasPorProduto = ofertas.reduce((acc, oferta) => {
    if (!acc[oferta.produto_id]) {
      acc[oferta.produto_id] = [];
    }
    acc[oferta.produto_id].push(oferta);
    return acc;
  }, {} as Record<string, Oferta[]>);

  const handleIncluirNaLista = useCallback((oferta: Oferta) => {
    adicionarItem({
      nome: oferta.produtos.nome,
      preco: oferta.preco_oferta,
      precoOriginal: oferta.preco_original,
      quantidade: 1,
      categoria: oferta.produtos.categoria,
      supermercado: oferta.supermercados.nome
    });
    setIsOpen(false);
  }, [adicionarItem]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full">
          <TrendingDown className="h-4 w-4 mr-2" />
          Comparar Preços ({ofertas.length})
          {temProdutosSimilares && (
            <Users className="h-4 w-4 ml-2 text-amber-600" />
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5" />
            Comparação de Preços
            {temProdutosSimilares && (
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                <Users className="h-3 w-3 mr-1" />
                Produtos Similares
              </Badge>
            )}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">
            {temProdutosSimilares 
              ? `${produtosUnicos.size} produtos similares em ${ofertas.length} supermercados`
              : `${ofertas[0]?.produtos.nome} em ${ofertas.length} supermercados`
            }
          </p>
        </DialogHeader>

        {/* Resumo da Economia */}
        <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-muted-foreground">Economia máxima</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(totalSavings)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Melhor preço</p>
                <p className="text-xl font-semibold">
                  {formatCurrency(bestOffer.preco_oferta)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {bestOffer.supermercados.nome}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {Object.entries(ofertasPorProduto).map(([produtoId, ofertasProduto]) => (
            <div key={produtoId}>
              {/* Cabeçalho do produto (quando há produtos similares) */}
              {temProdutosSimilares && (
                <div className="mb-3">
                  <h4 className="font-semibold text-sm text-muted-foreground flex items-center gap-2">
                    <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                    {ofertasProduto[0].produtos.nome}
                    {ofertasProduto[0].produtos.marca && (
                      <Badge variant="outline" className="text-xs">
                        {ofertasProduto[0].produtos.marca}
                      </Badge>
                    )}
                  </h4>
                </div>
              )}

              {/* Ofertas do produto */}
              <div className="space-y-2 ml-4">
                {ofertasProduto
                  .sort((a, b) => a.preco_oferta - b.preco_oferta)
                  .map((oferta, index) => {
                    const isMelhorPrecoGeral = oferta.id === bestOffer.id;
                    const isMelhorPrecoProduto = index === 0;
                    
                    return (
                      <Card 
                        key={oferta.id} 
                        className={`transition-all hover:shadow-md ${
                          isMelhorPrecoGeral ? 'ring-2 ring-green-500 bg-green-50' : 
                          isMelhorPrecoProduto && temProdutosSimilares ? 'ring-1 ring-blue-500 bg-blue-50' : ''
                        }`}
                      >
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h5 className="font-semibold">{oferta.supermercados.nome}</h5>
                                {isMelhorPrecoGeral && (
                                  <Badge variant="default" className="bg-green-600">
                                    <Star className="h-3 w-3 mr-1" />
                                    Melhor Preço Geral
                                  </Badge>
                                )}
                                {isMelhorPrecoProduto && !isMelhorPrecoGeral && temProdutosSimilares && (
                                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                                    Melhor neste produto
                                  </Badge>
                                )}
                                {oferta.destaque && (
                                  <Badge variant="secondary">
                                    <Zap className="h-3 w-3 mr-1" />
                                    Destaque
                                  </Badge>
                                )}
                              </div>
                              
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xl font-bold text-primary">
                                  {formatCurrency(oferta.preco_oferta)}
                                </span>
                                <span className="text-sm text-muted-foreground line-through">
                                  {formatCurrency(oferta.preco_original)}
                                </span>
                              </div>
                              
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span>Unidade: {oferta.produtos.unidade}</span>
                                {oferta.preco_original > oferta.preco_oferta && (
                                  <Badge variant="outline" className="text-green-600">
                                    -{((oferta.preco_original - oferta.preco_oferta) / oferta.preco_original * 100).toFixed(0)}%
                                  </Badge>
                                )}
                              </div>
                              
                              {oferta.preco_original > oferta.preco_oferta && (
                                <p className="text-sm text-green-600 mt-1">
                                  Economia: {formatCurrency(oferta.preco_original - oferta.preco_oferta)}
                                </p>
                              )}
                            </div>
                            
                            <div className="flex flex-col items-end gap-2">
                              {oferta.data_fim && (
                                <p className="text-xs text-muted-foreground">
                                  Válido até {new Date(oferta.data_fim).toLocaleDateString()}
                                </p>
                              )}
                              <Button 
                                size="sm" 
                                onClick={() => handleIncluirNaLista(oferta)}
                                className="whitespace-nowrap"
                              >
                                <ShoppingCart className="h-3 w-3 mr-1" />
                                Incluir
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>

        <Separator />
        
        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            Preços podem variar. Verifique sempre no supermercado.
          </p>
          {temProdutosSimilares && (
            <p className="text-xs text-amber-600">
              💡 Produtos similares são definidos pelos administradores baseado em equivalência de uso.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
});

export default ProductComparison;
