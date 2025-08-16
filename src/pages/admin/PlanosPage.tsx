import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, Search, Package, CreditCard, Settings } from 'lucide-react';
import { PlanCard } from '@/components/admin/PlanCard';
import { EditarPlanoModal } from '@/components/admin/EditarPlanoModal';
import OptimizedSkeleton from '@/components/OptimizedSkeleton';
import { ConfirmacaoAdminModal } from '@/components/admin/ConfirmacaoAdminModal';
import { useSubscriptionPlans } from '@/hooks/useSubscriptionPlans';
import { SubscriptionPlan, CreateSubscriptionPlan, UpdateSubscriptionPlan } from '@/services/planService';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PaymentConfigTab } from '@/components/admin/PaymentConfigTab';

export const PlanosPage: React.FC = () => {
  const {
    plans,
    isLoading,
    createPlan,
    updatePlan,
    deletePlan,
    togglePlanStatus,
    refetch
  } = useSubscriptionPlans();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean; planId: string; planName: string }>({
    isOpen: false,
    planId: '',
    planName: ''
  });

  const filteredPlans = plans.filter(plan => {
    const matchesSearch = plan.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && plan.active) ||
                         (statusFilter === 'inactive' && !plan.active);
    return matchesSearch && matchesStatus;
  });

  const activePlans = filteredPlans.filter(plan => plan.active);
  const inactivePlans = filteredPlans.filter(plan => !plan.active);

  const handleCreatePlan = () => {
    setEditingPlan(undefined);
    setIsModalOpen(true);
  };

  const handleEditPlan = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setIsModalOpen(true);
  };

  const handleSubmitPlan = async (data: CreateSubscriptionPlan | UpdateSubscriptionPlan) => {
    setIsSubmitting(true);
    try {
      if (editingPlan) {
        await updatePlan(editingPlan.id, data as UpdateSubscriptionPlan);
      } else {
        await createPlan(data as CreateSubscriptionPlan);
      }
      // Garantir sincronização com o banco: refetch após salvar
      await refetch();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePlan = (planId: string) => {
    const plan = plans.find(p => p.id === planId);
    if (plan) {
      setConfirmDelete({
        isOpen: true,
        planId,
        planName: plan.name
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (confirmDelete.planId) {
      await deletePlan(confirmDelete.planId);
      setConfirmDelete({ isOpen: false, planId: '', planName: '' });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <OptimizedSkeleton type="card" count={3} />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Gestão de Planos e Pagamentos</h1>
          <p className="text-muted-foreground">
            Gerencie planos de assinatura e configurações de pagamento
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="plans" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="plans" className="flex items-center gap-2">
            <Package className="h-4 w-4" />
            Planos
          </TabsTrigger>
          <TabsTrigger value="payment" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Pagamentos
          </TabsTrigger>
        </TabsList>

        {/* Tab de Planos */}
        <TabsContent value="plans" className="space-y-6">
          {/* Botão Novo Plano */}
          <div className="flex justify-end">
            <Button onClick={handleCreatePlan}>
              <Plus className="h-4 w-4 mr-2" />
              Novo Plano
            </Button>
          </div>

          {/* Estatísticas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Planos</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{plans.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Planos Ativos</CardTitle>
            <Package className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{activePlans.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Planos Inativos</CardTitle>
            <Package className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{inactivePlans.length}</div>
          </CardContent>
        </Card>
          </div>

          {/* Filtros */}
          <Card>
        <CardContent className="p-4 space-y-4">
          {/* Busca */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Buscar planos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          {/* Filtro por Status */}
          <div className="flex gap-2">
            <Button
              variant={statusFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter('all')}
            >
              Todos ({plans.length})
            </Button>
            <Button
              variant={statusFilter === 'active' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter('active')}
            >
              Ativos ({plans.filter(p => p.active).length})
            </Button>
            <Button
              variant={statusFilter === 'inactive' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter('inactive')}
            >
              Inativos ({plans.filter(p => !p.active).length})
            </Button>
          </div>
        </CardContent>
          </Card>

          {/* Lista de Planos */}
          {filteredPlans.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Nenhum plano encontrado</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? 'Tente ajustar os filtros de busca.' : 'Comece criando seu primeiro plano.'}
            </p>
            {!searchTerm && (
              <Button onClick={handleCreatePlan}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Primeiro Plano
              </Button>
            )}
          </CardContent>
        </Card>
          ) : (
        <div key={refreshKey} className="space-y-6">
          {/* Planos Ativos */}
          {activePlans.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Planos Ativos</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activePlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    onEdit={handleEditPlan}
                    onDelete={handleDeletePlan}
                    onToggleStatus={togglePlanStatus}
                    isLoading={isSubmitting}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Planos Inativos */}
          {inactivePlans.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4">Planos Inativos</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {inactivePlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    onEdit={handleEditPlan}
                    onDelete={handleDeletePlan}
                    onToggleStatus={togglePlanStatus}
                    isLoading={isSubmitting}
                  />
                ))}
              </div>
            </div>
            )}
          </div>
          )}
        </TabsContent>

        {/* Tab de Configuração de Pagamentos */}
        <TabsContent value="payment" className="space-y-6">
          <PaymentConfigTab />
        </TabsContent>
      </Tabs>

      {/* Modal de Criação/Edição */}
      <EditarPlanoModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          // Forçar recarregamento quando modal fechar
          setRefreshKey(prev => prev + 1);
        }}
        plano={editingPlan}
        onSave={handleSubmitPlan}
      />

      {/* Modal de Confirmação de Exclusão */}
      <ConfirmacaoAdminModal
        open={confirmDelete.isOpen}
        onClose={() => setConfirmDelete({ isOpen: false, planId: '', planName: '' })}
        onConfirm={handleConfirmDelete}
        titulo="Excluir Plano"
        descricao={`Tem certeza que deseja excluir o plano "${confirmDelete.planName}"?`}
        tipo="profile"
      />
    </div>
  );
};