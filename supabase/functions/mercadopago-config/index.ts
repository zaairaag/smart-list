
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, cache-control, pragma, expires',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Criar cliente Supabase usando service role
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Buscar configuração ativa do Mercado Pago
    // Priorizar production, fallback para sandbox se não encontrar
    let environment = 'production'
    let { data: config } = await supabase.rpc('get_active_payment_config', {
      p_gateway_name: 'mercadopago',
      p_environment: environment
    })

    // Se não encontrou production, tentar sandbox
    if (!config) {
      environment = 'sandbox'
      const sandboxResult = await supabase.rpc('get_active_payment_config', {
        p_gateway_name: 'mercadopago', 
        p_environment: environment
      })
      config = sandboxResult.data
    }
    
    if (!config || !config.public_key) {
      return new Response(
        JSON.stringify({ 
          error: 'Mercado Pago não configurado. Configure as credenciais em /admin/planos → Pagamentos'
        }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    return new Response(
      JSON.stringify({ 
        public_key: config.public_key,
        environment: config.environment,
        gateway_name: config.gateway_name
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error in mercadopago-config:', error)
    return new Response(
      JSON.stringify({ error: 'Erro ao carregar configuração do Mercado Pago' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
