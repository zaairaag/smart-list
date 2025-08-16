
import React, { useState, useEffect } from 'react';
import { getServiceDataOrNull } from '@/utils/serviceHelpers';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ofertaService, OfertaAdmin, OfertaCompleta } from "@/services/ofertaService";
import { supermercadoService } from "@/services/supermercadoService";
import { produtoService } from "@/services/produtoService";
import { useFormChanges } from "@/hooks/useFormChanges";
import { ConfirmacaoMudancasModal } from "./ConfirmacaoMudancasModal";
import { ArrowLeft, Save, Image, Upload, X, AlertTriangle, Edit } from "lucide-react";
import { formatCurrency } from "@/utils/formatters";
import { formatDateTimeForInput, validateFutureDateTime } from "@/utils/ofertaUtils";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/utils/logger";

interface OfertaFormProps {
  oferta?: OfertaCompleta | null;
  onSave: () => void;
  onCancel: () => void;
  open?: boolean;
  loading?: boolean;
}

const CATEGORIAS_SUGERIDAS = [
  "Laticínios", "Carnes e Aves", "Açougue e Peixaria", "Padaria", 
  "Bebidas", "Higiene", "Limpeza", "Mercearia", "Congelados", 
  "Frutas e Verduras", "Perfumaria", "Pet Shop"
];

const UNIDADES_SUGERIDAS = [
  { sigla: "un", nome: "Unidade" },
  { sigla: "kg", nome: "Quilograma" },
  { sigla: "g", nome: "Grama" },
  { sigla: "L", nome: "Litro" },
  { sigla: "ml", nome: "Mililitro" },
  { sigla: "pack", nome: "Pack" },
  { sigla: "cx", nome: "Caixa" }
];

export function OfertaFormSimplificado({ oferta, onSave, onCancel, open = true, loading: externalLoading = false }: OfertaFormProps) {
  const [formData, setFormData] = useState({
    // Dados do produto
    nome_produto: "",
    categoria: "",
    unidade: "un",
    marca: "",
    codigo_barras: "",
    
    // Dados da oferta
    supermercado_id: "",
    preco_original: 0,
    preco_oferta: 0,
    data_inicio: new Date().toISOString().split('T')[0],
    data_fim: "",
    destaque: false,
    ativo: true,
    quantidade_disponivel: undefined as number | undefined,
  });

  const [supermercados, setSupermercados] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [descontoCalculado, setDescontoCalculado] = useState(0);
  const [imagemPreview, setImagemPreview] = useState<string | null>(null);
  const [imagemFile, setImagemFile] = useState<File | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showConfirmacao, setShowConfirmacao] = useState(false);
  const { toast } = useToast();

  // Hook para detectar mudanças
  const {
    temMudancas,
    mudancasProduto,
    mudancasOferta,
    precisaConfirmacao,
    outrasOfertas,
    getFieldLabel
  } = useFormChanges(oferta, formData);

  useEffect(() => {
    carregarSupermercados();
  }, []);

  // Função para converter data ISO para formato de input date
  const formatDateForInput = (dateString: string | null | undefined) => {
    if (!dateString) return "";
    try {
      // Se já está no formato YYYY-MM-DD, retorna como está
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString;
      }
      
      // Caso contrário, tenta converter
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        logger.error('Data inválida', { dateString });
        return "";
      }
      return date.toISOString().split('T')[0];
    } catch (error) {
      logger.error('Erro ao formatar data', { error, dateString });
      return "";
    }
  };

  useEffect(() => {
    if (oferta && oferta.id && oferta.produtos && oferta.supermercados) {

      const novoFormData = {
        nome_produto: oferta.produtos.nome || "",
        categoria: oferta.produtos.categoria || "",
        unidade: oferta.produtos.unidade || "un",
        marca: oferta.produtos.marca || "",
        codigo_barras: oferta.produtos.codigo_barras || "",
        supermercado_id: oferta.supermercado_id || "",
        preco_original: Number(oferta.preco_original) || 0,
        preco_oferta: Number(oferta.preco_oferta) || 0,
        data_inicio: formatDateForInput(oferta.data_inicio),
        data_fim: formatDateTimeForInput(oferta.data_fim),
        destaque: Boolean(oferta.destaque),
        ativo: oferta.ativo !== undefined ? Boolean(oferta.ativo) : true,
        quantidade_disponivel: oferta.quantidade_disponivel || undefined,
      };
      
      setFormData(novoFormData);
      
      // Carregar imagem existente se houver
      if (oferta.imagem_url) {
        setImagemPreview(oferta.imagem_url);
      }
    } else if (!oferta || !oferta.id) {
      // Reset para nova oferta
      setFormData({
        nome_produto: "",
        categoria: "",
        unidade: "un",
        marca: "",
        codigo_barras: "",
        supermercado_id: "",
        preco_original: 0,
        preco_oferta: 0,
        data_inicio: new Date().toISOString().split('T')[0],
        data_fim: "",
        destaque: false,
        ativo: true,
        quantidade_disponivel: undefined,
      });
      
      // Limpar estados de imagem
      setImagemPreview(null);
      setImagemFile(null);
    }
  }, [oferta]);

  useEffect(() => {
    // Calcular desconto automaticamente
    if (formData.preco_original > 0 && formData.preco_oferta > 0) {
      const desconto = Math.round(((formData.preco_original - formData.preco_oferta) / formData.preco_original) * 100);
      setDescontoCalculado(desconto);
    } else {
      setDescontoCalculado(0);
    }
  }, [formData.preco_original, formData.preco_oferta]);


  const carregarSupermercados = async () => {
    try {
      const data = await supermercadoService.getAll();
      setSupermercados(data || []);
    } catch (error) {
      logger.error('Erro ao carregar supermercados', error);
    }
  };


  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validar tipo de arquivo
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast({
        title: "Erro",
        description: "Apenas arquivos JPG, PNG ou WEBP são permitidos.",
        variant: "destructive",
      });
      return;
    }

    // Validar tamanho (2MB = 2 * 1024 * 1024 bytes)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "Erro",
        description: "A imagem deve ter no máximo 2MB.",
        variant: "destructive",
      });
      return;
    }

    setImagemFile(file);
    
    // Criar preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagemPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImagemFile(null);
    setImagemPreview(null);
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imagemFile) return null;

    setUploadingImage(true);
    try {
      const fileExt = imagemFile.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('ofertas-images')
        .upload(filePath, imagemFile);

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from('ofertas-images')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error: any) {
      logger.error('Erro ao fazer upload da imagem', error);
      toast({
        title: "Erro",
        description: "Erro ao fazer upload da imagem: " + error.message,
        variant: "destructive",
      });
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validações básicas
    if (!formData.nome_produto.trim()) {
      toast({
        title: "Erro",
        description: "Nome do produto é obrigatório.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.categoria.trim()) {
      toast({
        title: "Erro",
        description: "Categoria é obrigatória.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.supermercado_id) {
      toast({
        title: "Erro",
        description: "Supermercado é obrigatório.",
        variant: "destructive",
      });
      return;
    }

    if (formData.preco_oferta >= formData.preco_original) {
      toast({
        title: "Erro",
        description: "O preço da oferta deve ser menor que o preço original.",
        variant: "destructive",
      });
      return;
    }

    if (formData.data_fim && !validateFutureDateTime(formData.data_fim)) {
      toast({
        title: "Erro",
        description: "A data de expiração deve ser no futuro.",
        variant: "destructive",
      });
      return;
    }

    // Verificar se precisa de confirmação para mudanças no produto
    if (oferta && precisaConfirmacao) {
      setShowConfirmacao(true);
      return;
    }

    // Proceder com salvamento
    await executarSalvamento();
  };

  const executarSalvamento = async () => {
    setLoading(true);
    setShowConfirmacao(false);
    
    try {
      let produto_id: string;
      let imagemUrl: string | null = null;

      // Fazer upload da imagem se houver uma
      if (imagemFile) {
        imagemUrl = await uploadImage();
        if (!imagemUrl) {
          return;
        }
      }
      
      if (!oferta) {
        // Criar novo produto
        const novoProdutoResult = await produtoService.criarProduto({
          nome: formData.nome_produto,
          categoria: formData.categoria,
          unidade: formData.unidade,
          marca: formData.marca || undefined,
          codigo_barras: formData.codigo_barras || undefined
        });
        const novoProduto = getServiceDataOrNull(novoProdutoResult);
        if (!novoProduto) throw new Error('Erro ao criar produto');
        produto_id = novoProduto.id;
      } else {
        produto_id = oferta.produto_id;
        
        // Se há mudanças no produto, atualizar primeiro
        if (mudancasProduto.length > 0) {
          await produtoService.atualizarProduto(produto_id, {
            nome: formData.nome_produto,
            categoria: formData.categoria,
            unidade: formData.unidade,
            marca: formData.marca || undefined,
            codigo_barras: formData.codigo_barras || undefined
          });
        }
      }

      // Preparar dados da oferta
      const dadosOferta: OfertaAdmin = {
        produto_id,
        supermercado_id: formData.supermercado_id,
        preco_original: formData.preco_original,
        preco_oferta: formData.preco_oferta,
        data_inicio: formData.data_inicio,
        data_fim: formData.data_fim || undefined,
        destaque: formData.destaque,
        ativo: formData.ativo,
        quantidade_disponivel: formData.quantidade_disponivel,
        ...(imagemUrl && { imagem_url: imagemUrl })
      };
      
      // Atualizar ou criar oferta
      if (oferta?.id) {
        await ofertaService.atualizarOferta(oferta.id, dadosOferta);
        
        // Mensagem inteligente baseada no que foi alterado
        let mensagem = "Oferta atualizada com sucesso.";
        if (mudancasProduto.length > 0 && mudancasOferta) {
          mensagem = "Produto e oferta atualizados com sucesso.";
        } else if (mudancasProduto.length > 0) {
          mensagem = "Produto atualizado com sucesso.";
        } else if (mudancasOferta) {
          mensagem = "Preços da oferta atualizados com sucesso.";
        }
        
        toast({
          title: "Sucesso",
          description: mensagem,
        });
      } else {
        await ofertaService.criarOferta(dadosOferta);
        toast({
          title: "Sucesso",
          description: "Oferta criada com sucesso.",
        });
      }
      
      onSave();
    } catch (error: any) {
      logger.error('Erro ao salvar oferta', error);
      toast({
        title: "Erro",
        description: error.message || "Erro ao salvar oferta.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const supermercadoSelecionado = supermercados.find(s => s.id === formData.supermercado_id);

  // Mostrar loading se os dados estão sendo carregados externamente
  if (externalLoading) {
    return (
      <Dialog open={open} onOpenChange={onCancel}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-center h-64">
            <div className="text-lg">Carregando dados da oferta...</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Se está editando mas ainda não tem dados completos, mostrar loading
  if (oferta && oferta.id && (!oferta.produtos || !oferta.supermercados)) {
    return (
      <Dialog open={open} onOpenChange={onCancel}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-center h-64">
            <div className="text-lg">Processando dados da oferta...</div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onCancel}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {oferta ? <Edit className="h-5 w-5" /> : <Save className="h-5 w-5" />}
            {oferta ? "Editar Oferta" : "Nova Oferta"}
            {temMudancas && (
              <Badge variant="secondary" className="ml-auto">
                {mudancasProduto.length > 0 && mudancasOferta ? "Produto + Oferta" :
                 mudancasProduto.length > 0 ? "Produto" : "Oferta"} alterado
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            {oferta ? "Edite os dados da oferta e do produto" : "Crie uma nova oferta promocional"}
            {temMudancas && (
              <div className="flex items-center gap-2 mt-2 p-2 bg-muted rounded">
                <AlertTriangle className="h-4 w-4 text-warning" />
                <span className="text-sm">
                  {precisaConfirmacao ? 
                    "Mudanças no produto afetarão outras ofertas" :
                    "Mudanças detectadas na oferta"}
                </span>
              </div>
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Dados do Produto */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Dados do Produto</CardTitle>
                <CardDescription>Informações básicas do produto</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Label htmlFor="nome_produto">Nome do Produto *</Label>
                  <Input
                    id="nome_produto"
                    placeholder="Ex: Leite UHT Integral 1L"
                    value={formData.nome_produto}
                    onChange={(e) => setFormData({...formData, nome_produto: e.target.value})}
                    required
                  />
                  
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="categoria">Categoria *</Label>
                    <Select value={formData.categoria} onValueChange={(value) => setFormData({...formData, categoria: value})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIAS_SUGERIDAS.map(categoria => (
                          <SelectItem key={categoria} value={categoria}>
                            {categoria}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="unidade">Unidade *</Label>
                    <Select value={formData.unidade} onValueChange={(value) => setFormData({...formData, unidade: value})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Unidade" />
                      </SelectTrigger>
                      <SelectContent>
                        {UNIDADES_SUGERIDAS.map(unidade => (
                          <SelectItem key={unidade.sigla} value={unidade.sigla}>
                            {unidade.nome} ({unidade.sigla})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="marca">Marca</Label>
                    <Input
                      id="marca"
                      placeholder="Ex: Nestlé"
                      value={formData.marca}
                      onChange={(e) => setFormData({...formData, marca: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="codigo_barras">Código de Barras</Label>
                    <Input
                      id="codigo_barras"
                      placeholder="EAN/UPC"
                      value={formData.codigo_barras}
                      onChange={(e) => setFormData({...formData, codigo_barras: e.target.value})}
                    />
                  </div>
                </div>

                {/* Campo de Upload de Imagem */}
                <div>
                  <Label htmlFor="imagem_produto">Imagem do Produto (Opcional)</Label>
                  <p className="text-sm text-muted-foreground mb-2">
                    Formatos: JPG, PNG, WEBP • Máximo: 2MB
                  </p>
                  
                  {imagemPreview ? (
                    <div className="space-y-3">
                      <div className="relative inline-block">
                        <img
                          src={imagemPreview}
                          alt="Preview"
                          className="w-32 h-32 object-cover rounded-lg border"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={removeImage}
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="flex gap-2">
                        <Label
                          htmlFor="imagem_produto"
                          className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 text-sm bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
                        >
                          <Image className="h-4 w-4" />
                          Trocar Imagem
                        </Label>
                        <Input
                          id="imagem_produto"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleImageChange}
                          className="hidden"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <Label
                        htmlFor="imagem_produto"
                        className="cursor-pointer flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <Upload className="h-8 w-8 text-gray-400" />
                          <span className="text-sm text-gray-500">
                            Clique para enviar uma imagem
                          </span>
                        </div>
                      </Label>
                      <Input
                        id="imagem_produto"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Dados da Promoção */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Dados da Promoção</CardTitle>
                <CardDescription>Preços e descontos da oferta</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="preco_original">Preço Original (R$) *</Label>
                    <Input
                      id="preco_original"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.preco_original}
                      onChange={(e) => setFormData({...formData, preco_original: parseFloat(e.target.value) || 0})}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="preco_oferta">Preço Oferta (R$) *</Label>
                    <Input
                      id="preco_oferta"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.preco_oferta}
                      onChange={(e) => setFormData({...formData, preco_oferta: parseFloat(e.target.value) || 0})}
                      required
                    />
                  </div>
                </div>

                {descontoCalculado > 0 && (
                  <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="text-center">
                      <p className="text-sm text-green-600 font-medium">Desconto</p>
                      <p className="text-2xl font-bold text-green-700">{descontoCalculado}%</p>
                      <p className="text-sm text-green-600">
                        Economia: {formatCurrency(formData.preco_original - formData.preco_oferta)}
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="quantidade_disponivel">Quantidade Disponível</Label>
                  <Input
                    id="quantidade_disponivel"
                    type="number"
                    min="0"
                    placeholder="Opcional"
                    value={formData.quantidade_disponivel || ""}
                    onChange={(e) => setFormData({...formData, quantidade_disponivel: e.target.value ? parseInt(e.target.value) : undefined})}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Local e Período */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Local e Período</CardTitle>
                <CardDescription>Onde e quando a oferta é válida</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="supermercado_id">Supermercado *</Label>
                  <Select value={formData.supermercado_id} onValueChange={(value) => setFormData({...formData, supermercado_id: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um supermercado" />
                    </SelectTrigger>
                    <SelectContent>
                      {supermercados.map(supermercado => (
                        <SelectItem key={supermercado.id} value={supermercado.id}>
                          {supermercado.nome}
                          {supermercado.cidade && ` - ${supermercado.cidade}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {supermercadoSelecionado && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {supermercadoSelecionado.endereco && `${supermercadoSelecionado.endereco}`}
                      {supermercadoSelecionado.cidade && `, ${supermercadoSelecionado.cidade}`}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="data_inicio">Data de Início *</Label>
                    <Input
                      id="data_inicio"
                      type="date"
                      value={formData.data_inicio}
                      onChange={(e) => setFormData({...formData, data_inicio: e.target.value})}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="data_fim">Data e Hora de Expiração</Label>
                    <Input
                      id="data_fim"
                      type="datetime-local"
                      value={formData.data_fim}
                      onChange={(e) => setFormData({...formData, data_fim: e.target.value})}
                      min={new Date().toISOString().slice(0, 16)}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Deixe vazio para oferta sem prazo definido
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Configurações */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Configurações</CardTitle>
                <CardDescription>Opções da oferta</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Oferta em Destaque</Label>
                    <p className="text-sm text-muted-foreground">
                      Aparece primeiro na listagem
                    </p>
                  </div>
                  <Switch
                    checked={formData.destaque}
                    onCheckedChange={(checked) => setFormData({...formData, destaque: checked})}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Oferta Ativa</Label>
                    <p className="text-sm text-muted-foreground">
                      Visível para os clientes
                    </p>
                  </div>
                  <Switch
                    checked={formData.ativo}
                    onCheckedChange={(checked) => setFormData({...formData, ativo: checked})}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Botões de Ação */}
          <div className="flex justify-end space-x-4 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              <Save className="h-4 w-4 mr-2" />
              {loading ? "Salvando..." : oferta ? "Atualizar Oferta" : "Criar Oferta"}
            </Button>
          </div>
        </form>
      </DialogContent>

      {/* Modal de confirmação para mudanças no produto */}
      <ConfirmacaoMudancasModal
        open={showConfirmacao}
        onConfirm={executarSalvamento}
        onCancel={() => setShowConfirmacao(false)}
        mudancasProduto={mudancasProduto}
        outrasOfertas={outrasOfertas}
        getFieldLabel={getFieldLabel}
      />
    </Dialog>
  );
}
