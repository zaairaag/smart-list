import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Plus, Edit2, Trash2, GripVertical, ArrowLeft } from 'lucide-react';
import { unidadeService, Unidade } from '@/services/unidadeService';
import { toast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';

export default function UnidadesPage() {
  const navigate = useNavigate();
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogAberto, setDialogAberto] = useState(false);
  const [unidadeEditando, setUnidadeEditando] = useState<Unidade | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    sigla: '',
    descricao: '',
    ativo: true,
    ordem: 0
  });

  useEffect(() => {
    carregarUnidades();
  }, []);

  const carregarUnidades = async () => {
    try {
      setLoading(true);
      const data = await unidadeService.buscarTodasUnidades();
      setUnidades(data);
    } catch (error) {
      console.error('Erro ao carregar unidades:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as unidades.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const abrirDialog = (unidade?: Unidade) => {
    if (unidade) {
      setUnidadeEditando(unidade);
      setFormData({
        nome: unidade.nome,
        sigla: unidade.sigla,
        descricao: unidade.descricao || '',
        ativo: unidade.ativo,
        ordem: unidade.ordem
      });
    } else {
      setUnidadeEditando(null);
      setFormData({
        nome: '',
        sigla: '',
        descricao: '',
        ativo: true,
        ordem: unidades.length + 1
      });
    }
    setDialogAberto(true);
  };

  const fecharDialog = () => {
    setDialogAberto(false);
    setUnidadeEditando(null);
    setFormData({
      nome: '',
      sigla: '',
      descricao: '',
      ativo: true,
      ordem: 0
    });
  };

  const salvarUnidade = async () => {
    try {
      if (!formData.nome.trim() || !formData.sigla.trim()) {
        toast({
          title: "Erro",
          description: "Nome e sigla são obrigatórios.",
          variant: "destructive",
        });
        return;
      }

      if (unidadeEditando) {
        await unidadeService.atualizarUnidade(unidadeEditando.id, formData);
        toast({
          title: "Sucesso",
          description: "Unidade atualizada com sucesso!",
        });
      } else {
        await unidadeService.criarUnidade(formData);
        toast({
          title: "Sucesso",
          description: "Unidade criada com sucesso!",
        });
      }

      fecharDialog();
      carregarUnidades();
    } catch (error: any) {
      console.error('Erro ao salvar unidade:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível salvar a unidade.",
        variant: "destructive",
      });
    }
  };

  const excluirUnidade = async (unidade: Unidade) => {
    try {
      await unidadeService.excluirUnidade(unidade.id);
      toast({
        title: "Sucesso",
        description: "Unidade excluída com sucesso!",
      });
      carregarUnidades();
    } catch (error: any) {
      console.error('Erro ao excluir unidade:', error);
      toast({
        title: "Erro",
        description: error.message || "Não foi possível excluir a unidade.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-64"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin')}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Gestão de Unidades</h1>
            <p className="text-muted-foreground">
              Gerencie as unidades de medida dos produtos
            </p>
          </div>
        </div>

        <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
          <DialogTrigger asChild>
            <Button onClick={() => abrirDialog()} className="gap-2">
              <Plus className="h-4 w-4" />
              Nova Unidade
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {unidadeEditando ? 'Editar Unidade' : 'Nova Unidade'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="nome">Nome *</Label>
                <Input
                  id="nome"
                  value={formData.nome}
                  onChange={(e) => setFormData(prev => ({ ...prev, nome: e.target.value }))}
                  placeholder="Nome da unidade (ex: Quilograma)"
                />
              </div>
              <div>
                <Label htmlFor="sigla">Sigla *</Label>
                <Input
                  id="sigla"
                  value={formData.sigla}
                  onChange={(e) => setFormData(prev => ({ ...prev, sigla: e.target.value }))}
                  placeholder="Sigla da unidade (ex: kg)"
                />
              </div>
              <div>
                <Label htmlFor="descricao">Descrição</Label>
                <Textarea
                  id="descricao"
                  value={formData.descricao}
                  onChange={(e) => setFormData(prev => ({ ...prev, descricao: e.target.value }))}
                  placeholder="Descrição da unidade"
                />
              </div>
              <div>
                <Label htmlFor="ordem">Ordem</Label>
                <Input
                  id="ordem"
                  type="number"
                  value={formData.ordem}
                  onChange={(e) => setFormData(prev => ({ ...prev, ordem: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="ativo"
                  checked={formData.ativo}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, ativo: checked }))}
                />
                <Label htmlFor="ativo">Unidade ativa</Label>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={fecharDialog}>
                  Cancelar
                </Button>
                <Button onClick={salvarUnidade}>
                  {unidadeEditando ? 'Atualizar' : 'Criar'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Unidades ({unidades.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {unidades.map((unidade) => (
              <div
                key={unidade.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50"
              >
                <div className="flex items-center gap-4">
                  <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{unidade.nome}</h3>
                      <Badge variant="outline">{unidade.sigla}</Badge>
                      <Badge variant={unidade.ativo ? "default" : "secondary"}>
                        {unidade.ativo ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                    {unidade.descricao && (
                      <p className="text-sm text-muted-foreground">
                        {unidade.descricao}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Ordem: {unidade.ordem}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => abrirDialog(unidade)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                        <AlertDialogDescription>
                          Tem certeza que deseja excluir a unidade "{unidade.nome}"?
                          Esta ação não pode ser desfeita e só é possível se a unidade
                          não estiver sendo utilizada por nenhum produto.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => excluirUnidade(unidade)}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            ))}

            {unidades.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <p>Nenhuma unidade encontrada.</p>
                <Button
                  variant="outline"
                  onClick={() => abrirDialog()}
                  className="mt-4"
                >
                  Criar primeira unidade
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}