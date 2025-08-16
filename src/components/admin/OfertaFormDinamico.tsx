import React, { useState, useEffect } from 'react';
import { getServiceData, getServiceDataOrNull } from '@/utils/serviceHelpers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Package, Tag, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { pt } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { ofertaService, OfertaCompleta } from '@/services/ofertaService';
import { produtoService } from '@/services/produtoService';
import { supermercadoService } from '@/services/supermercadoService';
import { useToast } from '@/hooks/use-toast';

interface FormData {
  produto_id: string;
  produto_nome: string;
  produto_categoria: string;
  produto_unidade: string;
  produto_marca: string;
  produto_codigo_barras: string;
  produto_imagem_url: string;
  supermercado_id: string;
  preco_original: number;
  preco_oferta: number;
  desconto_percentual: number;
  data_fim: Date | null;
  destaque: boolean;
  ativo: boolean;
}

const CATEGORIAS_MOCK = [
  "Açoughe e Peixaria",
  "Bebidas",
  "Cereais e Grãos",
  "Congelados",
  "Doces e Sobremesas",
  "Frios e Laticínios",
  "Frutas e Verduras",
  "Higiene e Beleza",
  "Limpeza",
  "Mercearia",
  "Padaria",
  "Pet",
  "Outros"
];

const UNIDADES_MOCK = [
  "kg",
  "g",
  "litro",
  "ml",
  "unidade",
  "pacote",
  "caixa",
  "lata",
  "garrafa"
];

interface OfertaFormDinamicoProps {
  oferta?: OfertaCompleta | null;
  onSave: () => void;
  onCancel: () => void;
}

export function OfertaFormDinamico({ oferta, onSave, onCancel }: OfertaFormDinamicoProps) {
  const [formData, setFormData] = useState<FormData>({
    produto_id: '',
    produto_nome: '',
    produto_categoria: '',
    produto_unidade: '',
    produto_marca: '',
    produto_codigo_barras: '',
    produto_imagem_url: '',
    supermercado_id: '',
    preco_original: 0,
    preco_oferta: 0,
    desconto_percentual: 0,
    data_fim: null,
    destaque: false,
    ativo: true,
  });
  const [modoProduto, setModoProduto] = useState<'existente' | 'novo'>(oferta ? 'existente' : 'novo');
  const [produtos, setProdutos] = useState<any[]>([]);
  const [supermercados, setSupermercados] = useState<any[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [dadosOriginaisProduto, setDadosOriginaisProduto] = useState<any>(null);
  const { toast } = useToast();


  useEffect(() => {
    const fetchData = async () => {
      try {
        const [produtosResult, supermercadosData] = await Promise.all([
          produtoService.buscarProdutos(),
          supermercadoService.getAll()
        ]);
        setProdutos(getServiceData(produtosResult, []));
        setSupermercados(supermercadosData || []);

        if (oferta) {
          const dadosProduto = {
            nome: oferta.produtos.nome,
            categoria: oferta.produtos.categoria,
            unidade: oferta.produtos.unidade,
            marca: oferta.produtos.marca || '',
            codigo_barras: oferta.produtos.codigo_barras || '',
            imagem_url: (oferta.produtos as any).imagem_url || '',
          };
          
          setDadosOriginaisProduto(dadosProduto);
          
          setFormData({
            produto_id: oferta.produto_id,
            produto_nome: dadosProduto.nome,
            produto_categoria: dadosProduto.categoria,
            produto_unidade: dadosProduto.unidade,
            produto_marca: dadosProduto.marca,
            produto_codigo_barras: dadosProduto.codigo_barras,
            produto_imagem_url: dadosProduto.imagem_url,
            supermercado_id: oferta.supermercado_id,
            preco_original: oferta.preco_original,
            preco_oferta: oferta.preco_oferta,
            desconto_percentual: oferta.desconto_percentual,
            data_fim: oferta.data_fim ? new Date(oferta.data_fim) : null,
            destaque: oferta.destaque || false,
            ativo: oferta.ativo,
          });
        }
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
        toast({
          title: "Erro",
          description: "Erro ao carregar dados iniciais.",
          variant: "destructive",
        });
      }
    };

    fetchData();
  }, [oferta, toast]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleDateChange = (date: Date | undefined) => {
    setFormData(prev => ({
      ...prev,
      data_fim: date || null,
    }));
  };

  const handleSubmit = async () => {
    try {
      setSalvando(true);

      if (modoProduto === 'novo') {
        // Criar novo produto e oferta
        const novoProdutoResult = await produtoService.criarProduto({
          nome: formData.produto_nome,
          categoria: formData.produto_categoria,
          unidade: formData.produto_unidade,
          marca: formData.produto_marca,
          codigo_barras: formData.produto_codigo_barras,
          imagem_url: formData.produto_imagem_url,
        });

        const novoProduto = getServiceDataOrNull(novoProdutoResult);
        if (!novoProduto) throw new Error('Erro ao criar produto');

        await ofertaService.criarOferta({
          produto_id: novoProduto.id,
          supermercado_id: formData.supermercado_id,
          preco_original: formData.preco_original,
          preco_oferta: formData.preco_oferta,
          data_inicio: new Date().toISOString(),
          data_fim: formData.data_fim?.toISOString(),
          destaque: formData.destaque,
          ativo: formData.ativo,
        });

      } else {
        // Atualizar oferta existente
        if (oferta) {
          // Verificar se dados do produto foram alterados
          const dadosAtuaisProduto = {
            nome: formData.produto_nome,
            categoria: formData.produto_categoria,
            unidade: formData.produto_unidade,
            marca: formData.produto_marca,
            codigo_barras: formData.produto_codigo_barras,
            imagem_url: formData.produto_imagem_url,
          };

          const produtoAlterado = dadosOriginaisProduto && (
            dadosOriginaisProduto.nome !== dadosAtuaisProduto.nome ||
            dadosOriginaisProduto.categoria !== dadosAtuaisProduto.categoria ||
            dadosOriginaisProduto.unidade !== dadosAtuaisProduto.unidade ||
            dadosOriginaisProduto.marca !== dadosAtuaisProduto.marca ||
            dadosOriginaisProduto.codigo_barras !== dadosAtuaisProduto.codigo_barras ||
            dadosOriginaisProduto.imagem_url !== dadosAtuaisProduto.imagem_url
          );

          // Se produto foi alterado, atualizar tabela produtos
          if (produtoAlterado) {
            await produtoService.atualizarProduto(formData.produto_id, dadosAtuaisProduto);
          }

          // Atualizar oferta
          await ofertaService.atualizarOferta(oferta.id, {
            produto_id: formData.produto_id,
            supermercado_id: formData.supermercado_id,
            preco_original: formData.preco_original,
            preco_oferta: formData.preco_oferta,
            data_fim: formData.data_fim?.toISOString(),
            destaque: formData.destaque,
            ativo: formData.ativo,
          });
        }
      }

      toast({
        title: "Sucesso",
        description: oferta ? "Oferta atualizada com sucesso!" : "Oferta criada com sucesso!",
      });
      onSave();
    } catch (error) {
      console.error("Erro ao salvar oferta:", error);
      toast({
        title: "Erro",
        description: "Erro ao salvar oferta.",
        variant: "destructive",
      });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">
          {oferta ? 'Editar Oferta' : 'Nova Oferta'}
        </h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={salvando}>
            {salvando ? 'Salvando...' : oferta ? 'Atualizar' : 'Criar Oferta'}
          </Button>
        </div>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Coluna Esquerda - Produto */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Produto
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Tabs value={modoProduto} onValueChange={(value) => setModoProduto(value as "existente" | "novo")} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="existente">Produto Existente</TabsTrigger>
                  <TabsTrigger value="novo">Criar Produto</TabsTrigger>
                </TabsList>

                <TabsContent value="existente" className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="produto_id">Produto</Label>
                    <Select 
                      value={formData.produto_id} 
                      onValueChange={(value) => {
                        const produtoSelecionado = produtos.find(p => p.id === value);
                        if (produtoSelecionado) {
                          setFormData(prev => ({
                            ...prev,
                            produto_id: value,
                            produto_nome: produtoSelecionado.nome,
                            produto_categoria: produtoSelecionado.categoria,
                            produto_unidade: produtoSelecionado.unidade,
                            produto_marca: produtoSelecionado.marca || '',
                            produto_codigo_barras: produtoSelecionado.codigo_barras || '',
                            produto_imagem_url: produtoSelecionado.imagem_url || '',
                          }));
                        }
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecione um produto" />
                      </SelectTrigger>
                      <SelectContent>
                        {produtos.map(produto => (
                          <SelectItem key={produto.id} value={produto.id}>
                            {produto.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.produto_id && (
                    <div className="space-y-4">
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-sm font-medium text-muted-foreground mb-2">
                          ⚠️ Editando produto existente - alterações afetarão todas as ofertas deste produto
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="produto_nome_existente">Nome do Produto</Label>
                          <Input
                            type="text"
                            id="produto_nome_existente"
                            name="produto_nome"
                            value={formData.produto_nome}
                            onChange={handleChange}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="produto_marca_existente">Marca</Label>
                          <Input
                            type="text"
                            id="produto_marca_existente"
                            name="produto_marca"
                            value={formData.produto_marca}
                            onChange={handleChange}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="produto_categoria_existente">Categoria</Label>
                          <Select value={formData.produto_categoria} onValueChange={(value) => setFormData(prev => ({ ...prev, produto_categoria: value }))}>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Selecione a categoria" />
                            </SelectTrigger>
                            <SelectContent>
                              {CATEGORIAS_MOCK.map(categoria => (
                                <SelectItem key={categoria} value={categoria}>
                                  {categoria}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="produto_unidade_existente">Unidade</Label>
                          <Select value={formData.produto_unidade} onValueChange={(value) => setFormData(prev => ({ ...prev, produto_unidade: value }))}>
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Selecione a unidade" />
                            </SelectTrigger>
                            <SelectContent>
                              {UNIDADES_MOCK.map(unidade => (
                                <SelectItem key={unidade} value={unidade}>
                                  {unidade}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="produto_codigo_barras_existente">Código de Barras</Label>
                        <Input
                          type="text"
                          id="produto_codigo_barras_existente"
                          name="produto_codigo_barras"
                          value={formData.produto_codigo_barras}
                          onChange={handleChange}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="produto_imagem_url_existente">URL da Imagem</Label>
                        <Input
                          type="text"
                          id="produto_imagem_url_existente"
                          name="produto_imagem_url"
                          value={formData.produto_imagem_url}
                          onChange={handleChange}
                        />
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="novo" className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="produto_nome">Nome do Produto</Label>
                      <Input
                        type="text"
                        id="produto_nome"
                        name="produto_nome"
                        value={formData.produto_nome}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="produto_marca">Marca</Label>
                      <Input
                        type="text"
                        id="produto_marca"
                        name="produto_marca"
                        value={formData.produto_marca}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="produto_categoria">Categoria</Label>
                      <Select value={formData.produto_categoria} onValueChange={(value) => setFormData(prev => ({ ...prev, produto_categoria: value }))}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Selecione a categoria" />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIAS_MOCK.map(categoria => (
                            <SelectItem key={categoria} value={categoria}>
                              {categoria}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="produto_unidade">Unidade</Label>
                      <Select value={formData.produto_unidade} onValueChange={(value) => setFormData(prev => ({ ...prev, produto_unidade: value }))}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Selecione a unidade" />
                        </SelectTrigger>
                        <SelectContent>
                          {UNIDADES_MOCK.map(unidade => (
                            <SelectItem key={unidade} value={unidade}>
                              {unidade}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="produto_codigo_barras">Código de Barras</Label>
                    <Input
                      type="text"
                      id="produto_codigo_barras"
                      name="produto_codigo_barras"
                      value={formData.produto_codigo_barras}
                      onChange={handleChange}
                    />
                  </div>


                  <div className="space-y-2">
                    <Label htmlFor="produto_imagem_url">URL da Imagem</Label>
                    <Input
                      type="text"
                      id="produto_imagem_url"
                      name="produto_imagem_url"
                      value={formData.produto_imagem_url}
                      onChange={handleChange}
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Coluna Direita - Oferta */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="w-5 h-5" />
                Detalhes da Oferta
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="supermercado_id">Supermercado</Label>
                <Select value={formData.supermercado_id} onValueChange={(value) => setFormData(prev => ({ ...prev, supermercado_id: value }))}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Selecione um supermercado" />
                  </SelectTrigger>
                  <SelectContent>
                    {supermercados.map(supermercado => (
                      <SelectItem key={supermercado.id} value={supermercado.id}>
                        {supermercado.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="preco_original">Preço Original</Label>
                  <Input
                    type="number"
                    id="preco_original"
                    name="preco_original"
                    value={formData.preco_original}
                    onChange={handleChange}
                    step="0.01"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="preco_oferta">Preço da Oferta</Label>
                  <Input
                    type="number"
                    id="preco_oferta"
                    name="preco_oferta"
                    value={formData.preco_oferta}
                    onChange={handleChange}
                    step="0.01"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="desconto_percentual">Desconto (%)</Label>
                <Input
                  type="number"
                  id="desconto_percentual"
                  name="desconto_percentual"
                  value={formData.desconto_percentual}
                  onChange={handleChange}
                  step="0.01"
                />
              </div>

              <div className="space-y-2">
                <Label>Data de Fim</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !formData.data_fim && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.data_fim ? (
                        format(formData.data_fim, "PPP", { locale: pt })
                      ) : (
                        <span>Selecione a data</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.data_fim}
                      onSelect={handleDateChange}
                      disabled={(date) =>
                        date < new Date()
                      }
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex items-center justify-between space-x-2">
                <div className="space-y-1">
                  <Label htmlFor="destaque">Destaque</Label>
                  <p className="text-sm text-muted-foreground">
                    Marque para destacar esta oferta
                  </p>
                </div>
                <Switch
                  id="destaque"
                  name="destaque"
                  checked={formData.destaque}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, destaque: checked }))}
                />
              </div>

              <div className="flex items-center justify-between space-x-2">
                <div className="space-y-1">
                  <Label htmlFor="ativo">Ativo</Label>
                  <p className="text-sm text-muted-foreground">
                    Desative para remover esta oferta
                  </p>
                </div>
                <Switch
                  id="ativo"
                  name="ativo"
                  checked={formData.ativo}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, ativo: checked }))}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="w-5 h-5" />
              Pré-visualização
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">
                {modoProduto === 'novo' ? formData.produto_nome : produtos.find(p => p.id === formData.produto_id)?.nome}
              </h3>
              <p>
                {formData.preco_oferta} - {formData.supermercado_id}
              </p>
            </div>
          </CardContent>
        </Card>
      </form>

    </div>
  );
}
