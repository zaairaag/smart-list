
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  GitBranch, 
  Plus, 
  Edit, 
  Eye,
  Filter,
  Network,
  AlertCircle
} from 'lucide-react';
import { 
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis
} from '@/components/ui/pagination';
import { usePagination } from '@/hooks/usePagination';
import { useProdutosSimilares } from '@/hooks/useProdutosSimilares';
import { produtoService } from '@/services/produtoService';
import { produtoSimilaridadeService } from '@/services/produtoSimilaridadeService';
import { supabase } from '@/integrations/supabase/client';
import { SelecionarProdutosSimilaresModal } from '@/components/admin/SelecionarProdutosSimilaresModal';
import { useToast } from '@/hooks/use-toast';
import { Loading } from '@/components/ui/loading';

interface ProdutoComSimilaresInfo {
  id: string;
  nome: string;
  categoria: string;
  marca?: string;
  unidade: string;
  supermercado_nome?: string;
  quantidadeSimilares: number;
  temSimilares: boolean;
}

export function ProdutosSimilaresPage() {
  const [produtos, setProdutos] = useState<ProdutoComSimilaresInfo[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroSimilares, setFiltroSimilares] = useState<'todos' | 'com-similares' | 'sem-similares'>('todos');
  const [loading, setLoading] = useState(true);
  const [produtoSelecionado, setProdutoSelecionado] = useState<string | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const { toast } = useToast();

  // Carrega produtos iniciais e calcula estatísticas
  const carregarProdutos = React.useCallback(async () => {
    try {
      setLoading(true);
      
      // Buscar apenas produtos que têm ofertas ativas
      const { data: produtosData, error: produtosError } = await supabase
        .from('produtos')
        .select(`
          id,
          nome,
          categoria,
          marca,
          unidade,
          ofertas!inner(
            ativo,
            supermercados!inner(
              nome
            )
          )
        `)
        .eq('ativo', true)
        .eq('ofertas.ativo', true);

      if (produtosError) {
        console.error('Erro ao buscar produtos:', produtosError);
        throw produtosError;
      }

      
      
      if (!produtosData || produtosData.length === 0) {
        setProdutos([]);
        return;
      }

      // Otimização: Buscar todas as similaridades de uma vez
      const { data: similaridadesData, error } = await supabase
        .from('produtos_similares')
        .select('produto_principal_id, produto_similar_id');

      if (error) {
        console.error('Erro ao buscar similaridades:', error);
      }

      // Criar mapa de similaridades para otimizar busca
      const similaridadesMap = new Map<string, number>();
      if (similaridadesData) {
        similaridadesData.forEach(rel => {
          const count = similaridadesMap.get(rel.produto_principal_id) || 0;
          similaridadesMap.set(rel.produto_principal_id, count + 1);
        });
      }

      // Processar produtos com informações de similaridade
      const produtosComInfo = produtosData.map(produto => ({
        id: produto.id,
        nome: produto.nome,
        categoria: produto.categoria,
        marca: produto.marca,
        unidade: produto.unidade,
        supermercado_nome: produto.ofertas[0]?.supermercados?.nome,
        temSimilares: similaridadesMap.has(produto.id),
        quantidadeSimilares: similaridadesMap.get(produto.id) || 0
      }));

      setProdutos(produtosComInfo);
    } catch (error) {
      console.error('❌ Erro ao carregar produtos:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os produtos",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const {
    produtosSimilares,
    produtosDisponiveis,
    loading: loadingSimilares,
    carregarSimilares,
    buscarProdutosDisponiveis,
    toggleSimilar,
    salvarSimilaridades
  } = useProdutosSimilares(produtoSelecionado || undefined);

  // Carregar produtos
  useEffect(() => {
    carregarProdutos();
  }, [carregarProdutos]);

  // Filtrar produtos com useMemo para evitar re-renders desnecessários
  const produtosFiltrados = React.useMemo(() => {
    let resultado = produtos;

    // Filtro por busca
    if (busca) {
      resultado = resultado.filter(produto => 
        produto.nome.toLowerCase().includes(busca.toLowerCase()) ||
        produto.marca?.toLowerCase().includes(busca.toLowerCase())
      );
    }

    // Filtro por categoria
    if (filtroCategoria) {
      resultado = resultado.filter(produto => produto.categoria === filtroCategoria);
    }

    // Filtro por similares
    if (filtroSimilares === 'com-similares') {
      resultado = resultado.filter(produto => produto.temSimilares);
    } else if (filtroSimilares === 'sem-similares') {
      resultado = resultado.filter(produto => !produto.temSimilares);
    }

    return resultado;
  }, [produtos, busca, filtroCategoria, filtroSimilares]);

  // Configurar paginação
  const {
    paginatedData,
    currentPage,
    totalPages,
    goToPage,
    nextPage,
    prevPage,
    hasNextPage,
    hasPrevPage,
    getPageInfo
  } = usePagination({
    data: produtosFiltrados,
    itemsPerPage: 10
  });

  const abrirModal = React.useCallback((produtoId: string) => {
    setProdutoSelecionado(produtoId);
    setModalAberto(true);
  }, []);

  const fecharModal = React.useCallback(() => {
    setModalAberto(false);
    setProdutoSelecionado(null);
  }, []);

  const handleSalvarSimilaridades = React.useCallback(async () => {
    try {
      await salvarSimilaridades();
      fecharModal();
      await carregarProdutos(); // Recarregar para atualizar contadores
    } catch (error) {
      // Error já tratado no hook
    }
  }, [salvarSimilaridades, fecharModal, carregarProdutos]);

  const categorias = [...new Set(produtos.map(p => p.categoria))];
  const estatisticas = {
    total: produtos.length,
    comSimilares: produtos.filter(p => p.temSimilares).length,
    semSimilares: produtos.filter(p => !p.temSimilares).length
  };

  const pageInfo = getPageInfo();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <Loading size="lg" />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <GitBranch className="w-8 h-8 text-blue-600" />
            Gestão de Produtos Similares
          </h1>
          <p className="text-muted-foreground mt-2">
            Gerencie as relações de similaridade entre produtos para comparação de preços
          </p>
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Network className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total de Produtos</p>
                <p className="text-2xl font-bold">{estatisticas.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <GitBranch className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Com Similares</p>
                <p className="text-2xl font-bold text-green-600">{estatisticas.comSimilares}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <AlertCircle className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Sem Similares</p>
                <p className="text-2xl font-bold text-orange-600">{estatisticas.semSimilares}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Busca */}
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou marca..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Categoria */}
            <select
              value={filtroCategoria}
              onChange={(e) => setFiltroCategoria(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
            >
              <option value="">Todas as categorias</option>
              {categorias.map(categoria => (
                <option key={categoria} value={categoria}>{categoria}</option>
              ))}
            </select>

            {/* Status de similares */}
            <select
              value={filtroSimilares}
              onChange={(e) => setFiltroSimilares(e.target.value as any)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background"
            >
              <option value="todos">Todos os produtos</option>
              <option value="com-similares">Com similares</option>
              <option value="sem-similares">Sem similares</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de produtos */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Produtos ({produtosFiltrados.length})
            </CardTitle>
            <div className="text-sm text-muted-foreground">
              {pageInfo.itemsText}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {paginatedData.map(produto => (
              <div
                key={produto.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-medium">{produto.nome}</h3>
                    {produto.temSimilares ? (
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        {produto.quantidadeSimilares} similar{produto.quantidadeSimilares !== 1 ? 'es' : ''}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-orange-600 border-orange-200">
                        Sem similares
                      </Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {produto.marca && (
                      <>
                        <span>Marca: {produto.marca}</span>
                        <span>•</span>
                      </>
                    )}
                    <span>Categoria: {produto.categoria}</span>
                    <span>•</span>
                    <span>Unidade: {produto.unidade}</span>
                    {produto.supermercado_nome && (
                      <>
                        <span>•</span>
                        <span>Supermercado: {produto.supermercado_nome}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => abrirModal(produto.id)}
                  >
                    {produto.temSimilares ? (
                      <>
                        <Edit className="w-4 h-4 mr-2" />
                        Editar Similares
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4 mr-2" />
                        Definir Similares
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}

            {paginatedData.length === 0 && (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">
                  {produtos.length === 0 
                    ? "Nenhum produto com ofertas ativas encontrado" 
                    : "Nenhum produto encontrado"
                  }
                </p>
                <p className="text-muted-foreground">
                  {produtos.length === 0 
                    ? "Cadastre ofertas primeiro para gerenciar produtos similares"
                    : "Tente ajustar os filtros para encontrar produtos"
                  }
                </p>
              </div>
            )}
          </div>

          {/* Paginação */}
          {totalPages > 1 && (
            <div className="flex justify-center mt-6">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={prevPage}
                      className={!hasPrevPage ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                  
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                    if (
                      page === 1 ||
                      page === totalPages ||
                      (page >= currentPage - 1 && page <= currentPage + 1)
                    ) {
                      return (
                        <PaginationItem key={page}>
                          <PaginationLink
                            onClick={() => goToPage(page)}
                            isActive={page === currentPage}
                            className="cursor-pointer"
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      );
                    } else if (
                      page === currentPage - 2 ||
                      page === currentPage + 2
                    ) {
                      return (
                        <PaginationItem key={page}>
                          <PaginationEllipsis />
                        </PaginationItem>
                      );
                    }
                    return null;
                  })}
                  
                  <PaginationItem>
                    <PaginationNext 
                      onClick={nextPage}
                      className={!hasNextPage ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de seleção */}
      {modalAberto && produtoSelecionado && (
        <SelecionarProdutosSimilaresModal
          isOpen={modalAberto}
          onClose={fecharModal}
          produtoId={produtoSelecionado}
          produtosSelecionados={produtosSimilares}
          onToggleProduto={toggleSimilar}
          onBuscarProdutos={buscarProdutosDisponiveis}
          produtos={produtosDisponiveis}
          loading={loadingSimilares}
          onSalvar={handleSalvarSimilaridades}
          showSaveButton={true}
        />
      )}
    </div>
  );
}
