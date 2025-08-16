
import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  Search, 
  Settings, 
  Users, 
  UserCheck, 
  Calendar, 
  ShoppingCart,
  Crown,
  Clock,
  Ban,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingDown,
  RotateCcw,
  Package,
  DollarSign,
  Target,
  RefreshCw,
  Shield,
  ChevronLeft,
  ChevronRight,
  UserX,
  ShieldCheck
} from 'lucide-react';
import { trialService, UserWithStatus } from '@/services/trialService';
import { useMultipleUsersEconomyCalculation } from '@/hooks/useEconomyCalculation';
import { EditarUsuarioModal } from '@/components/admin/EditarUsuarioModal';
import { UsuarioAdmin } from '@/services/usuariosService';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { supabase } from '@/integrations/supabase/client';

import { recalcularEconomiaUsuario, recalcularEconomiaTodos } from '@/services/economyService';
import { toast } from 'sonner';
import { formatCurrency } from '@/utils/formatters';
import { FILTER_OPTIONS, SUBSCRIPTION_STATUS } from '@/utils/constants';

// Mapeamento de status para exibição em português
const STATUS_LABELS = {
  admin: 'Administradores',
  premium: 'Assinantes Premium',
  testing: 'Usuários em Teste',
  trial_expired: 'Expirado',
  suspended: 'Bloqueados',
  unknown: 'Desconhecido'
};

const ACCOUNT_STATUS_LABELS = {
  active: 'Ativas',
  suspended: 'Suspensas',
  banned: 'Banidas'
};

// Função utilitária para gerar iniciais do nome
const getInitials = (name: string): string => {
  if (!name) return 'U';
  return name
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');
};

export default function UsuariosPage() {
  const [buscaInput, setBuscaInput] = useState(''); // Valor digitado pelo usuário
  const [busca, setBusca] = useState(''); // Valor usado na consulta (com debounce)
  const [usuarioSelecionado, setUsuarioSelecionado] = useState<UsuarioAdmin | null>(null);
  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [recalculandoEconomia, setRecalculandoEconomia] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  
  // Estados da paginação
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [usuariosPorPagina] = useState(10); // 10 usuários por página para melhor visualização
  
  // Filtros unificados
  const [filtroStatus, setFiltroStatus] = useState<string>('all'); // Filtro principal de status
  const [filtroContaStatus, setFiltroContaStatus] = useState<string>('all'); // Filtro de status da conta (ativa, suspensa)
  
  // Debounce para otimizar a busca - aguarda 500ms após parar de digitar
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setBusca(buscaInput);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [buscaInput]);
  
  const [usuarios, setUsuarios] = useState<UserWithStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchUsers = async (forceRefresh = false) => {
    setIsLoading(true);
    setError(null);
    try {
      // Usando o serviço unificado que retorna ServiceResult<TrialAnalytics>
      const result = await trialService.getTrialAnalytics(forceRefresh);
      // Verificar se houve erro no ServiceResult
      if (result.error) {
        throw new Error(result.error.message || 'Falha ao carregar usuários');
      }
      
      // Se não houve erro, result.data contém os dados
      if (result.data && result.data.users) {
        setUsuarios(result.data.users);
      } else {
        throw new Error('Dados de usuários não encontrados na resposta');
      }
    } catch (err) {
      setError(err as Error);
      toast.error('Erro ao carregar usuários', { description: (err as Error).message });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [refreshKey]); // Recarrega quando a chave de atualização muda

  // Listener de realtime para sincronização automática + Polling como fallback
  useEffect(() => {
    const channel = supabase
      .channel('admin-users-sync', {
        config: {
          broadcast: { self: true }
        }
      })
      .on(
        'postgres_changes',
        {
          event: '*', // Escutar todos os eventos (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          // Recarregar dados quando qualquer perfil for atualizado com forceRefresh
          refetch(true);
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          } else if (status === 'CHANNEL_ERROR') {
          }
      });

    // Teste de conectividade
    setTimeout(() => {
      }, 2000);

    // Polling como fallback - verifica atualizações a cada 30 segundos
    const pollingInterval = setInterval(() => {
      refetch(true);
    }, 30000); // 30 segundos

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollingInterval);
    };
  }, []);

  const refetch = (forceRefresh = false) => {
    if (forceRefresh) {
      fetchUsers(true);
    } else {
      setRefreshKey(prev => prev + 1);
    }
  };

  const { usersWithEconomy: usuariosComEconomia, isLoading: loadingEconomia } = useMultipleUsersEconomyCalculation(usuarios);

  // Aplicar filtros avançados
  const usuariosFiltrados = useMemo(() => {
    return usuariosComEconomia.filter(u => {
      // Filtro por nome/email
      const buscaLower = busca.toLowerCase();
      const correspondeBusca = buscaLower === '' || 
                             u.display_name?.toLowerCase().includes(buscaLower) || 
                             u.email?.toLowerCase().includes(buscaLower);

      if (!correspondeBusca) return false;

      // Filtro por Status Unificado
      if (filtroStatus !== 'all') {
        if (filtroStatus === 'admin' && u.status !== 'admin') return false;
        if (filtroStatus === 'premium' && u.status !== 'premium') return false;
        if (filtroStatus === 'testing' && u.status !== 'testing') return false;
        if (filtroStatus === 'trial_expired' && u.status !== 'trial_expired') return false;
      }

      // Filtro por Status da Conta (Ativa/Suspensa/Banida)
      if (filtroContaStatus !== 'all' && u.account_status !== filtroContaStatus) {
        return false;
      }

      return true;
    });
  }, [usuariosComEconomia, busca, filtroStatus, filtroContaStatus]);

  // Lógica de paginação
  const totalUsuariosFiltrados = usuariosFiltrados.length;
  const indiceUltimoUsuario = paginaAtual * usuariosPorPagina;
  const indicePrimeiroUsuario = indiceUltimoUsuario - usuariosPorPagina;
  const usuariosPaginados = usuariosFiltrados.slice(indicePrimeiroUsuario, indiceUltimoUsuario);

  // Reset da página quando filtros mudam
  useEffect(() => {
    setPaginaAtual(1);
  }, [busca, filtroStatus, filtroContaStatus]);

  const contadores = useMemo(() => {
    return {
      total: usuarios.length,
      admin: usuarios.filter(u => u.status === 'admin').length,
      premium: usuarios.filter(u => u.status === 'premium').length,
      testing: usuarios.filter(u => u.status === 'testing').length,
      trial_expired: usuarios.filter(u => u.status === 'trial_expired').length,
      suspended: usuarios.filter(u => u.account_status === 'suspended').length,
      banned: usuarios.filter(u => u.account_status === 'banned').length,
    };
  }, [usuarios]);

  // Extrair contadores para uso no JSX
  const totalUsuarios = contadores.total;
  const totalPremium = contadores.premium;
  const totalTesting = contadores.testing;
  const totalTrialExpired = contadores.trial_expired;
  const totalAdmins = contadores.admin;

  const handleRefreshData = () => {
    refetch();
  };

  const handleUsuarioAtualizado = () => {
    refetch();
    toast.success('Dados do usuário atualizados com sucesso');
  };

  const getAccountStatusBadge = (status: string | null) => {
    if (status === 'suspended') {
      return <Badge variant="destructive" className="text-xs"><Ban className="h-3 w-3 mr-1" />Suspensa</Badge>;
    }
    if (status === 'banned') {
      return <Badge variant="destructive" className="text-xs"><UserX className="h-3 w-3 mr-1" />Banida</Badge>;
    }
    return <Badge className="text-xs bg-green-100 text-green-800 hover:bg-green-200"><CheckCircle className="h-3 w-3 mr-1" />Ativa</Badge>;
  };

  const getStatusBadge = (usuario: UserWithStatus) => {
    switch (usuario.status) {
      case 'admin':
        return (
          <Badge className="flex items-center gap-1.5 whitespace-nowrap bg-purple-100 text-purple-800 hover:bg-purple-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span className="font-semibold">Admin Definitivo</span>
          </Badge>
        );
      case 'premium':
        return (
          <Badge className="flex items-center gap-1.5 bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
            <Crown className="h-3.5 w-3.5" />
            <span className="font-semibold">Plano Ativo</span>
          </Badge>
        );
      case 'suspended':
        return (
          <div className="flex flex-col items-start gap-1">
            <Badge variant="destructive" className="flex items-center gap-1.5">
              <Ban className="h-3.5 w-3.5" />
              <span className="font-semibold">Conta bloqueada</span>
            </Badge>
          </div>
        );
      case 'trial_expired':
        return (
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="flex items-center gap-1.5">
              <XCircle className="h-3.5 w-3.5" />
              <span className="font-semibold">Expirado</span>
            </Badge>
            {usuario.account_status === 'suspended' && (
              <span className="text-xs text-muted-foreground">Conta bloqueada</span>
            )}
          </div>
        );
      case 'testing': {
        const diasRestantes = usuario.trial_end_date ? Math.ceil((new Date(usuario.trial_end_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 0;
        return (
          <Badge className="flex items-center gap-1.5 bg-blue-100 text-blue-800 hover:bg-blue-200">
            <Clock className="h-3.5 w-3.5" />
            <span className="font-semibold">Período Trial ({diasRestantes > 0 ? `${diasRestantes} dias` : 'Finalizado'})</span>
          </Badge>
        );
      }
      default:
        return <Badge variant="secondary">Desconhecido</Badge>;
    }
  };

  // Função para converter UserWithStatus para UsuarioAdmin
  const convertToUsuarioAdmin = (usuario: UserWithStatus): UsuarioAdmin => {
    return {
      user_id: usuario.user_id,
      user_email: usuario.user_email || usuario.email || 'Email não disponível',
      display_name: usuario.display_name,
      email_personalizado: usuario.email || '',
      telefone: '',
      avatar_url: usuario.avatar_url,
      subscription_status: usuario.subscription_status,
      account_status: usuario.account_status,
      trial_used: usuario.trial_start_date ? true : false,
      trial_start_date: usuario.trial_start_date,
      trial_end_date: usuario.trial_end_date,
      created_at: usuario.created_at,
      role: usuario.role,
      total_listas: usuario.total_listas,
      // Incluir campos que estavam faltando
      whatsapp: usuario.whatsapp || null,
      cpf: usuario.cpf || null,
      user_classification: usuario.user_classification || '',
      classification_display: usuario.classification_display || '',
      total_favoritos: (usuario as any).total_favoritos || 0,
      total_avaliacoes: (usuario as any).total_avaliacoes || 0,
      dias_teste_restantes: (usuario as any).dias_teste_restantes,
      economia_total_acumulada: (usuario as any).economia_total_acumulada || 0,
      valor_estimado_total: (usuario as any).valor_estimado_total || 0,
      subscription_end_date: (usuario as any).subscription_end_date || null,
      plan_name: (usuario as any).plan_name || null
    };
  };

  const handleEditarUsuario = (usuario: UserWithStatus) => {
    const usuarioConvertido = convertToUsuarioAdmin(usuario);
    setUsuarioSelecionado(usuarioConvertido);
    setModalEditarAberto(true);
  };

  const handleRecalcularEconomia = async () => {
    setRecalculandoEconomia(true);
    try {
      await recalcularEconomiaTodos();
      toast.success('Economia de todos os usuários foi recalculada com sucesso!');
      refetch();
    } catch (err) {
      toast.error('Falha ao recalcular economia.', {
        description: (err as Error).message
      });
    } finally {
      setRecalculandoEconomia(false);
    }
  };

  if (isLoading) {
    return <div className="flex justify-center items-center h-64"><RotateCcw className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="text-center">
          <p className="text-destructive">Erro ao carregar usuários</p>
          <p className="text-muted-foreground text-sm">{error.message}</p>
          <Button onClick={handleRefreshData} className="mt-4">
            Tentar novamente
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Usuários</h1>
        <div className="flex gap-2">
          <Button onClick={handleRefreshData} variant="outline" disabled={isLoading || recalculandoEconomia}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Atualizar Dados
          </Button>
          <Button onClick={handleRecalcularEconomia} disabled={recalculandoEconomia}>
            {recalculandoEconomia ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                Recalculando...
              </>
            ) : (
              'Recalcular Economia'
            )}
          </Button>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Usuários</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsuarios}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Assinantes Premium</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPremium}</div>
            <p className="text-xs text-muted-foreground">Usuários com plano ativo</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usuários em Teste</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTesting}</div>
            <p className="text-xs text-muted-foreground">Usuários testando a plataforma</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Expirado</CardTitle>
            <UserX className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTrialExpired}</div>
            <p className="text-xs text-muted-foreground">Contas suspensas pós-trial</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Administradores</CardTitle>
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAdmins}</div>
            <p className="text-xs text-muted-foreground">Contas com acesso total</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Filtros</CardTitle>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleRefreshData}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Atualizar Dados
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => refetch(true)}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Forçar Atualização
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                // Simular uma atualização para testar o sistema
                refetch(true);
              }}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              Teste Realtime
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleRecalcularEconomia}
              disabled={recalculandoEconomia}
              className="flex items-center gap-2"
            >
              <RotateCcw className={`h-4 w-4 ${recalculandoEconomia ? 'animate-spin' : ''}`} />
              {recalculandoEconomia ? 'Recalculando...' : 'Recalcular Economia'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Linha 1: Busca */}
            <div className="flex gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nome ou email..."
                    value={buscaInput}
                    onChange={(e) => setBuscaInput(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
            
            {/* Linha 2: Filtros Avançados */}
            <div className="flex gap-4 flex-wrap">
              <Select value={filtroStatus} onValueChange={setFiltroStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Status do Usuário" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Status</SelectItem>
                  <SelectItem value="admin">Administradores</SelectItem>
                  <SelectItem value="premium">Assinantes Premium</SelectItem>
                  <SelectItem value="testing">Usuários em Teste</SelectItem>
                  <SelectItem value="trial_expired">Expirado</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={filtroContaStatus} onValueChange={setFiltroContaStatus}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Status da Conta" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Contas</SelectItem>
                  <SelectItem value="active">Ativas</SelectItem>
                  <SelectItem value="suspended">Suspensas</SelectItem>
                  <SelectItem value="banned">Banidas</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {/* Indicadores de filtros ativos */}
            {(filtroStatus !== 'all' || filtroContaStatus !== 'all') && (
              <div className="flex items-center gap-2 flex-wrap mt-2">
                <span className="text-sm text-muted-foreground">Filtros ativos:</span>
                {filtroStatus !== 'all' && (
                  <Badge variant="secondary" className="text-xs">
                    Status: {STATUS_LABELS[filtroStatus as keyof typeof STATUS_LABELS] || filtroStatus}
                  </Badge>
                )}
                {filtroContaStatus !== 'all' && (
                  <Badge variant="secondary" className="text-xs">
                    Conta: {ACCOUNT_STATUS_LABELS[filtroContaStatus as keyof typeof ACCOUNT_STATUS_LABELS] || filtroContaStatus}
                  </Badge>
                )}
                <Button variant="link" className="p-0 h-auto text-xs" onClick={() => {
                  setFiltroStatus('all');
                  setFiltroContaStatus('all');
                }}>
                  Limpar filtros
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Lista de Usuários */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>
            Usuários ({totalUsuariosFiltrados} total)
            {totalUsuariosFiltrados > usuariosPorPagina && (
              <span className="text-sm font-normal text-muted-foreground ml-2">
                - Página {paginaAtual} de {Math.ceil(totalUsuariosFiltrados / usuariosPorPagina)}
              </span>
            )}
          </CardTitle>
          
          {/* Controles de paginação no header */}
          {totalUsuariosFiltrados > usuariosPorPagina && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPaginaAtual(prev => Math.max(1, prev - 1))}
                disabled={paginaAtual === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <span className="text-sm text-muted-foreground px-2">
                {indicePrimeiroUsuario + 1}-{Math.min(indiceUltimoUsuario, totalUsuariosFiltrados)} de {totalUsuariosFiltrados}
              </span>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPaginaAtual(prev => Math.min(Math.ceil(totalUsuariosFiltrados / usuariosPorPagina), prev + 1))}
                disabled={paginaAtual === Math.ceil(totalUsuariosFiltrados / usuariosPorPagina)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {usuariosPaginados.map((usuario) => (
              <div key={usuario.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarImage src={usuario.avatar_url} />
                    <AvatarFallback>{getInitials(usuario.display_name)}</AvatarFallback>
                  </Avatar>
                  
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{usuario.display_name || 'Nome não informado'}</h3>
                      {getStatusBadge(usuario)}
                    </div>
                    
                    <div className="text-sm text-muted-foreground space-y-1">
                      <p className="font-mono">{usuario.user_email}</p>
                      <div className="flex items-center gap-4 flex-wrap">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Desde {format(new Date(usuario.created_at), "dd/MM/yyyy", { locale: ptBR })}
                        </span>
                      </div>
                    </div>

                      {/* Cards de estatísticas do usuário */}
                      <div className="flex gap-2 flex-wrap mt-2">
                        <div className="bg-blue-50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 px-3 py-1.5 rounded-md text-sm flex items-center gap-1">
                          <ShoppingCart className="h-3 w-3" />
                          <span className="font-medium">{usuario.total_listas || 0}</span>
                          <span>listas</span>
                        </div>
                        
                        <div className="bg-purple-50 dark:bg-purple-950/20 text-purple-700 dark:text-purple-300 px-3 py-1.5 rounded-md text-sm flex items-center gap-1">
                          <Package className="h-3 w-3" />
                          <span className="font-medium">{usuario.economia_calculada?.totalItens || 0}</span>
                          <span>itens</span>
                        </div>
                        
                        <div className="bg-orange-50 dark:bg-orange-950/20 text-orange-700 dark:text-orange-300 px-3 py-1.5 rounded-md text-sm flex items-center gap-1">
                          <Target className="h-3 w-3" />
                          <span className="font-medium">{formatCurrency(usuario.economia_calculada?.valorEstimadoTotal || 0)}</span>
                          <span>valor estimado</span>
                        </div>
                        
                        <div className="bg-green-50 dark:bg-green-950/20 text-green-700 dark:text-green-300 px-3 py-1.5 rounded-md text-sm flex items-center gap-1">
                          <TrendingDown className="h-3 w-3" />
                          <span className="font-medium">{formatCurrency(usuario.economia_calculada?.economiaReal || 0)}</span>
                          <span>economizado</span>
                        </div>
                      </div>
                  </div>
                </div>
                 
                 <div className="flex items-center gap-2">
                   <TooltipProvider>
                     <Tooltip>
                       <TooltipTrigger asChild>
                         <Button 
                           variant="outline" 
                           size="sm"
                           onClick={() => handleEditarUsuario(usuario)}
                           className="min-w-0 px-3"
                         >
                           <Settings className="h-4 w-4" />
                         </Button>
                       </TooltipTrigger>
                       <TooltipContent>
                         <p>Gerenciar usuário</p>
                       </TooltipContent>
                     </Tooltip>
                   </TooltipProvider>

                 </div>
              </div>
            ))}
            
            {totalUsuarios === 0 && (
              <div className="text-center py-12">
                <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">Nenhum usuário encontrado</h3>
                <p className="text-muted-foreground">
                  {busca || filtroStatus !== FILTER_OPTIONS.SUBSCRIPTION.ALL 
                    ? 'Tente ajustar os filtros de busca'
                    : 'Ainda não há usuários cadastrados no sistema'
                  }
                </p>
              </div>
            )}
          </div>

          {/* Controles de Paginação */}
          {Math.ceil(totalUsuariosFiltrados / usuariosPorPagina) > 1 && (
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>
                  Mostrando {((paginaAtual - 1) * usuariosPorPagina) + 1} a {Math.min(paginaAtual * usuariosPorPagina, totalUsuariosFiltrados)} de {totalUsuariosFiltrados} usuários
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))}
                  disabled={paginaAtual === 1}
                >
                  <ChevronLeft className="h-4 w-4 mr-1" />
                  Anterior
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, Math.ceil(totalUsuariosFiltrados / usuariosPorPagina)) }, (_, i) => {
                    const totalPages = Math.ceil(totalUsuariosFiltrados / usuariosPorPagina);
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (paginaAtual <= 3) {
                      pageNum = i + 1;
                    } else if (paginaAtual >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = paginaAtual - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNum}
                        variant={paginaAtual === pageNum ? "default" : "outline"}
                        size="sm"
                        className="w-8 h-8 p-0"
                        onClick={() => setPaginaAtual(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPaginaAtual(prev => Math.min(prev + 1, Math.ceil(totalUsuariosFiltrados / usuariosPorPagina)))}
                  disabled={paginaAtual === Math.ceil(totalUsuariosFiltrados / usuariosPorPagina)}
                >
                  Próxima
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
       </Card>

       {/* Modal de Edição */}
       <EditarUsuarioModal
         open={modalEditarAberto}
         onClose={() => {
           setModalEditarAberto(false);
           setUsuarioSelecionado(null);
         }}
         usuario={usuarioSelecionado}
         onUsuarioAtualizado={handleUsuarioAtualizado}
       />
     </div>
   );
 }
