// Teste simples para verificar conectividade com Supabase
import { supabase } from './src/integrations/supabase/client.js';

async function testSupabaseConnection() {
  try {
    console.log('🔍 Testando conexão com Supabase...');
    
    // Teste 1: Verificar se consegue fazer uma query simples
    const { data: testData, error: testError } = await supabase
      .from('profiles')
      .select('count', { count: 'exact', head: true });
    
    if (testError) {
      console.error('❌ Erro na conexão com Supabase:', testError);
      return false;
    }
    
    console.log('✅ Conexão com Supabase OK - Profiles count:', testData);
    
    // Teste 2: Verificar se a tabela trial_configs existe
    const { data: configData, error: configError } = await supabase
      .from('trial_configs')
      .select('*')
      .limit(1);
    
    if (configError) {
      console.error('❌ Erro ao acessar trial_configs:', configError);
      console.log('📝 Tabela trial_configs pode não existir ainda');
      return false;
    }
    
    console.log('✅ Tabela trial_configs acessível:', configData);
    
    // Teste 3: Tentar fazer um upsert simples
    const { error: upsertError } = await supabase
      .from('trial_configs')
      .upsert({
        key: 'test_key',
        value: 'test_value',
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'key'
      });
    
    if (upsertError) {
      console.error('❌ Erro no upsert de teste:', upsertError);
      return false;
    }
    
    console.log('✅ Upsert de teste funcionando');
    
    // Limpar teste
    await supabase
      .from('trial_configs')
      .delete()
      .eq('key', 'test_key');
    
    console.log('🎉 Todos os testes passaram! Supabase está funcionando.');
    return true;
    
  } catch (error) {
    console.error('💥 Erro geral no teste:', error);
    return false;
  }
}

testSupabaseConnection();
