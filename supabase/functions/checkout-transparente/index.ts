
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
      console.log('User not authenticated')
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const { 
      payment_method_id, 
      payment_type, 
      installments = 1, 
      card_token,
      user_id,
      plan_id,
      device_id
    } = await req.json()

    console.log('Payment request received:', { 
      user_id, 
      payment_type, 
      payment_method_id,
      plan_id,
      has_card_token: !!card_token
    })

    if (user_id !== user.id) {
      console.log('User ID mismatch:', { provided: user_id, actual: user.id })
      return new Response(
        JSON.stringify({ error: 'Forbidden' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Buscar plano específico ou plano ativo padrão
    let plan = null
    if (plan_id) {
      const { data: specificPlan } = await supabaseClient
        .from('subscription_plans')
        .select('*')
        .eq('id', plan_id)
        .eq('active', true)
        .single()
      plan = specificPlan
    } else {
      const { data: defaultPlan } = await supabaseClient
        .from('subscription_plans')
        .select('*')
        .eq('active', true)
        .order('price', { ascending: true })
        .limit(1)
        .single()
      plan = defaultPlan
    }

    if (!plan) {
      console.log('No active plan found')
      return new Response(
        JSON.stringify({ error: 'No active plan found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('Using plan:', plan.name, 'Price:', plan.price)

    // Buscar perfil do usuário com dados fiscais
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('display_name, cpf, whatsapp, endereco_completo, dados_fiscais_completos')
      .eq('user_id', user.id)
      .single()

    if (!profile) {
      console.log('User profile not found')
      return new Response(
        JSON.stringify({ error: 'Perfil de usuário não encontrado' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validação rigorosa do CPF
    if (!profile.cpf || profile.cpf.length < 11) {
      console.log('User CPF missing or invalid format')
      return new Response(
        JSON.stringify({ error: 'CPF é obrigatório e deve ter 11 dígitos' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validação opcional do WhatsApp se fornecido
    if (profile.whatsapp && (profile.whatsapp.length < 10 || profile.whatsapp.length > 11)) {
      console.log('WhatsApp format invalid:', profile.whatsapp?.length, 'digits')
      return new Response(
        JSON.stringify({ error: 'WhatsApp deve ter 10 ou 11 dígitos' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('User profile validated:', { 
      display_name: profile.display_name, 
      cpf_digits: profile.cpf.length,
      whatsapp_digits: profile.whatsapp?.length || 0
    })

    // Configurar dados do pagamento usando secrets
    const mercadoPagoToken = Deno.env.get('MERCADOPAGO_ACCESS_TOKEN')
    
    if (!mercadoPagoToken) {
      console.error('Mercado Pago access token not configured')
      return new Response(
        JSON.stringify({ error: 'Mercado Pago not configured' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Preparar dados do pagador com nome e sobrenome separados
    const displayNameParts = (profile?.display_name || user.email?.split('@')[0] || 'Usuario').split(' ')
    const firstName = displayNameParts[0] || 'Usuario'
    const lastName = displayNameParts.slice(1).join(' ') || 'Cliente'

    const payerData = {
      email: user.email,
      first_name: firstName,
      last_name: lastName,
      identification: {
        type: 'CPF',
        number: profile.cpf
      }
    }

    // Adicionar telefone se disponível e válido
    if (profile?.whatsapp && profile.whatsapp.length >= 10) {
      payerData.phone = {
        area_code: profile.whatsapp.substring(0, 2),
        number: profile.whatsapp.substring(2)
      }
      console.log('Phone added to payer data:', payerData.phone)
    }

    // Adicionar endereço se disponível
    if (profile?.endereco_completo) {
      payerData.address = {
        street_name: profile.endereco_completo.logradouro || '',
        street_number: parseInt(profile.endereco_completo.numero || '0'),
        zip_code: profile.endereco_completo.cep || ''
      }
      console.log('Address added to payer data')
    }

    // Configurar payload base do pagamento com informações detalhadas
    const basePayment = {
      transaction_amount: plan.price,
      description: `Assinatura Premium ${plan.name} - Acesso completo às ofertas exclusivas`,
      payment_method_id: payment_method_id,
      installments: installments,
      payer: payerData,
      external_reference: user.id,
      statement_descriptor: 'DELIVERY OFERTAS',
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/mercadopago-webhook`,
      additional_info: {
        items: [
          {
            id: `plan_${plan.id}`,
            title: `${plan.name} - Assinatura Mensal`,
            description: `Plano de assinatura premium com acesso completo às melhores ofertas de supermercados`,
            category_id: 'services',
            quantity: 1,
            unit_price: plan.price
          }
        ],
        payer: {
          first_name: firstName,
          last_name: lastName,
          phone: {
            area_code: profile?.whatsapp?.substring(0, 2) || '',
            number: profile?.whatsapp?.substring(2) || ''
          },
          address: profile?.endereco_completo ? {
            street_name: profile.endereco_completo.logradouro || '',
            street_number: profile.endereco_completo.numero || '',
            zip_code: profile.endereco_completo.cep || ''
          } : {}
        }
      },
      metadata: {
        user_id: user.id,
        plan_id: plan.id,
        checkout_type: 'transparente',
        user_email: user.email,
        plan_name: plan.name,
        device_id: device_id || 'unknown'
      }
    }

    let paymentPayload

    // Configurar payload específico por tipo de pagamento
    if (payment_type === 'pix') {
      console.log('Processing PIX payment with enhanced info')
      paymentPayload = {
        ...basePayment,
        payment_method_id: 'pix'
      }
    } else if (payment_type === 'credit_card' && card_token) {
      console.log('Processing credit card payment with enhanced info')
      paymentPayload = {
        ...basePayment,
        token: card_token
      }
    } else {
      console.log('Invalid payment data:', { payment_type, card_token_exists: !!card_token })
      return new Response(
        JSON.stringify({ error: 'Dados de pagamento inválidos' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log('Enhanced payment payload prepared:', {
      amount: paymentPayload.transaction_amount,
      method: paymentPayload.payment_method_id,
      payer_email: paymentPayload.payer.email,
      payer_name: `${paymentPayload.payer.first_name} ${paymentPayload.payer.last_name}`,
      has_items: !!paymentPayload.additional_info.items,
      statement_descriptor: paymentPayload.statement_descriptor
    })

    // Processar pagamento via API do Mercado Pago
    const response = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${mercadoPagoToken}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': `${user.id}-${Date.now()}`
      },
      body: JSON.stringify(paymentPayload)
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Mercado Pago API error:', errorText)
      
      let errorMessage = 'Falha ao processar pagamento'
      try {
        const errorData = JSON.parse(errorText)
        if (errorData.message) {
          errorMessage = errorData.message
        } else if (errorData.cause && errorData.cause.length > 0) {
          errorMessage = errorData.cause[0].description || errorMessage
        }
      } catch (e) {
        // Manter mensagem padrão
      }
      
      return new Response(
        JSON.stringify({ error: errorMessage }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const paymentData = await response.json()
    console.log('Payment created successfully with enhanced data:', {
      payment_id: paymentData.id,
      status: paymentData.status,
      payment_type: payment_type,
      statement_descriptor: paymentData.statement_descriptor
    })

    // Criar/atualizar registro de assinatura
    const subscriptionStatus = paymentData.status === 'approved' ? 'active' : 'pending'
    const currentPeriodStart = paymentData.status === 'approved' ? new Date().toISOString() : null
    const currentPeriodEnd = paymentData.status === 'approved' ? 
      new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null

    const { data: subscription, error: subError } = await supabaseClient
      .from('subscriptions')
      .upsert({
        user_id: user.id,
        status: subscriptionStatus,
        current_period_start: currentPeriodStart,
        current_period_end: currentPeriodEnd
      }, {
        onConflict: 'user_id'
      })
      .select()
      .single()

    if (subError) {
      console.error('Error creating subscription:', subError)
    } else {
      console.log('Subscription created/updated with enhanced payment info:', subscription?.id)
    }

    // Resposta baseada no tipo de pagamento
    if (payment_type === 'pix') {
      console.log('Returning enhanced PIX response with QR code')
      return new Response(
        JSON.stringify({
          payment_id: paymentData.id,
          status: paymentData.status,
          qr_code: paymentData.point_of_interaction?.transaction_data?.qr_code,
          qr_code_base64: paymentData.point_of_interaction?.transaction_data?.qr_code_base64,
          subscription_id: subscription?.id,
          statement_descriptor: paymentData.statement_descriptor
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    } else {
      console.log('Returning enhanced credit card response')
      return new Response(
        JSON.stringify({
          payment_id: paymentData.id,
          status: paymentData.status,
          status_detail: paymentData.status_detail,
          subscription_id: subscription?.id,
          statement_descriptor: paymentData.statement_descriptor
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

  } catch (error) {
    console.error('Error in enhanced checkout-transparente:', error)
    return new Response(
      JSON.stringify({ error: 'Erro interno do servidor' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
