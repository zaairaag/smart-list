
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
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const body = await req.json()
    console.log('Mercado Pago webhook received:', body)

    // Verificar se é uma notificação de pagamento
    if (body.type !== 'payment') {
      console.log('Ignoring non-payment notification:', body.type)
      return new Response('OK', { status: 200 })
    }

    const paymentId = body.data?.id
    if (!paymentId) {
      console.log('No payment ID provided')
      return new Response('No payment ID provided', { status: 400 })
    }

    // Buscar configuração ativa do Mercado Pago dinamicamente
    // Priorizar production, fallback para sandbox
    let environment = 'production'
    let { data: config } = await supabaseClient.rpc('get_active_payment_config', {
      p_gateway_name: 'mercadopago',
      p_environment: environment
    })

    // Se não encontrou production, tentar sandbox
    if (!config) {
      environment = 'sandbox'
      const sandboxResult = await supabaseClient.rpc('get_active_payment_config', {
        p_gateway_name: 'mercadopago', 
        p_environment: environment
      })
      config = sandboxResult.data
    }
    
    if (!config || !config.access_token) {
      console.error('Mercado Pago não configurado. Configure as credenciais em /admin/planos → Pagamentos')
      return new Response('Mercado Pago não configurado', { status: 500 })
    }

    console.log(`Using Mercado Pago webhook config: ${config.environment}`)

    console.log('Fetching payment details for ID:', paymentId)
    const paymentResponse = await fetch(`https://api.mercadopago.com/v1/payments/${paymentId}`, {
      headers: {
        'Authorization': `Bearer ${config.access_token}`
      }
    })

    if (!paymentResponse.ok) {
      console.error('Failed to fetch payment details:', paymentResponse.status)
      return new Response('Failed to fetch payment', { status: 500 })
    }

    const paymentData = await paymentResponse.json()
    console.log('Payment data retrieved:', {
      id: paymentData.id,
      status: paymentData.status,
      external_reference: paymentData.external_reference,
      checkout_type: paymentData.metadata?.checkout_type
    })

    const userId = paymentData.external_reference
    const status = paymentData.status
    const checkoutType = paymentData.metadata?.checkout_type || 'tradicional'

    if (!userId) {
      console.error('No user ID in payment external_reference')
      return new Response('No user ID found', { status: 400 })
    }

    // Processar baseado no status do pagamento
    let subscriptionStatus = 'pending'
    let currentPeriodStart = null
    let currentPeriodEnd = null

    switch (status) {
      case 'approved':
        subscriptionStatus = 'active'
        currentPeriodStart = new Date().toISOString()
        // 30 dias a partir de hoje
        const endDate = new Date()
        endDate.setDate(endDate.getDate() + 30)
        currentPeriodEnd = endDate.toISOString()
        console.log('Payment approved, activating subscription')
        break
      case 'rejected':
      case 'cancelled':
        subscriptionStatus = 'cancelled'
        console.log('Payment rejected/cancelled')
        break
      case 'pending':
      case 'in_process':
        subscriptionStatus = 'pending'
        console.log('Payment pending')
        break
      default:
        console.log('Unknown payment status:', status)
        return new Response('OK', { status: 200 })
    }

    // Determinar o mercadopago_subscription_id baseado no tipo de checkout
    let mercadopagoSubscriptionId = null
    if (checkoutType === 'transparente') {
      // Para checkout transparente, usar o payment ID
      mercadopagoSubscriptionId = paymentData.id.toString()
    } else {
      // Para checkout tradicional, usar preference_id se disponível
      mercadopagoSubscriptionId = paymentData.preference_id || paymentData.id.toString()
    }

    console.log('Updating subscription:', {
      user_id: userId,
      status: subscriptionStatus,
      mercadopago_subscription_id: mercadopagoSubscriptionId,
      checkout_type: checkoutType
    })

    // Atualizar assinatura no banco
    const { error: subError } = await supabaseClient
      .from('subscriptions')
      .upsert({
        user_id: userId,
        status: subscriptionStatus,
        current_period_start: currentPeriodStart,
        current_period_end: currentPeriodEnd,
        mercadopago_subscription_id: mercadopagoSubscriptionId,
        mercadopago_customer_id: paymentData.payer?.id?.toString()
      }, {
        onConflict: 'user_id'
      })

    if (subError) {
      console.error('Error updating subscription:', subError)
      return new Response('Database error', { status: 500 })
    }

    // Atualizar perfil do usuário
    const profileStatus = subscriptionStatus === 'active' ? 'premium' : 'free'
    const { error: profileError } = await supabaseClient
      .from('profiles')
      .update({
        subscription_status: profileStatus,
        trial_used: status === 'approved' // Marca trial como usado quando paga
      })
      .eq('user_id', userId)

    if (profileError) {
      console.error('Error updating profile:', profileError)
      return new Response('Profile update error', { status: 500 })
    }

    // Buscar dados do usuário para automação
    const { data: userProfile, error: userError } = await supabaseClient
      .from('profiles')
      .select('email, full_name, phone')
      .eq('user_id', userId)
      .single()

    if (userError) {
      console.error('Error fetching user profile:', userError)
    }

    // Registrar evento completo para automação
    const eventType = `payment.${status}` // payment.approved, payment.rejected, etc
    const automationData = {
      trigger_email_marketing: status === 'approved',
      trigger_whatsapp: status === 'approved',
      customer_segment: status === 'approved' ? 'premium' : 'trial',
      payment_value_range: paymentData.transaction_amount > 50 ? 'premium' : 'basic',
      checkout_flow: checkoutType
    }

    await supabaseClient
      .from('webhook_events')
      .insert({
        event_type: eventType,
        webhook_source: 'mercadopago',
        user_id: userId,
        customer_email: userProfile?.email || paymentData.payer?.email,
        customer_name: userProfile?.full_name || paymentData.payer?.first_name + ' ' + (paymentData.payer?.last_name || ''),
        customer_phone: userProfile?.phone || paymentData.payer?.phone,
        payment_id: paymentId,
        transaction_amount: paymentData.transaction_amount,
        currency: paymentData.currency_id || 'BRL',
        payment_status: status,
        payment_method: paymentData.payment_method_id,
        checkout_type: checkoutType,
        raw_webhook_data: paymentData,
        automation_triggered: false, // Será marcado como true quando processar automação
        automation_data: automationData
      })

    console.log(`Webhook event logged: ${eventType} for user ${userId}`)

    // Se pagamento aprovado, criar notificação
    if (status === 'approved') {
      await supabaseClient
        .from('notificacoes')
        .insert({
          user_id: userId,
          tipo: 'subscription',
          titulo: 'Assinatura Ativada!',
          mensagem: 'Sua assinatura premium foi ativada com sucesso. Aproveite todos os recursos!',
          dados_extra: {
            payment_id: paymentId,
            amount: paymentData.transaction_amount,
            checkout_type: checkoutType,
            automation_ready: true // Indica que automação pode ser disparada
          }
        })
      
      console.log('Success notification created for user:', userId)
    }

    console.log(`Subscription processed successfully for user ${userId} with status ${subscriptionStatus}`)
    
    return new Response('OK', { 
      status: 200,
      headers: corsHeaders
    })

  } catch (error) {
    console.error('Error in mercadopago-webhook:', error)
    return new Response('Internal server error', { 
      status: 500,
      headers: corsHeaders
    })
  }
})
