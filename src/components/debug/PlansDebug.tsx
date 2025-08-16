import React, { useEffect, useState } from 'react';
import { useSubscriptionPlans } from '@/hooks/useSubscriptionPlans';
import { SubscriptionPlan } from '@/services/planService';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const PlansDebug: React.FC = () => {
  const { plans, getActivePlans, createPlan, refetch } = useSubscriptionPlans();
  const [activePlans, setActivePlans] = useState<SubscriptionPlan[]>([]);
  const [isSeeding, setIsSeeding] = useState(false);
  const [fixingRLS, setFixingRLS] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const loadActivePlans = async () => {
      try {
        const active = await getActivePlans();
        setActivePlans(active);
        console.log('🔍 [PlansDebug] Todos os planos:', plans);
        console.log('✅ [PlansDebug] Planos ativos:', active);
      } catch (error) {
        console.error('❌ [PlansDebug] Erro:', error);
      }
    };

    loadActivePlans();
  }, [plans, getActivePlans]);

  const fixRLSPolicies = async () => {
    setFixingRLS(true);
    try {
      console.log('🔧 Corrigindo políticas RLS para subscription_plans...');
      
      // Primeiro, vamos tentar dropar a política existente e criar uma nova
      const { error: dropError } = await supabase.rpc('exec_sql', {
        sql: `
          -- Drop existing admin policy
          DROP POLICY IF EXISTS "Admins can manage subscription plans" ON public.subscription_plans;
          
          -- Create proper admin policy that checks if user is admin
          CREATE POLICY "Admins can manage subscription plans" 
            ON public.subscription_plans 
            FOR ALL 
            TO authenticated
            USING (public.is_admin(auth.uid()))
            WITH CHECK (public.is_admin(auth.uid()));
          
          -- Also create a policy to allow plan creation for seeding data
          CREATE POLICY "Allow plan creation for seeding" 
            ON public.subscription_plans 
            FOR INSERT 
            TO authenticated
            WITH CHECK (
              -- Allow if user is admin OR if no plans exist yet (for initial seeding)
              public.is_admin(auth.uid()) OR 
              (SELECT COUNT(*) FROM public.subscription_plans) = 0
            );
        `
      });

      if (dropError) {
        console.error('❌ Erro ao corrigir políticas RLS:', dropError);
        toast({
          title: "Erro ao corrigir RLS",
          description: `Erro: ${dropError.message}`,
          variant: "destructive",
        });
      } else {
        console.log('✅ Políticas RLS corrigidas com sucesso');
        toast({
          title: "Sucesso!",
          description: "Políticas RLS corrigidas com sucesso",
        });
      }
    } catch (error) {
      console.error('❌ Erro inesperado ao corrigir RLS:', error);
      toast({
        title: "Erro inesperado",
        description: "Erro ao corrigir políticas RLS",
        variant: "destructive",
      });
    } finally {
      setFixingRLS(false);
    }
  };

  const seedPlans = async () => {
    try {
      setIsSeeding(true);
      
      const plansToAdd = [
        {
          name: 'Básico',
          description: 'Plano básico com recursos essenciais',
          price: 9.90,
          billing_cycle: 'monthly',
          trial_days: 7,
          is_active: true,
          features: ['5 listas', '50 favoritos', 'Suporte básico']
        },
        {
          name: 'Premium',
          description: 'Plano premium com todos os recursos',
          price: 19.90,
          billing_cycle: 'monthly',
          trial_days: 7,
          is_active: true,
          features: ['Listas ilimitadas', 'Favoritos ilimitados', 'Alertas de preço', 'Suporte prioritário']
        },
        {
          name: 'Premium Anual',
          description: 'Plano premium anual com desconto',
          price: 199.90,
          billing_cycle: 'yearly',
          trial_days: 7,
          is_active: true,
          features: ['Listas ilimitadas', 'Favoritos ilimitados', 'Alertas de preço', 'Suporte prioritário', '2 meses grátis']
        }
      ];

      let created = 0;
      let updated = 0;
      let errors = 0;

      for (const planData of plansToAdd) {
        try {
          // Verificar se o plano já existe
          const existingPlan = plans.find(p => p.name === planData.name);
          
          if (existingPlan) {
            // Atualizar plano existente
            const result = await createPlan(planData);
            if (result) {
              updated++;
              console.log(`✅ Plano "${planData.name}" atualizado com sucesso`);
            } else {
              errors++;
              console.error(`❌ Erro ao atualizar plano "${planData.name}"`);
            }
          } else {
            // Criar novo plano
            const result = await createPlan(planData);
            if (result) {
              created++;
              console.log(`✅ Plano "${planData.name}" criado com sucesso`);
            } else {
              errors++;
              console.error(`❌ Erro ao criar plano "${planData.name}"`);
            }
          }
        } catch (error) {
          errors++;
          console.error(`❌ Erro ao processar plano "${planData.name}":`, error);
        }
      }

      if (errors === 0) {
        toast({
          title: "Sincronização concluída!",
          description: `${created} planos criados, ${updated} planos atualizados.`,
        });
      } else {
        toast({
          title: "Sincronização parcial",
          description: `${created} criados, ${updated} atualizados, ${errors} erros. Verifique o console.`,
          variant: "destructive",
        });
      }

      // Recarregar os planos
      await refetch();
      
    } catch (error) {
      console.error('Erro geral na sincronização:', error);
      toast({
        title: "Erro na sincronização",
        description: "Não foi possível sincronizar os planos. Verifique o console.",
        variant: "destructive",
      });
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="p-4 bg-gray-100 rounded-lg">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold">Debug - Planos</h3>
        <div className="flex gap-2">
          <Button 
            onClick={fixRLSPolicies} 
            disabled={fixingRLS}
            variant="secondary"
            size="sm"
          >
            {fixingRLS ? 'Corrigindo RLS...' : 'Corrigir RLS'}
          </Button>
          <Button 
            onClick={seedPlans} 
            disabled={isSeeding}
            variant="outline"
            size="sm"
          >
            {isSeeding ? 'Sincronizando...' : 'Sincronizar Planos'}
          </Button>
        </div>
      </div>
      
      <div className="space-y-2">
        <div className="flex gap-4">
          <p><strong>Total de planos:</strong> {plans.length}</p>
          <p><strong>Planos ativos:</strong> {activePlans.length}</p>
        </div>
        
        {activePlans.length > 0 && (
          <div>
            <h4 className="font-semibold mb-2">Planos ativos:</h4>
            <div className="grid gap-2">
              {activePlans.map(plan => (
                <div key={plan.id} className="bg-white p-2 rounded text-sm">
                  <strong>{plan.name}</strong> - R$ {plan.price.toFixed(2)} 
                  {plan.is_popular && <span className="ml-2 text-orange-600 font-bold">⭐ POPULAR</span>}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {plans.length === 0 && (
          <div className="text-center py-4">
            <p className="text-gray-600">Nenhum plano encontrado. Clique em "Sincronizar Planos" para adicionar.</p>
          </div>
        )}
      </div>
    </div>
  );
};