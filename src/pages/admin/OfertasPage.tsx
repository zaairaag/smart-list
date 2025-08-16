import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useOfertasAdmin } from "@/hooks/useOfertasAdmin";
import { ofertaService, OfertaCompleta } from "@/services/ofertaService";
import { OfertaFormSimplificado } from "@/components/admin/OfertaFormSimplificado";
import { OfertasTableSkeleton } from "@/components/admin/OfertasTableSkeleton";
import { Plus, Search, Star, Eye, EyeOff, Edit, Trash2, ArrowLeft, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatCurrency, formatDate, formatDateTime } from "@/utils/formatters";
import { getOfertaExpirationInfo } from "@/utils/ofertaUtils";
import { logger } from "@/utils/logger";

export default function OfertasPage() {
  const [loadingOferta, setLoadingOferta] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filtroSupermercado, setFiltroSupermercado] = useState<string>("todos");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("todas");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [filtroDesconto, setFiltroDesconto] = useState<string>("todos");
  const [showForm, setShowForm] = useState(false);
  const [editingOferta, setEditingOferta] = useState<OfertaCompleta | null>(null);
  const { toast } = useToast();

  const {
    ofertas,
    pagination,
    supermercados,
    categorias,
    estatisticas,
    loading,
    loadingPage,
    carregarOfertas,
    alternarStatus,
    alternarDestaque,
    deletarOferta,
    recarregar
  } = useOfertasAdmin();

  // Aplicar filtros e carregar ofertas
  useEffect(() => {
    const filtros = {
      page: 1,
      pageSize: 20,
      ...(searchTerm.trim() && { busca: searchTerm.trim() }),
      ...(filtroSupermercado !== "todos" && { supermercado_id: filtroSupermercado }),
      ...(filtroCategoria !== "todas" && { categoria: filtroCategoria }),
      ...(filtroStatus === "ativas" && { ativo: true }),
      ...(filtroStatus === "inativas" && { ativo: false }),
      ...(filtroDesconto === "destaque" && { destaque: true })
    };
    
    carregarOfertas(filtros);
  }, [searchTerm, filtroSupermercado, filtroCategoria, filtroStatus, filtroDesconto, carregarOfertas]);

  // Navegar para página específica
  const handlePageChange = (page: number) => {
    const filtros = {
      page,
      pageSize: 20,
      ...(searchTerm.trim() && { busca: searchTerm.trim() }),
      ...(filtroSupermercado !== "todos" && { supermercado_id: filtroSupermercado }),
      ...(filtroCategoria !== "todas" && { categoria: filtroCategoria }),
      ...(filtroStatus === "ativas" && { ativo: true }),
      ...(filtroStatus === "inativas" && { ativo: false }),
      ...(filtroDesconto === "destaque" && { destaque: true })
    };
    
    carregarOfertas(filtros);
  };

  const handleAlternarStatus = (id: string, ativo: boolean) => {
    alternarStatus(id, ativo);
  };

  const handleAlternarDestaque = (id: string, destaque: boolean) => {
    alternarDestaque(id, destaque);
  };

  const handleDeletar = (id: string) => {
    deletarOferta(id);
  };

  const handleSalvarOferta = async () => {
    await recarregar();
    setShowForm(false);
    setEditingOferta(null);
    setLoadingOferta(false);
  };

  const handleEditarOferta = async (oferta: OfertaCompleta) => {
    try {
      logger.info('Iniciando edição da oferta', { ofertaId: oferta.id });
      
      // Primeiro, definir loading como true
      setLoadingOferta(true);
      
      // Buscar a oferta completa com todos os dados
      const result = await ofertaService.buscarOferta(oferta.id!);
      if (result.error) {
        throw new Error(result.error.message);
      }
      
      const ofertaCompleta = result.data;
      logger.info('Oferta completa carregada', {
        id: ofertaCompleta.id,
        produto: ofertaCompleta.produtos?.nome,
        supermercado: ofertaCompleta.supermercados?.nome
      });
      
      // Definir a oferta de edição
      setEditingOferta(ofertaCompleta);
      
      // Abrir o modal
      setShowForm(true);
      
      // Aguardar um pequeno delay e então parar o loading
      setTimeout(() => {
        setLoadingOferta(false);
      }, 300);
      
      
      
    } catch (error) {
      logger.error('Erro ao carregar oferta para edição', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados da oferta para edição.",
        variant: "destructive",
      });
      setLoadingOferta(false);
    }
  };

  const handleNovaOferta = () => {
    setEditingOferta(null);
    setLoadingOferta(false);
    setShowForm(true);
  };

  const handleCancelarForm = () => {
    setShowForm(false);
    setEditingOferta(null);
    setLoadingOferta(false);
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Carregando...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          <Link to="/admin">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Gestão de Ofertas</h1>
            <p className="text-muted-foreground">Criar, editar e gerir ofertas promocionais</p>
          </div>
        </div>
        <Button onClick={handleNovaOferta}>
          <Plus className="h-4 w-4 mr-2" />
          Nova Oferta
        </Button>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{estatisticas.total}</div>
            <p className="text-xs text-muted-foreground">Total de ofertas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{estatisticas.ativas}</div>
            <p className="text-xs text-muted-foreground">Ofertas ativas</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-yellow-600">{estatisticas.destaque}</div>
            <p className="text-xs text-muted-foreground">Em destaque</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-gray-600">{estatisticas.inativas}</div>
            <p className="text-xs text-muted-foreground">Inativas</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros de Busca
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por produto ou supermercado..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={filtroSupermercado} onValueChange={setFiltroSupermercado}>
              <SelectTrigger>
                <SelectValue placeholder="Supermercado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {supermercados.map(super_ => (
                  <SelectItem key={super_.id} value={super_.id}>
                    {super_.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filtroCategoria} onValueChange={setFiltroCategoria}>
              <SelectTrigger>
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas</SelectItem>
                {categorias.map(categoria => (
                  <SelectItem key={categoria} value={categoria}>
                    {categoria}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filtroStatus} onValueChange={setFiltroStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="ativas">Ativas</SelectItem>
                <SelectItem value="inativas">Inativas</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filtroDesconto} onValueChange={setFiltroDesconto}>
              <SelectTrigger>
                <SelectValue placeholder="Destaque" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="destaque">Em destaque</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Ofertas */}
      {loadingPage ? (
        <OfertasTableSkeleton rows={20} />
      ) : ofertas.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <div className="flex flex-col items-center justify-center h-32 text-center p-6">
              {searchTerm || filtroSupermercado !== "todos" || filtroCategoria !== "todas" || filtroStatus !== "todos" || filtroDesconto !== "todos" ? (
                <p className="text-muted-foreground mb-2">Nenhuma oferta encontrada com os filtros aplicados.</p>
              ) : (
                <>
                  <p className="text-muted-foreground mb-2">Nenhuma oferta encontrada.</p>
                  <Button onClick={handleNovaOferta} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Criar primeira oferta
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              {/* Cabeçalho da tabela */}
              <div className="grid grid-cols-12 gap-4 p-4 border-b bg-muted/50 text-sm font-medium text-muted-foreground">
                <div className="col-span-2">Produto</div>
                <div className="col-span-1">Supermercado</div>
                <div className="col-span-1">Categoria</div>
                <div className="col-span-1">Unidade</div>
                <div className="col-span-1">Marca</div>
                <div className="col-span-1">Preços</div>
                <div className="col-span-1">Desconto</div>
                <div className="col-span-1">Economia</div>
                <div className="col-span-1">Datas</div>
                <div className="col-span-1">Status</div>
                <div className="col-span-1">Ações</div>
              </div>

              {/* Lista de ofertas paginadas */}
              {ofertas.map((oferta, index) => (
                <div 
                  key={oferta.id} 
                  className={`grid grid-cols-12 gap-4 p-4 border-b hover:bg-muted/30 transition-colors ${
                    index % 2 === 0 ? 'bg-background' : 'bg-muted/20'
                  }`}
                >
                  {/* Produto */}
                  <div className="col-span-2">
                    <div className="flex items-center space-x-2">
                      <div>
                        <h4 className="font-medium text-sm leading-tight">{oferta.produtos.nome}</h4>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {oferta.destaque && (
                            <Badge variant="secondary" className="text-xs text-yellow-600 bg-yellow-100">
                              <Star className="h-3 w-3 mr-1 fill-current" />
                              Destaque
                            </Badge>
                          )}
                          {(() => {
                            const expirationInfo = getOfertaExpirationInfo(oferta.data_fim);
                            if (expirationInfo.isExpired) {
                              return (
                                <Badge variant="destructive" className="text-xs">
                                  EXPIRADA
                                </Badge>
                              );
                            } else if (expirationInfo.isExpiringSoon) {
                              return (
                                <Badge variant="outline" className="text-xs text-orange-600 border-orange-600">
                                  Expira em {expirationInfo.timeRemaining}
                                </Badge>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Supermercado */}
                  <div className="col-span-1">
                    <p className="text-sm font-medium">{oferta.supermercados.nome}</p>
                  </div>

                  {/* Categoria */}
                  <div className="col-span-1">
                    <p className="text-sm">{oferta.produtos.categoria}</p>
                  </div>

                  {/* Unidade */}
                  <div className="col-span-1">
                    <p className="text-sm">{oferta.produtos.unidade}</p>
                  </div>

                  {/* Marca */}
                  <div className="col-span-1">
                    <p className="text-sm">{oferta.produtos.marca || '-'}</p>
                  </div>

                  {/* Preços */}
                  <div className="col-span-1">
                    <div>
                      <p className="text-sm line-through text-muted-foreground">
                        {formatCurrency(oferta.preco_original)}
                      </p>
                      <p className="text-sm font-bold text-green-600">
                        {formatCurrency(oferta.preco_oferta)}
                      </p>
                    </div>
                  </div>

                  {/* Desconto */}
                  <div className="col-span-1">
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      {oferta.desconto_percentual}%
                    </Badge>
                  </div>

                  {/* Economia */}
                  <div className="col-span-1">
                    <p className="text-sm font-bold text-green-600">
                      {formatCurrency(oferta.preco_original - oferta.preco_oferta)}
                    </p>
                  </div>

                  {/* Datas */}
                  <div className="col-span-1">
                    <div className="text-xs">
                      <p className="text-muted-foreground">Início: {formatDate(oferta.data_inicio)}</p>
                      {oferta.data_fim && (
                        <p className="text-muted-foreground">Fim: {formatDateTime(oferta.data_fim)}</p>
                      )}
                      {oferta.quantidade_disponivel && (
                        <p className="text-muted-foreground">Qtd: {oferta.quantidade_disponivel}</p>
                      )}
                    </div>
                  </div>

                  {/* Status */}
                  <div className="col-span-1">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-1">
                        <Switch
                          id={`ativo-${oferta.id}`}
                          checked={oferta.ativo}
                          onCheckedChange={(checked) => handleAlternarStatus(oferta.id!, checked)}
                        />
                        <Badge variant={oferta.ativo ? "default" : "secondary"} className="text-xs">
                          {oferta.ativo ? "Ativa" : "Inativa"}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Switch
                          id={`destaque-${oferta.id}`}
                          checked={oferta.destaque || false}
                          onCheckedChange={(checked) => handleAlternarDestaque(oferta.id!, checked)}
                        />
                        <span className="text-xs text-muted-foreground">Destaque</span>
                      </div>
                    </div>
                  </div>

                  {/* Ações */}
                  <div className="col-span-1">
                    <div className="flex space-x-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditarOferta(oferta)}
                        disabled={loadingOferta}
                        className="h-8 w-8 p-0"
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm" className="h-8 w-8 p-0">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                            <AlertDialogDescription>
                              Tem certeza que deseja deletar esta oferta? Esta ação não pode ser desfeita.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeletar(oferta.id!)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Deletar
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>

          {/* Paginação */}
          {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t bg-muted/30">
            <div className="text-sm text-muted-foreground">
              Mostrando {Math.min((pagination.page - 1) * pagination.pageSize + 1, pagination.total)} a {Math.min(pagination.page * pagination.pageSize, pagination.total)} de {pagination.total} ofertas
            </div>
            
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={!pagination.hasPrev}
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>
              
              <div className="flex items-center space-x-1">
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  let pageNum: number;
                  if (pagination.totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.page >= pagination.totalPages - 2) {
                    pageNum = pagination.totalPages - 4 + i;
                  } else {
                    pageNum = pagination.page - 2 + i;
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={pagination.page === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => handlePageChange(pageNum)}
                      className="w-8 h-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.hasNext}
              >
                Próximo
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
          )}
        </Card>
      )}

      {/* Formulário Modal */}
      {showForm && (
        <OfertaFormSimplificado
          oferta={editingOferta}
          onSave={handleSalvarOferta}
          onCancel={handleCancelarForm}
          open={showForm}
          loading={loadingOferta}
        />
      )}
    </div>
  );
}
