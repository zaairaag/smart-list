import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Filter, 
  X, 
  MapPin, 
  Clock, 
  Tag, 
  TrendingDown,
  Store,
  Calendar
} from 'lucide-react';
import { supermercadoService } from '@/services/supermercadoService';
import { useState as useLocalState, useEffect } from 'react';

interface FiltrosAvancadosProps {
  isOpen: boolean;
  onClose: () => void;
  onFiltrosChange: (filtros: FiltrosAtivos) => void;
  filtrosAtivos: FiltrosAtivos;
}

export interface FiltrosAtivos {
  categorias: string[];
  supermercados: string[];
  precoMin: number;
  precoMax: number;
  apenasPromocoes: boolean;
  apenasProximosVencimento: boolean;
  ordenacao: 'preco' | 'desconto' | 'relevancia';
}

const categoriasMock = [
  'Açoughe e Peixaria',
  'Bebidas', 
  'Cereais e Grãos',
  'Congelados',
  'Doces e Sobremesas',
  'Frios e Laticínios',
  'Frutas e Verduras',
  'Higiene e Beleza',
  'Limpeza',
  'Mercearia',
  'Padaria',
  'Pet'
];

const opcoesOrdenacao = [
  { value: 'relevancia', label: 'Mais Relevantes', icon: Tag },
  { value: 'preco', label: 'Menor Preço', icon: TrendingDown },
  { value: 'desconto', label: 'Maior Desconto', icon: Tag }
];

export default function FiltrosAvancados({ 
  isOpen, 
  onClose, 
  onFiltrosChange, 
  filtrosAtivos 
}: FiltrosAvancadosProps) {
  const [filtros, setFiltros] = useState<FiltrosAtivos>(filtrosAtivos);
  const [supermercados, setSupermercados] = useLocalState<{id: string, nome: string}[]>([]);

  useEffect(() => {
    const carregarSupermercados = async () => {
      try {
        const data = await supermercadoService.listarSupermercados();
        setSupermercados(data.map(s => ({ id: s.id, nome: s.nome })));
      } catch (error) {
        console.error('Erro ao carregar supermercados:', error);
      }
    };
    
    if (isOpen) {
      carregarSupermercados();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCategoriaChange = (categoria: string, checked: boolean) => {
    const novasCategorias = checked
      ? [...filtros.categorias, categoria]
      : filtros.categorias.filter(c => c !== categoria);
    
    const novosFiltros = { ...filtros, categorias: novasCategorias };
    setFiltros(novosFiltros);
  };

  const handleSupermercadoChange = (supermercadoId: string, checked: boolean) => {
    const novosSupermercados = checked
      ? [...filtros.supermercados, supermercadoId]
      : filtros.supermercados.filter(s => s !== supermercadoId);
    
    const novosFiltros = { ...filtros, supermercados: novosSupermercados };
    setFiltros(novosFiltros);
  };

  const handlePrecoChange = (valores: number[]) => {
    const novosFiltros = { 
      ...filtros, 
      precoMin: valores[0], 
      precoMax: valores[1] 
    };
    setFiltros(novosFiltros);
  };

  const handleOrdenacaoChange = (ordenacao: FiltrosAtivos['ordenacao']) => {
    const novosFiltros = { ...filtros, ordenacao };
    setFiltros(novosFiltros);
  };

  const handleAplicarFiltros = () => {
    onFiltrosChange(filtros);
    onClose();
  };

  const handleLimparFiltros = () => {
    const filtrosLimpos: FiltrosAtivos = {
      categorias: [],
      supermercados: [],
      precoMin: 0,
      precoMax: 100,
      apenasPromocoes: false,
      apenasProximosVencimento: false,
      ordenacao: 'relevancia'
    };
    setFiltros(filtrosLimpos);
  };

  const contadorFiltros = filtros.categorias.length + 
                         filtros.supermercados.length + 
                         (filtros.apenasPromocoes ? 1 : 0) + 
                         (filtros.apenasProximosVencimento ? 1 : 0);

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50">
      <div className="fixed inset-y-0 right-0 w-full max-w-md bg-background border-l shadow-xl">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              <h2 className="text-lg font-semibold">Filtros Avançados</h2>
              {contadorFiltros > 0 && (
                <Badge variant="secondary">{contadorFiltros}</Badge>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Conteúdo dos Filtros */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* Ordenação */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Ordenar por
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {opcoesOrdenacao.map((opcao) => {
                  const Icon = opcao.icon;
                  return (
                    <Button
                      key={opcao.value}
                      variant={filtros.ordenacao === opcao.value ? "default" : "outline"}
                      size="sm"
                      className="w-full justify-start gap-2"
                      onClick={() => handleOrdenacaoChange(opcao.value as FiltrosAtivos['ordenacao'])}
                    >
                      <Icon className="h-4 w-4" />
                      {opcao.label}
                    </Button>
                  );
                })}
              </CardContent>
            </Card>

            {/* Faixa de Preço */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <TrendingDown className="h-4 w-4" />
                  Faixa de Preço
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="px-2">
                  <Slider
                    value={[filtros.precoMin, filtros.precoMax]}
                    onValueChange={handlePrecoChange}
                    max={100}
                    min={0}
                    step={1}
                    className="w-full"
                  />
                </div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>R$ {filtros.precoMin.toFixed(2)}</span>
                  <span>R$ {filtros.precoMax.toFixed(2)}</span>
                </div>
              </CardContent>
            </Card>

            {/* Supermercados */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Store className="h-4 w-4" />
                  Supermercados
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {supermercados.map((supermercado) => (
                  <div key={supermercado.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`super-${supermercado.id}`}
                      checked={filtros.supermercados.includes(supermercado.id)}
                      onCheckedChange={(checked) => 
                        handleSupermercadoChange(supermercado.id, checked as boolean)
                      }
                    />
                    <label
                      htmlFor={`super-${supermercado.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {supermercado.nome}
                    </label>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Categorias */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Categorias
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto">
                  {categoriasMock.map((categoria) => (
                    <div key={categoria} className="flex items-center space-x-2">
                      <Checkbox
                        id={`cat-${categoria}`}
                        checked={filtros.categorias.includes(categoria)}
                        onCheckedChange={(checked) => 
                          handleCategoriaChange(categoria, checked as boolean)
                        }
                      />
                      <label
                        htmlFor={`cat-${categoria}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        {categoria}
                      </label>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Filtros Especiais */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Filtros Especiais
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="promocoes"
                    checked={filtros.apenasPromocoes}
                    onCheckedChange={(checked) => 
                      setFiltros({...filtros, apenasPromocoes: checked as boolean})
                    }
                  />
                  <label
                    htmlFor="promocoes"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Apenas promoções
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="vencimento"
                    checked={filtros.apenasProximosVencimento}
                    onCheckedChange={(checked) => 
                      setFiltros({...filtros, apenasProximosVencimento: checked as boolean})
                    }
                  />
                  <label
                    htmlFor="vencimento"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Próximos ao vencimento
                  </label>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Footer com Ações */}
          <div className="border-t p-4 space-y-3">
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleLimparFiltros} className="flex-1">
                Limpar
              </Button>
              <Button onClick={handleAplicarFiltros} className="flex-1">
                Aplicar Filtros
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}