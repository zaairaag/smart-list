// Script para debugar variáveis de ambiente
console.log('🔍 Debug das Variáveis de Ambiente');
console.log('=====================================');

// Verificar se estamos em desenvolvimento ou produção
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('MODE:', import.meta?.env?.MODE || 'N/A');

// Verificar variáveis do Supabase
console.log('\n📊 Variáveis do Supabase:');
console.log('VITE_SUPABASE_URL:', import.meta?.env?.VITE_SUPABASE_URL || 'UNDEFINED');
console.log('VITE_SUPABASE_PUBLISHABLE_KEY:', import.meta?.env?.VITE_SUPABASE_PUBLISHABLE_KEY ? 'DEFINIDA' : 'UNDEFINED');
console.log('VITE_SUPABASE_PROJECT_ID:', import.meta?.env?.VITE_SUPABASE_PROJECT_ID || 'UNDEFINED');

// Verificar se as variáveis estão sendo carregadas
const supabaseUrl = import.meta?.env?.VITE_SUPABASE_URL;
const supabaseKey = import.meta?.env?.VITE_SUPABASE_PUBLISHABLE_KEY;

console.log('\n✅ Status das Configurações:');
console.log('URL válida:', supabaseUrl ? '✅' : '❌');
console.log('Key válida:', supabaseKey ? '✅' : '❌');

if (!supabaseUrl || !supabaseKey) {
  console.log('\n❌ PROBLEMA IDENTIFICADO:');
  console.log('As variáveis de ambiente não estão sendo carregadas corretamente!');
  console.log('\n🛠️ Soluções:');
  console.log('1. Verificar se o arquivo .env existe');
  console.log('2. Verificar se as variáveis começam com VITE_');
  console.log('3. Verificar se as variáveis estão configuradas no Vercel');
} else {
  console.log('\n✅ Variáveis carregadas com sucesso!');
}