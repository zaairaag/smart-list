import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { UsuarioAdmin, usuariosService } from '@/services/usuariosService';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { ConfirmacaoAdminModal } from './ConfirmacaoAdminModal';
import { logger } from '@/utils/logger';
import { 
  User, 
  CreditCard, 
  Shield, 
  Ban, 
  CheckCircle, 
  XCircle,
  AlertTriangle,
  Clock,
  Crown
} from 'lucide-react';
import { HistoricoUsuario } from './HistoricoUsuario';
import { ReativarContaModal } from './ReativarContaModal';
import { SuspenderContaModal } from './SuspenderContaModal';

interface EditarUsuarioModalProps {
  open: boolean;
  onClose: () => void;
  usuario: UsuarioAdmin | null;
  onUsuarioAtualizado: () => void;
}

interface FormData {
  display_name: string;
  whatsapp: string;
  cpf: string;
}

interface ConfirmacaoState {
  open: boolean;
  tipo: 'subscription' | 'profile' | 'account_status';
  titulo: string;
  descricao: string;
  acao: () => void;
  detalhes?: Record<string, unknown>;
}

interface ModalState {
  reativar: boolean;
  suspender: boolean;
  banir: boolean;
}

interface DadosReativacao {
  plan_name?: string;
  dias_adicionais?: number;
  subscription_status?: string;
  account_status?: string;
}

interface LogAuditoria {
  id: string;
  admin_user_id: string;
  target_user_id: string;
  acao: string;
  detalhes: Record<string, unknown>;
  created_at: string;
}

export function EditarUsuarioModal({ open, onClose, usuario, onUsuarioAtualizado }: EditarUsuarioModalProps) {
  const { user } = useSupabaseAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('perfil');
  const [motivoBloqueio, setMotivoBloqueio] = useState<string | null>(null);
  const [renderKey, setRenderKey] = useState(0); // Chave para forçar re-render
  
  const [formData, setFormData] = useState<FormData>({
    display_name: '',
    whatsapp: '',
    cpf: '',
  });
  
  const [modals, setModals] = useState<ModalState>({
    reativar: false,
    suspender: false,
    banir: false
  });

  const [confirmacao, setConfirmacao] = useState<ConfirmacaoState>({
    open: false,
    tipo: 'profile',
    titulo: '',
    descricao: '',
    acao: () => {}
  });

  useEffect(() => {
    if (usuario) {
      const newFormData = {
        display_name: usuario.display_name || '',
        whatsapp: usuario.whatsapp || '',
        cpf: usuario.cpf || '',
      };
      
      setFormData(newFormData);
      setRenderKey(prev => prev + 1);
      setActiveTab('perfil');
      
      // Buscar motivo do bloqueio se a conta estiver suspensa ou banida
      if (usuario.account_status === 'suspended' || usuario.account_status === 'banned') {
        buscarMotivoBloqueio(usuario.user_id);
      }
    }
  }, [usuario, usuario?.display_name, usuario?.whatsapp, usuario?.cpf]);
  
  const buscarMotivoBloqueio = async (userId: string) => {
    try {
      const logs = await usuariosService.buscarLogsAuditoria(userId, 10) as LogAuditoria[];
      const logBloqueio = logs.find((log) => 
        log.acao === 'account_status_change' && 
        (log.detalhes?.valor_novo === 'suspended' || log.detalhes?.valor_novo === 'banned')
      );
      
      if (logBloqueio?.detalhes?.motivo) {
        setMotivoBloqueio(logBloqueio.detalhes.motivo as string);
      }
    } catch (error) {
      console.error('Erro ao buscar motivo do bloqueio:', error);
    }
  };

  const formatCPF = (value: string) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
      .slice(0, 14);
  };

  const formatTelefone = (value: string) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{4,5})(\d{4})$/, '$1-$2')
      .slice(0, 15);
  };

  const handleInputChange = (field: keyof FormData, value: string) => {
    let formattedValue = value;
    
    if (field === 'cpf') {
      formattedValue = formatCPF(value);
    } else if (field === 'whatsapp') {
      // Só aplicar formatação se o valor contém apenas números
      // Isso permite valores de teste como "21980895117-POLICY-TEST"
      if (/^\d+$/.test(value.replace(/\D/g, '')) && !value.includes('-') && !value.includes('TEST')) {
        formattedValue = formatTelefone(value);
      } else {
        formattedValue = value; // Manter valor original para valores de teste
      }
    }
    
    setFormData(prev => ({
      ...prev,
      [field]: formattedValue
    }));
  };

  const handleSalvarPerfil = () => {
    if (!usuario || !user) return;

    setConfirmacao({
      open: true,
      tipo: 'profile',
      titulo: 'Confirmar Alteração de Perfil',
      descricao: 'Tem certeza que deseja salvar as alterações no perfil do usuário?',
      acao: async () => {
        try {
          setLoading(true);
          await usuariosService.atualizarPerfilUsuario(usuario.user_id, formData, user.id);
          toast.success('Perfil atualizado com sucesso!');
          onUsuarioAtualizado();
          setConfirmacao(prev => ({ ...prev, open: false }));
        } catch (error) {
          logger.error('Erro ao atualizar perfil', error);
          toast.error('Erro ao atualizar perfil');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleAlterarStatusAssinatura = (novoStatus: string) => {
    if (!usuario || !user) return;

    const statusLabels = {
      'trial': 'Trial',
      'premium': 'Premium'
    };

    setConfirmacao({
      open: true,
      tipo: 'subscription',
      titulo: 'Alterar Status de Assinatura',
      descricao: 'Esta ação alterará o status de assinatura do usuário.',
      detalhes: {
        valorAnterior: statusLabels[usuario.subscription_status] || usuario.subscription_status,
        valorNovo: statusLabels[novoStatus] || novoStatus
      },
      acao: async () => {
        try {
          setLoading(true);
          await usuariosService.alterarStatusAssinatura(usuario.user_id, novoStatus, user.id);
          toast.success('Status de assinatura alterado com sucesso!');
          onUsuarioAtualizado();
          setConfirmacao(prev => ({ ...prev, open: false }));
        } catch (error: unknown) {
          const errMsg = (error as { message?: string })?.message || 'Erro desconhecido';
          logger.error('Erro ao alterar status de assinatura', { 
            error: errMsg,
            usuarioId: usuario.user_id,
            novoStatus
          });
          toast.error(`Erro ao alterar status: ${errMsg}`);
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleReativarConta = async (tipo: 'premium' | 'trial_extension', dados: DadosReativacao) => {
    if (!usuario || !user) return;

    try {
      setLoading(true);
      
      if (tipo === 'premium') {
        // Migrar para plano pago
        await usuariosService.alterarStatusAssinatura(usuario.user_id, 'premium', user.id);
        await usuariosService.atualizarPerfilUsuario(usuario.user_id, {
          plan_name: dados.plan_name
        }, user.id);
        await usuariosService.alterarStatusConta(usuario.user_id, 'active', user.id, `Conta reativada com plano ${dados.plan_name}`);
        toast.success('Conta reativada com plano premium!');
      } else {
        // Extensão de trial
        await usuariosService.estenderTrial(usuario.user_id, dados.dias_adicionais, user.id);
        await usuariosService.alterarStatusConta(usuario.user_id, 'active', user.id, `Trial estendido por ${dados.dias_adicionais} dias`);
        toast.success(`Trial estendido por ${dados.dias_adicionais} dias!`);
      }
      
      onUsuarioAtualizado();
      setModals(prev => ({ ...prev, reativar: false }));
    } catch (error) {
      logger.error('Erro ao reativar conta', error);
      toast.error('Erro ao reativar conta');
    } finally {
      setLoading(false);
    }
  };

  const handleSuspenderOuBanir = async (tipo: 'suspend' | 'ban', motivo: string) => {
    if (!usuario || !user) return;

    try {
      setLoading(true);
      const novoStatus = tipo === 'ban' ? 'banned' : 'suspended';
      
      await usuariosService.alterarStatusConta(usuario.user_id, novoStatus, user.id, motivo);
      
      if (tipo === 'ban') {
        // Se for banimento, cancelar assinatura se houver
        if (usuario.subscription_status === 'premium') {
          await usuariosService.alterarStatusAssinatura(usuario.user_id, 'trial', user.id);
        }
        toast.success('Conta banida permanentemente!');
      } else {
        toast.success('Conta suspensa com sucesso!');
      }
      
      onUsuarioAtualizado();
      setModals(prev => ({ ...prev, suspender: false, banir: false }));
    } catch (error) {
      logger.error(`Erro ao ${tipo === 'ban' ? 'banir' : 'suspender'} conta`, error);
      toast.error(`Erro ao ${tipo === 'ban' ? 'banir' : 'suspender'} conta`);
    } finally {
      setLoading(false);
    }
  };

  const handleAlterarStatusConta = (novoStatus: 'active' | 'suspended' | 'banned', motivo?: string) => {
    if (!usuario || !user) return;

    const statusLabels = {
      'active': 'Ativa',
      'suspended': 'Bloqueada',
      'banned': 'Bloqueada'
    };

    setConfirmacao({
      open: true,
      tipo: 'account_status',
      titulo: 'Alterar Status da Conta',
      descricao: 'Esta ação alterará o status de acesso da conta do usuário.',
      detalhes: {
        valorAnterior: statusLabels[usuario.account_status] || usuario.account_status,
        valorNovo: statusLabels[novoStatus],
        motivo: motivo || 'Ação administrativa'
      },
      acao: async () => {
        try {
          setLoading(true);
          await usuariosService.alterarStatusConta(usuario.user_id, novoStatus, user.id, motivo);
          toast.success('Status da conta alterado com sucesso!');
          onUsuarioAtualizado();
          setConfirmacao(prev => ({ ...prev, open: false }));
        } catch (error) {
          logger.error('Erro ao alterar status da conta', error);
          toast.error('Erro ao alterar status da conta');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const getStatusBadge = (status: string, tipo: 'subscription' | 'account') => {
    if (tipo === 'subscription') {
      switch (status) {
        case 'premium':
          return (
            <Badge variant="default" className="bg-green-100 text-green-800">
              <Crown className="h-3 w-3 mr-1" />Plano Ativo{usuario?.plan_name ? ` • ${usuario.plan_name}` : ''}
            </Badge>
          );
        case 'trial':
          return (
            <Badge variant="outline" className="bg-blue-50 text-blue-800 border-blue-200">
              <Clock className="h-3 w-3 mr-1" />Período Trial
            </Badge>
          );
        case 'trial_expired':
          return (
            <Badge variant="destructive">
              <XCircle className="h-3 w-3 mr-1" />Expirado
            </Badge>
          );
        default:
          return <Badge variant="outline">{status}</Badge>;
      }
    } else {
      switch (status) {
        case 'active':
          return <Badge variant="default" className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Ativa</Badge>;
        case 'suspended':
          return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Bloqueada</Badge>;
        case 'banned':
          return <Badge variant="destructive"><Ban className="h-3 w-3 mr-1" />Bloqueada</Badge>;
        default:
          return <Badge variant="outline">{status}</Badge>;
      }
    }
  };

  if (!usuario) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Gerenciar Usuário
            </DialogTitle>
            <DialogDescription>
              Visualize e altere informações de perfil, assinatura, acesso e histórico do usuário selecionado.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="perfil">Perfil</TabsTrigger>
              <TabsTrigger value="assinatura">Assinatura</TabsTrigger>
              <TabsTrigger value="acesso">Acesso</TabsTrigger>
              <TabsTrigger value="historico">Histórico</TabsTrigger>
            </TabsList>

            <TabsContent value="perfil" className="space-y-4">
              <div className="space-y-4" key={`modal-form-${renderKey}`}>
                <div>
                  <Label htmlFor="display_name">Nome</Label>
                  <Input
                    key={`display_name-${renderKey}`}
                    id="display_name"
                    value={formData.display_name}
                    onChange={(e) => handleInputChange('display_name', e.target.value)}
                    placeholder="Nome completo"
                  />
                </div>

                <div>
                  <Label htmlFor="email">Email (Google)</Label>
                  <Input
                    key={`email-${renderKey}`}
                    id="email"
                    type="email"
                    value={usuario?.user_email || 'Email não disponível'}
                    disabled
                    className="bg-muted"
                  />
                </div>

                <div>
                  <Label htmlFor="whatsapp">WhatsApp</Label>
                  <Input
                    key={`whatsapp-${renderKey}`}
                    id="whatsapp"
                    value={formData.whatsapp}
                    onChange={(e) => handleInputChange('whatsapp', e.target.value)}
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div>
                  <Label htmlFor="cpf">CPF</Label>
                  <Input
                    key={`cpf-${renderKey}`}
                    id="cpf"
                    value={formData.cpf}
                    onChange={(e) => handleInputChange('cpf', e.target.value)}
                    placeholder="000.000.000-00"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={onClose}>
                    Cancelar
                  </Button>
                  <Button onClick={handleSalvarPerfil} disabled={loading}>
                    Salvar Alterações
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="assinatura" className="space-y-4">
              <div className="space-y-4">
                <div className="bg-muted p-4 rounded-lg">
                  {(() => {
                    const now = new Date();
                    const trialEnd = usuario.trial_end_date ? new Date(usuario.trial_end_date) : null;
                    const trialExpired = usuario.subscription_status === 'trial' && trialEnd && !isNaN(trialEnd.getTime()) && trialEnd < now;
                    const isSuspended = usuario.account_status === 'suspended';
                    const badgeStatus = trialExpired ? 'trial_expired' : usuario.subscription_status;

                    // Regra de prioridade visual na aba Assinatura:
                    // 1) Se conta estiver bloqueada, mostrar "Bloqueada" e ocultar infos de trial
                    if (isSuspended) {
                      return (
                        <>
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">Status Atual:</span>
                            {getStatusBadge('suspended', 'account')}
                          </div>
                          <div className="text-sm text-muted-foreground">Conta bloqueada</div>
                        </>
                      );
                    }

                    // 2) Caso não esteja bloqueada, seguir regra normal de assinatura
                    return (
                      <>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium">Status Atual:</span>
                          {getStatusBadge(badgeStatus as 'premium' | 'trial' | 'trial_expired', 'subscription')}
                        </div>
                        {/* Informações de datas */}
                        {badgeStatus === 'trial_expired' && trialEnd && (
                          <div className="text-sm text-muted-foreground">
                            {`Trial expirado em ${trialEnd.toLocaleDateString('pt-BR')}`}
                          </div>
                        )}
                        {badgeStatus === 'trial' && (
                          <div className="text-sm text-muted-foreground">
                            {trialEnd
                              ? `Trial até ${trialEnd.toLocaleDateString('pt-BR')}`
                              : (usuario.dias_teste_restantes !== undefined
                                  ? `Dias restantes: ${usuario.dias_teste_restantes} dias`
                                  : null)}
                          </div>
                        )}
                        {badgeStatus === 'premium' && usuario.subscription_end_date && (
                          <div className="text-sm text-muted-foreground">
                            {`Válido até ${new Date(usuario.subscription_end_date).toLocaleDateString('pt-BR')}`}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>

                <Separator />

                <div>
                  <Label className="text-base font-medium mb-3 block">Alterar Status de Assinatura</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant="outline"
                      className="justify-start"
                      onClick={() => handleAlterarStatusAssinatura('trial')}
                      disabled={usuario.subscription_status === 'trial'}
                    >
                      <User className="h-4 w-4 mr-2" />
                      Trial
                    </Button>
                    <Button
                      variant="outline"
                      className="justify-start"
                      onClick={() => handleAlterarStatusAssinatura('premium')}
                      disabled={usuario.subscription_status === 'premium'}
                    >
                      <Crown className="h-4 w-4 mr-2" />
                      Premium
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="historico" className="space-y-4">
              <HistoricoUsuario 
                userId={usuario.user_id}
                trialEndDate={usuario.trial_end_date || null}
                subscriptionStatus={usuario.subscription_status}
              />
            </TabsContent>

            <TabsContent value="acesso" className="space-y-4">
              <div className="space-y-4">
                <div className="bg-muted p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">Status da Conta:</span>
                    {getStatusBadge(usuario.account_status || 'active', 'account')}
                  </div>
                  
                  {/* Exibir motivo do bloqueio se houver */}
                  {(usuario.account_status === 'suspended' || usuario.account_status === 'banned') && motivoBloqueio && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-sm text-muted-foreground font-medium mb-1">
                        Motivo do {usuario.account_status === 'banned' ? 'banimento' : 'bloqueio'}:
                      </p>
                      <p className="text-sm bg-red-50 text-red-700 p-2 rounded border border-red-200">
                        {motivoBloqueio}
                      </p>
                    </div>
                  )}
                </div>

                <Separator />

                <div>
                  <Label className="text-base font-medium mb-3 block">Controle de Acesso</Label>
                  <div className="space-y-2">
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => setModals(prev => ({ ...prev, reativar: true }))}
                      disabled={usuario.account_status === 'active'}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Reativar Conta
                    </Button>
                    <Button
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => setModals(prev => ({ ...prev, suspender: true }))}
                      disabled={usuario.account_status === 'suspended'}
                    >
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Suspender Conta
                    </Button>
                    <Button
                      variant="destructive"
                      className="w-full justify-start"
                      onClick={() => setModals(prev => ({ ...prev, banir: true }))}
                      disabled={usuario.account_status === 'banned'}
                    >
                      <Ban className="h-4 w-4 mr-2" />
                      Banir Conta
                    </Button>
                  </div>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
                    <div className="text-sm text-yellow-800">
                      <p className="font-medium">Atenção:</p>
                      <p>Todas as ações serão registradas nos logs de auditoria.</p>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <ConfirmacaoAdminModal
        open={confirmacao.open}
        onClose={() => setConfirmacao(prev => ({ ...prev, open: false }))}
        onConfirm={confirmacao.acao}
        titulo={confirmacao.titulo}
        descricao={confirmacao.descricao}
        tipo={confirmacao.tipo}
        usuario={usuario}
        detalhes={confirmacao.detalhes}
        loading={loading}
      />

      <ReativarContaModal
        open={modals.reativar}
        onClose={() => setModals(prev => ({ ...prev, reativar: false }))}
        onConfirm={handleReativarConta}
        loading={loading}
        usuarioNome={usuario?.display_name || usuario?.user_email || 'este usuário'}
      />

      <SuspenderContaModal
        open={modals.suspender}
        onClose={() => setModals(prev => ({ ...prev, suspender: false }))}
        onConfirm={handleSuspenderOuBanir}
        tipo="suspend"
        loading={loading}
        usuarioNome={usuario?.display_name || usuario?.user_email || 'este usuário'}
      />

      <SuspenderContaModal
        open={modals.banir}
        onClose={() => setModals(prev => ({ ...prev, banir: false }))}
        onConfirm={handleSuspenderOuBanir}
        tipo="ban"
        loading={loading}
        usuarioNome={usuario?.display_name || usuario?.user_email || 'este usuário'}
      />
    </>
  );
}