import React, { useState, useEffect } from 'react';
import { useSupabaseAuth } from '../../hooks/useSupabaseAuth';
import { supabase } from '@/integrations/supabase/client';

interface DiagnosticResult {
  isLoggedIn: boolean;
  userId?: string;
  email?: string;
  isAdmin?: boolean;
  profileRole?: string;
  plansCount?: number;
  rawMetadata?: any;
  error?: string;
}

const AdminPermissionsFixer: React.FC = () => {
  const { user, profile } = useSupabaseAuth();
  const [diagnostic, setDiagnostic] = useState<DiagnosticResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [testResult, setTestResult] = useState<string>('');

  const runDiagnostic = async () => {
    setLoading(true);
    try {
      const result: DiagnosticResult = {
        isLoggedIn: !!user,
        userId: user?.id,
        email: user?.email,
        rawMetadata: user?.raw_user_meta_data
      };

      if (user) {
        // Verificar se é admin
        const { data: isAdmin } = await supabase.rpc('is_admin', { user_uuid: user.id });
        result.isAdmin = isAdmin;

        // Verificar perfil
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role, subscription_status, account_status')
          .eq('user_id', user.id)
          .single();
        
        result.profileRole = profileData?.role;

        // Contar planos
        const { count } = await supabase
          .from('subscription_plans')
          .select('id', { count: 'exact' });
        
        result.plansCount = count || 0;
      }

      setDiagnostic(result);
    } catch (error: any) {
      setDiagnostic({ 
        isLoggedIn: false, 
        error: error.message 
      });
    }
    setLoading(false);
  };

  const makeUserAdmin = async () => {
    if (!user?.id) {
      setTestResult('❌ Usuário não encontrado');
      return;
    }

    setLoading(true);
    try {
      // Atualizar metadados do usuário
      const { error: updateError } = await supabase.auth.admin.updateUserById(
        user.id,
        {
          user_metadata: { 
            ...user.user_metadata,
            role: 'admin' 
          }
        }
      );

      if (updateError) {
        throw updateError;
      }

      // Atualizar perfil
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ role: 'admin' })
        .eq('user_id', user.id);

      if (profileError) {
        throw profileError;
      }

      setTestResult('✅ Usuário promovido a admin com sucesso!');
      
      // Recarregar diagnóstico
      setTimeout(() => {
        runDiagnostic();
      }, 1000);

    } catch (error: any) {
      setTestResult(`❌ Erro: ${error.message}`);
    }
    setLoading(false);
  };

  const testPlanCreation = async () => {
    setLoading(true);
    try {
      const testPlan = {
        name: 'Teste Admin',
        price: 9.99,
        currency: 'BRL',
        trial_days: 7,
        active: false
      };

      const { data, error } = await supabase
        .from('subscription_plans')
        .insert(testPlan)
        .select()
        .single();

      if (error) {
        setTestResult(`❌ Erro ao criar plano: ${error.message}`);
      } else {
        setTestResult(`✅ Sucesso! Plano criado com ID: ${data.id}`);
        
        // Limpar teste
        await supabase
          .from('subscription_plans')
          .delete()
          .eq('id', data.id);
        
        setTestResult(prev => prev + '\n🧹 Plano de teste removido');
      }
    } catch (error: any) {
      setTestResult(`❌ Erro: ${error.message}`);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user) {
      runDiagnostic();
    }
  }, [user]);

  return (
    <div className="bg-white p-6 rounded-lg shadow-lg max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">
        🛠️ Diagnóstico de Permissões Admin
      </h2>

      <div className="space-y-4">
        <button
          onClick={runDiagnostic}
          disabled={loading}
          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {loading ? '⏳ Carregando...' : '🔍 Executar Diagnóstico'}
        </button>

        {diagnostic && (
          <div className="bg-gray-50 p-4 rounded border">
            <h3 className="font-semibold mb-3">📊 Resultado do Diagnóstico:</h3>
            
            <div className="space-y-2 text-sm">
              <div className={`flex items-center gap-2 ${diagnostic.isLoggedIn ? 'text-green-600' : 'text-red-600'}`}>
                {diagnostic.isLoggedIn ? '✅' : '❌'} 
                <span>Usuário logado: {diagnostic.isLoggedIn ? 'Sim' : 'Não'}</span>
              </div>

              {diagnostic.userId && (
                <>
                  <div className="text-gray-600">
                    🔑 <strong>User ID:</strong> {diagnostic.userId}
                  </div>
                  <div className="text-gray-600">
                    📧 <strong>Email:</strong> {diagnostic.email}
                  </div>
                  
                  <div className={`flex items-center gap-2 ${diagnostic.isAdmin ? 'text-green-600' : 'text-red-600'}`}>
                    {diagnostic.isAdmin ? '✅' : '❌'} 
                    <span>É Admin: {diagnostic.isAdmin ? 'Sim' : 'Não'}</span>
                  </div>
                  
                  <div className="text-gray-600">
                    👤 <strong>Role no Perfil:</strong> {diagnostic.profileRole || 'Não definido'}
                  </div>
                  
                  <div className="text-gray-600">
                    📊 <strong>Planos Existentes:</strong> {diagnostic.plansCount}
                  </div>
                  
                  {diagnostic.rawMetadata && (
                    <div className="text-gray-600">
                      📋 <strong>Metadados:</strong> 
                      <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-auto">
                        {JSON.stringify(diagnostic.rawMetadata, null, 2)}
                      </pre>
                    </div>
                  )}
                </>
              )}

              {diagnostic.error && (
                <div className="text-red-600">
                  ❌ <strong>Erro:</strong> {diagnostic.error}
                </div>
              )}
            </div>
          </div>
        )}

        {diagnostic?.isLoggedIn && (
          <div className="space-y-3">
            {!diagnostic.isAdmin && (
              <button
                onClick={makeUserAdmin}
                disabled={loading}
                className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded disabled:opacity-50"
              >
                {loading ? '⏳ Processando...' : '🛡️ Tornar-se Admin'}
              </button>
            )}

            <button
              onClick={testPlanCreation}
              disabled={loading}
              className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
            >
              {loading ? '⏳ Testando...' : '🧪 Testar Criação de Plano'}
            </button>
          </div>
        )}

        {testResult && (
          <div className="bg-gray-50 p-4 rounded border">
            <h3 className="font-semibold mb-2">📝 Resultado do Teste:</h3>
            <pre className="text-sm whitespace-pre-wrap">{testResult}</pre>
          </div>
        )}
      </div>

      <div className="mt-6 p-4 bg-blue-50 rounded border border-blue-200">
        <h3 className="font-semibold text-blue-800 mb-2">💡 Instruções:</h3>
        <ol className="text-sm text-blue-700 space-y-1">
          <li>1. Execute o diagnóstico para verificar seu status</li>
          <li>2. Se não for admin, clique em "Tornar-se Admin"</li>
          <li>3. Teste a criação de planos</li>
          <li>4. Se ainda der erro, verifique as políticas RLS no Supabase</li>
        </ol>
      </div>
    </div>
  );
};

export default AdminPermissionsFixer;