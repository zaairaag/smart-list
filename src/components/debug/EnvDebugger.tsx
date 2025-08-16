import React from 'react';

const EnvDebugger: React.FC = () => {
  const envVars = {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_SUPABASE_PROJECT_ID: import.meta.env.VITE_SUPABASE_PROJECT_ID,
    MODE: import.meta.env.MODE,
    DEV: import.meta.env.DEV,
    PROD: import.meta.env.PROD,
  };

  const isProduction = import.meta.env.PROD;
  
  // Só mostrar em desenvolvimento ou se houver erro
  const hasError = !envVars.VITE_SUPABASE_URL || !envVars.VITE_SUPABASE_PUBLISHABLE_KEY;
  
  if (isProduction && !hasError) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-black/90 text-white p-4 rounded-lg max-w-md text-xs z-50">
      <h3 className="font-bold mb-2">🔍 Debug Environment</h3>
      
      <div className="space-y-1">
        <div>
          <strong>Mode:</strong> {envVars.MODE} 
          {envVars.DEV && <span className="text-blue-400"> (DEV)</span>}
          {envVars.PROD && <span className="text-red-400"> (PROD)</span>}
        </div>
        
        <div>
          <strong>Supabase URL:</strong> 
          <span className={envVars.VITE_SUPABASE_URL ? 'text-green-400' : 'text-red-400'}>
            {envVars.VITE_SUPABASE_URL ? ' ✅ OK' : ' ❌ MISSING'}
          </span>
        </div>
        
        <div>
          <strong>Supabase Key:</strong> 
          <span className={envVars.VITE_SUPABASE_PUBLISHABLE_KEY ? 'text-green-400' : 'text-red-400'}>
            {envVars.VITE_SUPABASE_PUBLISHABLE_KEY ? ' ✅ OK' : ' ❌ MISSING'}
          </span>
        </div>
        
        <div>
          <strong>Project ID:</strong> 
          <span className={envVars.VITE_SUPABASE_PROJECT_ID ? 'text-green-400' : 'text-red-400'}>
            {envVars.VITE_SUPABASE_PROJECT_ID ? ' ✅ OK' : ' ❌ MISSING'}
          </span>
        </div>
      </div>
      
      {hasError && (
        <div className="mt-3 p-2 bg-red-900/50 rounded">
          <div className="text-red-300 font-bold">❌ Erro de Configuração</div>
          <div className="text-xs mt-1">
            Variáveis de ambiente não configuradas. 
            {isProduction ? ' Verificar Vercel.' : ' Verificar .env local.'}
          </div>
        </div>
      )}
    </div>
  );
};

export default EnvDebugger;