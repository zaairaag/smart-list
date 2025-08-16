
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Search, Package, Filter, Check, X, Users, Save } from 'lucide-react';
import { ProdutoComSimilares } from '@/services/produtoSimilaridadeService';
import { cn } from '@/lib/utils';

interface SelecionarProdutosSimilaresModalProps {
  isOpen: boolean;
  onClose: () => void;
  produtoId?: string;
  produtoCategoria?: string;
  produtosSelecionados: string[];
  onToggleProduto: (produtoId: string) => void;
  onBuscarProdutos: (busca?: string, categoria?: string) => Promise<void>;
  produtos: ProdutoComSimilares[];
  loading: boolean;
  onSalvar?: () => Promise<void>;
  showSaveButton?: boolean;
}

export function SelecionarProdutosSimilaresModal({
  isOpen,
  onClose,
  produtoId,
  produtoCategoria,
  produtosSelecionados,
  onToggleProduto,
  onBuscarProdutos,
  produtos,
  loading,
  onSalvar,
  showSaveButton = false
}: SelecionarProdutosSimilaresModalProps) {
  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState(produtoCategoria || '');
  const [salvando, setSalvando] = useState(false);

  // Buscar produtos quando o modal abre
  useEffect(() => {
    if (isOpen) {
      onBuscarProdutos(busca, categoriaFiltro);
    }
  }, [isOpen, busca, categoriaFiltro, onBuscarProdutos]);

  // Filtrar produtos para excluir o produto atual
  const produtosFiltrados = produtos.filter(produto => produto.id !== produtoId);

  // Categorias únicas dos produtos
  const categoriasDisponiveis = [...new Set(produtos.map(p => p.categoria))];

  const handleBusca = (valor: string) => {
    setBusca(valor);
  };

  const handleLimparFiltros = () => {
    setBusca('');
    setCategoriaFiltro(produtoCategoria || '');
  };

  const handleSalvar = async () => {
    if (onSalvar) {
      setSalvando(true);
      try {
        await onSalvar();
      } finally {
        setSalvando(false);
      }
    } else {
      onClose();
    }
  };

  const produtosSelecionadosCount = produtosSelecionados.length;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Selecionar Produtos Similares
            {produtosSelecionadosCount > 0 && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                {produtosSelecionadosCount} selecionado{produtosSelecionadosCount !== 1 ? 's' : ''}
              </Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        {/* Filtros */}
        <div className="flex-shrink-0 space-y-3">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou marca..."
                value={busca}
                onChange={(e) => handleBusca(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              variant="outline"
              onClick={handleLimparFiltros}
              disabled={!busca && categoriaFiltro === (produtoCategoria || '')}
            >
              <X className="w-4 h-4 mr-2" />
              Limpar
            </Button>
          </div>

          {/* Filtro de categoria */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <div className="flex flex-wrap gap-2">
              {categoriasDisponiveis.map(categoria => (
                <Button
                  key={categoria}
                  variant={categoriaFiltro === categoria ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCategoriaFiltro(
                    categoriaFiltro === categoria ? '' : categoria
                  )}
                >
                  {categoria}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <Separator className="flex-shrink-0" />

        {/* Lista de produtos com ScrollArea de altura fixa */}
        <div className="flex-1 min-h-0">
          <ScrollArea className="h-full pr-4">
            {loading ? (
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
                  <p className="text-sm text-muted-foreground">Carregando produtos...</p>
                </div>
              </div>
            ) : produtosFiltrados.length === 0 ? (
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-sm font-medium mb-1">Nenhum produto encontrado</p>
                  <p className="text-xs text-muted-foreground">
                    Tente ajustar os filtros de busca
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2 pb-4">
                {produtosFiltrados.map(produto => {
                  const isSelected = produtosSelecionados.includes(produto.id);
                  return (
                    <div
                      key={produto.id}
                      className={cn(
                        "flex items-center space-x-3 p-3 rounded-lg border transition-all cursor-pointer hover:bg-muted/50",
                        isSelected ? "bg-blue-50 border-blue-200" : "bg-background border-border"
                      )}
                      onClick={() => onToggleProduto(produto.id)}
                    >
                      <Checkbox
                        checked={isSelected}
                        onChange={() => onToggleProduto(produto.id)}
                        className="data-[state=checked]:bg-blue-600"
                      />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-sm truncate">{produto.nome}</p>
                          {isSelected && (
                            <Check className="w-4 h-4 text-blue-600 flex-shrink-0" />
                          )}
                        </div>
                        
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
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
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Rodapé */}
        <div className="flex-shrink-0 flex items-center justify-between pt-3 border-t">
          <div className="text-sm text-muted-foreground">
            {produtosFiltrados.length} produto{produtosFiltrados.length !== 1 ? 's' : ''} disponível
            {produtosFiltrados.length !== 1 ? 'eis' : ''}
            {produtosSelecionadosCount > 0 && (
              <span className="text-blue-600 font-medium ml-2">
                • {produtosSelecionadosCount} selecionado{produtosSelecionadosCount !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            
            {showSaveButton ? (
              <Button 
                onClick={handleSalvar} 
                disabled={salvando}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {salvando ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Salvar Similares
                  </>
                )}
              </Button>
            ) : (
              <Button onClick={onClose} className="bg-blue-600 hover:bg-blue-700">
                Confirmar Seleção
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
