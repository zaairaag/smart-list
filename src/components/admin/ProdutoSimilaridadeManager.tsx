
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link, Search, Users, Info, X } from 'lucide-react';
import { useProdutosSimilares } from '@/hooks/useProdutosSimilares';
import { SelecionarProdutosSimilaresModal } from './SelecionarProdutosSimilaresModal';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ProdutoSimilaridadeManagerProps {
  produtoId?: string;
  produtoNome?: string;
  produtoCategoria?: string;
  onSimilaridadesChange?: (similares: string[]) => void;
  disabled?: boolean;
}

export function ProdutoSimilaridadeManager({
  produtoId,
  produtoNome,
  produtoCategoria,
  onSimilaridadesChange,
  disabled = false
}: ProdutoSimilaridadeManagerProps) {
  const [modalAberto, setModalAberto] = useState(false);
  const [habilitarSimilares, setHabilitarSimilares] = useState(false);
  
  const {
    produtosSimilares,
    produtosDisponiveis,
    loading,
    salvando,
    buscarProdutosDisponiveis,
    toggleSimilar,
    salvarSimilaridades,
    setProdutosSimilares
  } = useProdutosSimilares(produtoId);

  // Estados para detalhes dos produtos similares
  const [produtosSimilaresDetalhes, setProdutosSimilaresDetalhes] = useState<any[]>([]);

  // Sincronizar com o hook quando produtoId muda
  useEffect(() => {
    if (produtoId && produtosSimilares.length > 0) {
      setHabilitarSimilares(true);
    } else {
      setHabilitarSimilares(false);
    }
  }, [produtoId, produtosSimilares]);

  // Buscar detalhes dos produtos similares
  useEffect(() => {
    if (produtosSimilares.length > 0) {
      buscarProdutosDisponiveis('', produtoCategoria).then(() => {
        const detalhes = produtosDisponiveis.filter(p => 
          produtosSimilares.includes(p.id)
        );
        setProdutosSimilaresDetalhes(detalhes);
      });
    } else {
      setProdutosSimilaresDetalhes([]);
    }
  }, [produtosSimilares, produtosDisponiveis, produtoCategoria, buscarProdutosDisponiveis]);

  // Notificar mudanças para o componente pai
  useEffect(() => {
    onSimilaridadesChange?.(produtosSimilares);
  }, [produtosSimilares, onSimilaridadesChange]);

  const handleToggleHabilitar = (enabled: boolean) => {
    setHabilitarSimilares(enabled);
    if (!enabled) {
      setProdutosSimilares([]);
    }
  };

  const handleRemoverSimilar = (produtoSimilarId: string) => {
    setProdutosSimilares(prev => prev.filter(id => id !== produtoSimilarId));
  };

  const handleSalvarSimilaridades = async () => {
    if (produtoId && habilitarSimilares) {
      await salvarSimilaridades();
    }
  };

  return (
    <TooltipProvider>
      <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-indigo-50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-2 bg-blue-500 rounded-lg">
              <Users className="w-5 h-5 text-white" />
            </div>
            <span>Produtos Similares</span>
            <Tooltip>
              <TooltipTrigger>
                <Info className="w-4 h-4 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">
                  Configure produtos que devem aparecer juntos na comparação de preços, 
                  mesmo tendo nomes ou marcas diferentes
                </p>
              </TooltipContent>
            </Tooltip>
            {produtosSimilares.length > 0 && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                {produtosSimilares.length} similar{produtosSimilares.length !== 1 ? 'es' : ''}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Status e controle principal */}
          <div className="flex items-center justify-between p-3 bg-white rounded-lg border">
            <div className="space-y-1">
              <Label className="font-medium">
                Permitir comparação com produtos similares
              </Label>
              <p className="text-sm text-muted-foreground">
                {produtoNome ? `Para: ${produtoNome}` : 'Ative para configurar produtos similares'}
              </p>
            </div>
            <Switch
              checked={habilitarSimilares}
              onCheckedChange={handleToggleHabilitar}
              disabled={disabled}
            />
          </div>

          {/* Área de configuração - sempre visível quando habilitado */}
          {habilitarSimilares && (
            <div className="space-y-4">
              {/* Botão para abrir modal */}
              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalAberto(true)}
                  disabled={disabled || !produtoCategoria}
                  className="flex items-center gap-2 flex-1"
                >
                  <Search className="w-4 h-4" />
                  {produtosSimilares.length > 0 ? 'Gerenciar Similares' : 'Selecionar Produtos Similares'}
                </Button>
                
                {produtoId && produtosSimilares.length > 0 && (
                  <Button
                    type="button"
                    onClick={handleSalvarSimilaridades}
                    disabled={salvando}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {salvando ? 'Salvando...' : 'Salvar Similaridades'}
                  </Button>
                )}
              </div>

              {/* Status quando não há categoria */}
              {!produtoCategoria && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <p className="text-sm text-amber-800">
                    Selecione ou crie um produto primeiro para configurar produtos similares
                  </p>
                </div>
              )}

              {/* Lista de produtos similares selecionados */}
              {produtosSimilaresDetalhes.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Label className="font-medium text-green-700">
                      Produtos similares configurados:
                    </Label>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                      {produtosSimilaresDetalhes.length} produto{produtosSimilaresDetalhes.length !== 1 ? 's' : ''}
                    </Badge>
                  </div>
                  
                  <div className="grid gap-2">
                    {produtosSimilaresDetalhes.map(produto => (
                      <div key={produto.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-green-200">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{produto.nome}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {produto.marca && <span>Marca: {produto.marca}</span>}
                            <span>•</span>
                            <span>Categoria: {produto.categoria}</span>
                            <span>•</span>
                            <span>Unidade: {produto.unidade}</span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoverSimilar(produto.id)}
                          disabled={disabled}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Estado vazio */}
              {habilitarSimilares && produtosSimilares.length === 0 && produtoCategoria && (
                <div className="p-4 border-2 border-dashed border-gray-300 rounded-lg text-center">
                  <Users className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600 mb-1">Nenhum produto similar configurado</p>
                  <p className="text-xs text-gray-500">
                    Clique em "Selecionar Produtos Similares" para começar
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Estado desabilitado */}
          {!habilitarSimilares && (
            <div className="p-4 bg-gray-50 rounded-lg border border-dashed border-gray-300 text-center">
              <Link className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-1">Comparação com similares desabilitada</p>
              <p className="text-xs text-gray-500">
                Ative o switch acima para configurar produtos similares
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de seleção */}
      <SelecionarProdutosSimilaresModal
        isOpen={modalAberto}
        onClose={() => setModalAberto(false)}
        produtoId={produtoId}
        produtoCategoria={produtoCategoria}
        produtosSelecionados={produtosSimilares}
        onToggleProduto={toggleSimilar}
        onBuscarProdutos={buscarProdutosDisponiveis}
        produtos={produtosDisponiveis}
        loading={loading}
      />
    </TooltipProvider>
  );
}
