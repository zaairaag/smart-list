import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { supermercadoService } from "@/services/supermercadoService";
import { SupermercadoForm } from "@/components/admin/SupermercadoForm";
import { Supermercado } from "@/types";
import { 
  Plus,
  Search,
  Store,
  Edit,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ArrowLeft,
  Loader2
} from "lucide-react";
import { Link } from "react-router-dom";

export default function SupermercadosPage() {
  const [supermercados, setSupermercados] = useState<Supermercado[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSupermercado, setSelectedSupermercado] = useState<Supermercado | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  
  const { toast } = useToast();

  // Carregar supermercados
  const loadSupermercados = async () => {
    try {
      setLoading(true);
      const data = await supermercadoService.getAll();
      setSupermercados(data);
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao carregar supermercados",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSupermercados();
  }, []);

  // Filtrar supermercados por pesquisa
  const filteredSupermercados = supermercados.filter(supermercado =>
    supermercado.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supermercado.endereco?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Criar supermercado
  const handleCreate = async (data: Omit<Supermercado, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      await supermercadoService.create(data);
      toast({
        title: "Sucesso",
        description: "Supermercado criado com sucesso"
      });
      setShowForm(false);
      loadSupermercados();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao criar supermercado",
        variant: "destructive"
      });
    }
  };

  // Editar supermercado
  const handleEdit = async (data: Omit<Supermercado, 'id' | 'created_at' | 'updated_at'>) => {
    if (!selectedSupermercado) return;
    
    try {
      await supermercadoService.update(selectedSupermercado.id, data);
      toast({
        title: "Sucesso",
        description: "Supermercado atualizado com sucesso"
      });
      setShowForm(false);
      setSelectedSupermercado(null);
      loadSupermercados();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao atualizar supermercado",
        variant: "destructive"
      });
    }
  };

  // Alternar status
  const handleToggleStatus = async (id: string) => {
    try {
      setActionLoading(id);
      await supermercadoService.toggleAtivo(id);
      toast({
        title: "Sucesso",
        description: "Status alterado com sucesso"
      });
      loadSupermercados();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao alterar status",
        variant: "destructive"
      });
    } finally {
      setActionLoading(null);
    }
  };

  // Deletar supermercado
  const handleDelete = async (id: string) => {
    try {
      setActionLoading(id);
      await supermercadoService.delete(id);
      toast({
        title: "Sucesso",
        description: "Supermercado excluído com sucesso"
      });
      setDeleteConfirm(null);
      loadSupermercados();
    } catch (error) {
      toast({
        title: "Erro", 
        description: "Erro ao excluir supermercado",
        variant: "destructive"
      });
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit', 
      year: 'numeric'
    }).format(new Date(dateString));
  };

  const formatHorario = (abertura?: string, fechamento?: string) => {
    if (abertura && fechamento) {
      return `${abertura} - ${fechamento}`;
    }
    return '';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link to="/admin">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar ao Painel
                </Button>
              </Link>
              <div className="flex items-center space-x-2">
                <Store className="h-6 w-6 text-primary" />
                <h1 className="text-xl font-bold">Gestão de Supermercados</h1>
              </div>
            </div>
            
            <Dialog open={showForm} onOpenChange={setShowForm}>
              <DialogTrigger asChild>
                <Button onClick={() => setSelectedSupermercado(null)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Supermercado
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>
                    {selectedSupermercado ? 'Editar Supermercado' : 'Novo Supermercado'}
                  </DialogTitle>
                  <DialogDescription>
                    {selectedSupermercado 
                      ? 'Edite as informações do supermercado'
                      : 'Adicione um novo supermercado parceiro'
                    }
                  </DialogDescription>
                </DialogHeader>
                <SupermercadoForm
                  supermercado={selectedSupermercado}
                  onSubmit={selectedSupermercado ? handleEdit : handleCreate}
                  onCancel={() => {
                    setShowForm(false);
                    setSelectedSupermercado(null);
                  }}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Supermercados</CardTitle>
              <Store className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{supermercados.length}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Supermercados Ativos</CardTitle>
              <ToggleRight className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {supermercados.filter(s => s.ativo).length}
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Supermercados Inativos</CardTitle>
              <ToggleLeft className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {supermercados.filter(s => !s.ativo).length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Pesquisar por nome ou endereço..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>Supermercados Cadastrados</CardTitle>
            <CardDescription>
              {filteredSupermercados.length} supermercado(s) encontrado(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Localização</TableHead>
                    <TableHead>Contato</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data Criação</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSupermercados.map((supermercado) => (
                    <TableRow key={supermercado.id}>
                      <TableCell>
                        <div className="flex items-center space-x-3">
                          {supermercado.logo_url && (
                            <img 
                              src={supermercado.logo_url} 
                              alt={supermercado.nome}
                              className="w-8 h-8 rounded object-cover"
                            />
                          )}
                          <div>
                            <p className="font-medium">{supermercado.nome}</p>
                            {formatHorario(supermercado.horario_abertura, supermercado.horario_fechamento) && (
                              <p className="text-sm text-muted-foreground">
                                {formatHorario(supermercado.horario_abertura, supermercado.horario_fechamento)}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {supermercado.endereco && (
                            <p className="text-muted-foreground">{supermercado.endereco}</p>
                          )}
                          {supermercado.cidade && (
                            <p className="text-muted-foreground">{supermercado.cidade}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {supermercado.telefone && (
                          <p className="text-sm">{supermercado.telefone}</p>
                        )}
                        {supermercado.website && (
                          <a 
                            href={supermercado.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline"
                          >
                            Site
                          </a>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={supermercado.ativo ? "default" : "secondary"}>
                          {supermercado.ativo ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {formatDate(supermercado.created_at)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(supermercado.id)}
                            disabled={actionLoading === supermercado.id}
                          >
                            {actionLoading === supermercado.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : supermercado.ativo ? (
                              <ToggleLeft className="h-4 w-4" />
                            ) : (
                              <ToggleRight className="h-4 w-4" />
                            )}
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedSupermercado(supermercado);
                              setShowForm(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteConfirm(supermercado.id)}
                            disabled={actionLoading === supermercado.id}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  
                  {filteredSupermercados.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        {searchTerm ? 'Nenhum supermercado encontrado' : 'Nenhum supermercado cadastrado'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. O supermercado será permanentemente excluído 
              do sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteConfirm && handleDelete(deleteConfirm)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
