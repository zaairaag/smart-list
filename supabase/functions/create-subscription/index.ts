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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Verificar autenticação
    const {
      data: { user },
    } = await supabaseClient.auth.getUser()

    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const { user_id, plan_id } = await req.json()

    if (user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Forbidden' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Buscar plano específico ou plano ativo padrão
    let planQuery = supabaseClient.from('subscription_plans').select('*');
    
    if (plan_id) {
      planQuery = planQuery.eq('id', plan_id).eq('active', true);
    } else {
      planQuery = planQuery.eq('active', true).order('price', { ascending: true }).limit(1);
    }
    
    const { data: plan } = await planQuery.single();

    if (!plan) {
      return new Response(
        JSON.stringify({ error: plan_id ? 'Plan not found or inactive' : 'No active plan found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log(`Using plan: ${plan.name} (${plan.id}) - R$ ${plan.price}`);

    // Buscar perfil do usuário
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('display_name, cpf, whatsapp, telefone, endereco_completo')
      .eq('user_id', user.id)
      .single()

    // Buscar configuração ativa do Mercado Pago dinamicamente do banco
    const serviceClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Priorizar production, fallback para sandbox
    let environment = 'production'
    let { data: config } = await serviceClient.rpc('get_active_payment_config', {
      p_gateway_name: 'mercadopago',
      p_environment: environment
    })

    // Se não encontrou production, tentar sandbox
    if (!config) {
      environment = 'sandbox'
      const sandboxResult = await serviceClient.rpc('get_active_payment_config', {
        p_gateway_name: 'mercadopago', 
        p_environment: environment
      })
      config = sandboxResult.data
    }
    
    if (!config || !config.access_token) {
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

    console.log(`Using Mercado Pago config: ${config.gateway_name} (${config.environment})`)

    const preference = {
      items: [
        {
          title: plan.name,
          quantity: 1,
          unit_price: plan.price,
          currency_id: plan.currency || 'BRL'
        }
      ],
      payer: {
        email: user.email,
        name: profile?.display_name || user.email?.split('@')[0] || 'Usuario',
        identification: profile?.cpf ? {
          type: 'CPF',
          number: profile.cpf
        } : undefined,
        phone: profile?.whatsapp ? {
          area_code: profile.whatsapp.substring(0, 2),
          number: profile.whatsapp.substring(2)
        } : undefined,
        address: profile?.endereco_completo ? {
          street_name: profile.endereco_completo.logradouro || '',
          street_number: parseInt(profile.endereco_completo.numero || '0'),
          zip_code: profile.endereco_completo.cep || ''
        } : undefined
      },
      back_urls: {
        success: `${Deno.env.get('SITE_URL')}/subscription/success`,
        failure: `${Deno.env.get('SITE_URL')}/subscription/failure`,
        pending: `${Deno.env.get('SITE_URL')}/subscription/pending`
      },
      auto_return: 'approved',
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/mercadopago-webhook`,
      external_reference: user.id,
      metadata: {
        user_id: user.id,
        plan_id: plan.id,
        trial_days: plan.trial_days
      }
    }

    // Criar preferência no Mercado Pago
    const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${config.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(preference)
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error('Mercado Pago error:', errorData)
      return new Response(
        JSON.stringify({ error: 'Failed to create payment preference' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const preferenceData = await response.json()

    // Criar registro de assinatura pendente
    const { data: subscription, error: subError } = await supabaseClient
      .from('subscriptions')
      .upsert({
        user_id: user.id,
        status: 'pending',
        mercadopago_subscription_id: preferenceData.id
      }, {
        onConflict: 'user_id'
      })
      .select()
      .single()

    if (subError) {
      console.error('Error creating subscription:', subError)
      return new Response(
        JSON.stringify({ error: 'Failed to create subscription record' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    return new Response(
      JSON.stringify({
        payment_url: preferenceData.init_point,
        preference_id: preferenceData.id,
        subscription_id: subscription.id,
        plan: {
          id: plan.id,
          name: plan.name,
          price: plan.price,
          trial_days: plan.trial_days
        }
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Error in create-subscription:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
