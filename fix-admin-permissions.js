// Script para verificar e corrigir permissões de admin
import { createClient } from '@supabase/supabase-js';

// Configuração do Supabase
const supabaseUrl = 'https://keptdcczjdagiivizncx.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtlcHRkY2N6amRhZ2lpdml6bmN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI3NzgwMDcsImV4cCI6MjA2ODM1NDAwN30.cK7npj3Yqs8M3Sm0csoNuMiIQ63nfsVbh6J6wvHa9gc';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkAndFixAdminPermissions() {
  console.log('🔍 Verificando permissões de admin...');
  
  try {
    // 1. Verificar usuário atual
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      console.log('❌ Usuário não autenticado. Faça login primeiro.');
      return;
    }
    
    console.log('👤 Usuário atual:', user.email);
    console.log('🔑 User ID:', user.id);
    
    // 2. Verificar se é admin
    const { data: isAdminResult, error: adminError } = await supabase
      .rpc('is_admin', { user_uuid: user.id });
    
    console.log('🛡️ É admin?', isAdminResult);
    
    if (adminError) {
      console.log('❌ Erro ao verificar admin:', adminError);
    }
    
    // 3. Verificar raw_user_meta_data
    console.log('📋 Metadados do usuário:', user.user_metadata);
    console.log('📋 Raw metadados:', user.raw_user_meta_data);
    
    // 4. Verificar perfil
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();
    
    if (profileError) {
      console.log('❌ Erro ao buscar perfil:', profileError);
    } else {
      console.log('👤 Perfil:', {
        role: profile.role,
        subscription_status: profile.subscription_status,
        account_status: profile.account_status
      });
    }
    
    // 5. Tentar criar um plano de teste
    console.log('\n🧪 Testando criação de plano...');
    
    const { data: planData, error: planError } = await supabase
      .from('subscription_plans')
      .insert({
        name: 'Teste Admin',
        description: 'Plano de teste para verificar permissões',
        price: 9.99,
        duration_months: 1,
        features: ['teste'],
        active: false,
        position: 999
      })
      .select()
      .single();
    
    if (planError) {
      console.log('❌ ERRO ao criar plano:', planError.message);
      
      // Verificar se é problema de RLS
      if (planError.message.includes('row-level security policy')) {
        console.log('\n🔧 SOLUÇÃO NECESSÁRIA:');
        console.log('1. Você precisa ter permissões de admin');
        console.log('2. Ou não existem planos ainda (para seeding inicial)');
        
        // Verificar quantos planos existem
        const { data: existingPlans, error: countError } = await supabase
          .from('subscription_plans')
          .select('id', { count: 'exact' });
        
        if (!countError) {
          console.log(`📊 Planos existentes: ${existingPlans?.length || 0}`);
          
          if (existingPlans?.length === 0) {
            console.log('✅ Como não há planos, você deveria poder criar (seeding)');
          }
        }
      }
    } else {
      console.log('✅ Plano criado com sucesso:', planData.id);
      
      // Limpar o plano de teste
      await supabase
        .from('subscription_plans')
        .delete()
        .eq('id', planData.id);
      
      console.log('🧹 Plano de teste removido');
    }
    
  } catch (error) {
    console.error('💥 Erro geral:', error);
  }
}

// Função para tornar usuário admin
async function makeUserAdmin(email) {
  console.log(`🔧 Tentando tornar ${email} admin...`);
  
  try {
    // Atualizar raw_user_meta_data
    const { error } = await supabase.auth.admin.updateUserById(
      user.id,
      {
        user_metadata: { role: 'admin' }
      }
    );
    
    if (error) {
      console.log('❌ Erro ao atualizar metadados:', error);
    } else {
      console.log('✅ Metadados atualizados');
    }
    
    // Atualizar perfil
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ role: 'admin' })
      .eq('user_id', user.id);
    
    if (profileError) {
      console.log('❌ Erro ao atualizar perfil:', profileError);
    } else {
      console.log('✅ Perfil atualizado');
    }
    
  } catch (error) {
    console.error('💥 Erro ao tornar admin:', error);
  }
}

// Executar verificação
checkAndFixAdminPermissions();

// Exportar função para uso manual
export { checkAndFixAdminPermissions, makeUserAdmin };