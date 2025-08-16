
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, 
  ShoppingCart, 
  Clock,
  RefreshCw,
  ChevronDown,
  Loader2,
  TrendingDown
} from "lucide-react";
import OfertaCard from "@/components/OfertaCard";
import EconomiaStats from "@/components/EconomiaStats";
import { useOfertas } from "@/hooks/useOfertas";
import { useListaCompras } from "@/hooks/useListaCompras";
import { useHistoricoCompras } from "@/hooks/useHistoricoCompras";
import { useOfferEconomyCalculation } from "@/hooks/useEconomyCalculation";
import { useToast } from "@/hooks/use-toast";
import { Oferta } from "@/services/produtoService";
import { useDebounce } from "@/hooks/useDebounce";
import { TrialBanner } from "@/components/trial/TrialBanner";


// Definir tipo para grupos de ofertas
type GrupoOferta = {
  ofertaPrincipal: Oferta;
  todasOfertas: Oferta[];
  quantidadeSupermercados: number;
  tipoGrupo: 'produto' | 'similar';
  produtosSimilares?: number;
};

export default function HomePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState("Todas");
  const [activeTab, setActiveTab] = useState("similaridade");
  const [isScrolled, setIsScrolled] = useState(false);
  
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  
  const { 
    ofertas,
    isLoading,
    isInitialLoading,
    hasMoreData,
    filtros,
    atualizarFiltros,
    recarregar,
    carregarMaisDados,
    ofertasAgrupadasPorSimilaridade
  } = useOfertas();

  const { adicionarItem, suaEconomia } = useListaCompras();
  const { estatisticas } = useHistoricoCompras();
  const { potencialEconomia } = useOfferEconomyCalculation(ofertas);
  const { toast } = useToast();

  // Detectar scroll para tornar a busca flutuante
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 200); // Ativa depois de 200px de scroll
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Categorias simplificadas
  const categorias = [
    { id: 'Todas', nome: 'Todas', icon: '🛒' },
    { id: 'Expirando', nome: 'Expirando', icon: '⏰' },
    { id: 'MelhoresOfertas', nome: 'Melhores Ofertas', icon: '🔥' }
  ];

  // Filtrar ofertas baseado no termo de busca e categoria
  const ofertasFiltradas = React.useMemo((): GrupoOferta[] => {
    let ofertas = ofertasAgrupadasPorSimilaridade.map((grupo): GrupoOferta => ({
      ofertaPrincipal: grupo.ofertaPrincipal,
      todasOfertas: grupo.todasOfertas,
      quantidadeSupermercados: grupo.quantidadeSupermercados,
      tipoGrupo: grupo.tipoGrupo,
      produtosSimilares: 'produtosSimilares' in grupo ? grupo.produtosSimilares : 1
    }));
    
    // Filtro de busca
    if (debouncedSearchTerm.trim()) {
      ofertas = ofertas.filter(grupo => 
        grupo.ofertaPrincipal.produtos.nome.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        grupo.ofertaPrincipal.produtos.marca?.toLowerCase().includes(debouncedSearchTerm.toLowerCase()) ||
        grupo.ofertaPrincipal.supermercados.nome.toLowerCase().includes(debouncedSearchTerm.toLowerCase())
      );
    }
    
    // Filtro de categoria
    if (categoriaAtiva === 'Expirando') {
      const agora = new Date();
      const proximosVencimento = new Date();
      proximosVencimento.setDate(agora.getDate() + 3); // Próximos 3 dias
      
      ofertas = ofertas.filter(grupo => {
        const dataFim = grupo.ofertaPrincipal.data_fim;
        if (!dataFim) return false;
        const vencimento = new Date(dataFim);
        return vencimento <= proximosVencimento && vencimento > agora;
      });
    } else if (categoriaAtiva === 'MelhoresOfertas') {
      ofertas = ofertas.filter(grupo => 
        (grupo.ofertaPrincipal.desconto_percentual || 0) >= 50
      );
    }
    
    return ofertas;
  }, [ofertasAgrupadasPorSimilaridade, debouncedSearchTerm, categoriaAtiva]);

  const handleIncluirNaLista = async (oferta: Oferta) => {
    try {
      await adicionarItem({
        nome: oferta.produtos.nome,
        categoria: oferta.produtos.categoria,
        unidade: oferta.produtos.unidade || 'un',
        preco: oferta.preco_oferta,
        precoOriginal: oferta.preco_original,
        supermercado: oferta.supermercados.nome,
        quantidade: 1,
        data_fim: oferta.data_fim
      });
      
      // Toast removido - a animação visual será o feedback
    } catch (error) {
      console.error('Erro ao adicionar à lista:', error);
      toast({
        title: "Erro",
        description: "Não foi possível adicionar o produto à lista",
        variant: "destructive"
      });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
  };

  const handleCategoriaChange = (categoria: string) => {
    setCategoriaAtiva(categoria);
    
    // Atualizar filtros do hook baseado na categoria
    if (categoria === 'Expirando') {
      atualizarFiltros({ apenasProximosVencimento: true, apenasPromocoes: false });
    } else if (categoria === 'MelhoresOfertas') {
      atualizarFiltros({ apenasPromocoes: true, apenasProximosVencimento: false });
    } else {
      atualizarFiltros({ apenasPromocoes: false, apenasProximosVencimento: false });
    }
  };

  // Scroll infinito para carregar mais dados
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + document.documentElement.scrollTop !== document.documentElement.offsetHeight || isLoading) {
        return;
      }
      
      if (hasMoreData) {
        carregarMaisDados();
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hasMoreData, isLoading, carregarMaisDados]);

  if (isInitialLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-lg">Carregando ofertas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 space-y-4">
      {/* Banner do Trial */}
      <TrialBanner />
      
      {/* Texto publicitário compacto */}
      <div className="text-center">
        <div className="bg-gradient-to-r from-orange-50 to-red-50 rounded-lg p-3 border border-orange-100">
          <h1 className="text-xl md:text-2xl font-bold bg-gradient-to-r from-orange-600 via-red-600 to-green-600 bg-clip-text text-transparent mb-1">
            Não compre sem comparar!
          </h1>
          <p className="text-base font-semibold text-gray-700 mb-1">
            Descubra onde tá mais barato, com um clique!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1 text-xs text-gray-600">
            <span>Compare, economize e aproveite os menores preços de</span>
            <Badge variant="outline" className="font-bold text-orange-600 bg-orange-50 border-orange-200 text-xs">
              JUINA - MT
            </Badge>
          </div>
        </div>
      </div>

      {/* Dashboard de Economia - mantido sem alterações */}
      <Card className="bg-gradient-to-r from-blue-500 to-purple-600">
        <CardContent className="p-6">
          <EconomiaStats
            totalOfertas={ofertas.length}
            potencialEconomia={potencialEconomia}
            economiaTotal={suaEconomia}
          />
        </CardContent>
      </Card>

      {/* Filtros simplificados de categoria */}
      <Card>
        <CardContent className="p-4">
          <div className="flex space-x-2 overflow-x-auto">
            {categorias.map((categoria) => (
              <Button
                key={categoria.id}
                variant={categoriaAtiva === categoria.id ? "default" : "outline"}
                size="sm"
                className="whitespace-nowrap gap-2 min-w-fit"
                onClick={() => handleCategoriaChange(categoria.id)}
              >
                <span>{categoria.icon}</span>
                {categoria.nome}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Barra de Busca Flutuante */}
      <div 
        className={`
          transition-all duration-300 ease-in-out
          ${isScrolled 
            ? 'fixed top-16 left-4 right-4 z-40 bg-white/95 backdrop-blur-md border border-orange-200 rounded-lg p-3 shadow-lg' 
            : 'relative bg-transparent'
          }
        `}
      >
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Buscar produtos, marcas, supermercados..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-10 bg-white/90 border-orange-200 focus:border-orange-400 focus:ring-orange-200"
          />
        </form>
      </div>

      {/* Espaçador quando a busca está flutuante */}
      {isScrolled && <div className="h-16" />}

      {/* Conteúdo das ofertas */}
      <div className="space-y-4">
        {ofertasFiltradas.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <div className="space-y-4">
                <div className="text-gray-400">
                  <Search className="h-16 w-16 mx-auto mb-4" />
                </div>
                <h3 className="text-xl font-semibold text-gray-600">
                  {debouncedSearchTerm ? 'Nenhum produto encontrado' : 'Nenhuma oferta disponível'}
                </h3>
                <p className="text-gray-500">
                  {debouncedSearchTerm 
                    ? 'Tente buscar por outros termos ou mudar a categoria' 
                    : 'Não há ofertas ativas no momento'
                  }
                </p>
                <Button onClick={recarregar} variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Recarregar ofertas
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ofertasFiltradas.map((grupo, index) => (
              <OfertaCard
                key={`${grupo.ofertaPrincipal.id}-${index}`}
                oferta={grupo.ofertaPrincipal}
                onIncluirNaLista={handleIncluirNaLista}
                ofertasComparacao={grupo.todasOfertas}
                quantidadeSupermercados={grupo.quantidadeSupermercados}
                tipoGrupo={grupo.tipoGrupo}
                produtosSimilares={grupo.produtosSimilares || 1}
              />
            ))}
          </div>
        )}

        {/* Loading de mais dados */}
        {isLoading && ofertas.length > 0 && (
          <div className="text-center py-8">
            <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
            <p className="text-gray-600">Carregando mais ofertas...</p>
          </div>
        )}

        {/* Botão carregar mais */}
        {hasMoreData && !isLoading && ofertasFiltradas.length > 0 && (
          <div className="text-center py-6">
            <Button onClick={carregarMaisDados} variant="outline" size="lg">
              <ChevronDown className="h-4 w-4 mr-2" />
              Carregar mais ofertas
            </Button>
          </div>
        )}

        {/* Fim dos resultados */}
        {!hasMoreData && ofertasFiltradas.length > 0 && (
          <div className="text-center py-6 text-gray-500">
            🎉 Você visualizou todas as ofertas disponíveis!
          </div>
        )}
      </div>
    </div>
  );
}
