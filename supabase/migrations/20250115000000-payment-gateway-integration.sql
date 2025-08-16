-- Migração para integração completa do sistema de pagamentos
-- Criação das tabelas e funções necessárias para sincronização

-- Tabela para configurações de gateway de pagamento
CREATE TABLE IF NOT EXISTS public.payment_gateway_configs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    gateway_name TEXT NOT NULL DEFAULT 'mercadopago',
    environment TEXT NOT NULL CHECK (environment IN ('sandbox', 'production')),
    public_key TEXT,
    access_token TEXT,
    client_id TEXT,
    client_secret TEXT,
    webhook_secret TEXT,
    webhook_url TEXT,
    webhook_events TEXT[],
    auto_capture BOOLEAN DEFAULT true,
    statement_descriptor TEXT,
    notification_url TEXT,
    binary_mode BOOLEAN DEFAULT false,
    active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(gateway_name, environment)
);

-- Tabela para logs de transações de pagamento
CREATE TABLE IF NOT EXISTS public.payment_transaction_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    transaction_id TEXT,
    payment_id TEXT,
    subscription_id UUID REFERENCES public.user_subscriptions(id),
    user_id UUID REFERENCES auth.users(id),
    plan_id UUID REFERENCES public.subscription_plans(id),
    event_type TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'pending', 'processing', 'refunded')),
    amount DECIMAL(10,2),
    currency TEXT DEFAULT 'BRL',
    gateway_name TEXT DEFAULT 'mercadopago',
    gateway_response JSONB DEFAULT '{}',
    gateway_error JSONB DEFAULT '{}',
    webhook_id TEXT,
    webhook_received_at TIMESTAMP WITH TIME ZONE,
    webhook_processed_at TIMESTAMP WITH TIME ZONE,
    webhook_retries INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_payment_gateway_configs_active ON public.payment_gateway_configs(gateway_name, environment, active);
CREATE INDEX IF NOT EXISTS idx_payment_transaction_logs_user ON public.payment_transaction_logs(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_payment_transaction_logs_status ON public.payment_transaction_logs(status, created_at);
CREATE INDEX IF NOT EXISTS idx_payment_transaction_logs_payment ON public.payment_transaction_logs(payment_id);

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_payment_gateway_configs_updated_at 
    BEFORE UPDATE ON public.payment_gateway_configs 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Função para obter configuração ativa (usada pelas Edge Functions)
CREATE OR REPLACE FUNCTION public.get_active_payment_config(
    p_gateway_name TEXT DEFAULT 'mercadopago',
    p_environment TEXT DEFAULT 'sandbox'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    config_record RECORD;
BEGIN
    SELECT 
        gateway_name,
        environment,
        public_key,
        access_token,
        client_id,
        client_secret,
        webhook_secret,
        webhook_url,
        webhook_events,
        auto_capture,
        statement_descriptor,
        notification_url,
        binary_mode,
        metadata
    INTO config_record
    FROM public.payment_gateway_configs
    WHERE gateway_name = p_gateway_name 
      AND environment = p_environment 
      AND active = true
    ORDER BY updated_at DESC
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    RETURN to_jsonb(config_record);
END;
$$;

-- Função para obter configuração completa (usada pelo admin)
CREATE OR REPLACE FUNCTION public.get_payment_gateway_config(
    p_gateway_name TEXT DEFAULT 'mercadopago',
    p_environment TEXT DEFAULT 'sandbox'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    config_record RECORD;
BEGIN
    SELECT 
        id,
        gateway_name,
        environment,
        public_key,
        access_token,
        client_id,
        client_secret,
        webhook_secret,
        webhook_url,
        webhook_events,
        auto_capture,
        statement_descriptor,
        notification_url,
        binary_mode,
        active,
        metadata,
        created_at,
        updated_at
    INTO config_record
    FROM public.payment_gateway_configs
    WHERE gateway_name = p_gateway_name 
      AND environment = p_environment
    ORDER BY updated_at DESC
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    RETURN to_jsonb(config_record);
END;
$$;

-- Função para salvar configuração do gateway
CREATE OR REPLACE FUNCTION public.save_payment_gateway_config(
    p_gateway_name TEXT DEFAULT 'mercadopago',
    p_environment TEXT DEFAULT 'sandbox',
    p_config JSONB DEFAULT '{}'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    config_id UUID;
    result_record RECORD;
BEGIN
    -- Verificar se já existe configuração
    SELECT id INTO config_id
    FROM public.payment_gateway_configs
    WHERE gateway_name = p_gateway_name AND environment = p_environment;

    IF config_id IS NOT NULL THEN
        -- Atualizar configuração existente
        UPDATE public.payment_gateway_configs
        SET 
            public_key = COALESCE(p_config->>'public_key', public_key),
            access_token = COALESCE(p_config->>'access_token', access_token),
            client_id = COALESCE(p_config->>'client_id', client_id),
            client_secret = COALESCE(p_config->>'client_secret', client_secret),
            webhook_secret = COALESCE(p_config->>'webhook_secret', webhook_secret),
            webhook_url = COALESCE(p_config->>'webhook_url', webhook_url),
            webhook_events = CASE 
                WHEN p_config ? 'webhook_events' THEN 
                    ARRAY(SELECT jsonb_array_elements_text(p_config->'webhook_events'))
                ELSE webhook_events 
            END,
            auto_capture = COALESCE((p_config->>'auto_capture')::boolean, auto_capture),
            statement_descriptor = COALESCE(p_config->>'statement_descriptor', statement_descriptor),
            notification_url = COALESCE(p_config->>'notification_url', notification_url),
            binary_mode = COALESCE((p_config->>'binary_mode')::boolean, binary_mode),
            active = COALESCE((p_config->>'active')::boolean, active),
            metadata = COALESCE(p_config->'metadata', metadata),
            updated_at = NOW()
        WHERE id = config_id;
    ELSE
        -- Inserir nova configuração
        INSERT INTO public.payment_gateway_configs (
            gateway_name,
            environment,
            public_key,
            access_token,
            client_id,
            client_secret,
            webhook_secret,
            webhook_url,
            webhook_events,
            auto_capture,
            statement_descriptor,
            notification_url,
            binary_mode,
            active,
            metadata
        ) VALUES (
            p_gateway_name,
            p_environment,
            p_config->>'public_key',
            p_config->>'access_token',
            p_config->>'client_id',
            p_config->>'client_secret',
            p_config->>'webhook_secret',
            p_config->>'webhook_url',
            CASE 
                WHEN p_config ? 'webhook_events' THEN 
                    ARRAY(SELECT jsonb_array_elements_text(p_config->'webhook_events'))
                ELSE ARRAY[]::TEXT[]
            END,
            COALESCE((p_config->>'auto_capture')::boolean, true),
            p_config->>'statement_descriptor',
            p_config->>'notification_url',
            COALESCE((p_config->>'binary_mode')::boolean, false),
            COALESCE((p_config->>'active')::boolean, true),
            COALESCE(p_config->'metadata', '{}')
        ) RETURNING id INTO config_id;
    END IF;

    -- Retornar configuração atualizada
    SELECT 
        id,
        gateway_name,
        environment,
        public_key,
        access_token,
        client_id,
        client_secret,
        webhook_secret,
        webhook_url,
        webhook_events,
        auto_capture,
        statement_descriptor,
        notification_url,
        binary_mode,
        active,
        metadata,
        created_at,
        updated_at
    INTO result_record
    FROM public.payment_gateway_configs
    WHERE id = config_id;

    RETURN to_jsonb(result_record);
END;
$$;

-- Função para registrar log de transação
CREATE OR REPLACE FUNCTION public.log_payment_transaction(
    p_event_type TEXT,
    p_status TEXT,
    p_data JSONB DEFAULT '{}'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    log_id UUID;
    result_record RECORD;
BEGIN
    INSERT INTO public.payment_transaction_logs (
        transaction_id,
        payment_id,
        subscription_id,
        user_id,
        plan_id,
        event_type,
        status,
        amount,
        currency,
        gateway_name,
        gateway_response,
        gateway_error,
        webhook_id,
        webhook_received_at,
        webhook_processed_at,
        webhook_retries,
        metadata
    ) VALUES (
        p_data->>'transaction_id',
        p_data->>'payment_id',
        (p_data->>'subscription_id')::UUID,
        (p_data->>'user_id')::UUID,
        (p_data->>'plan_id')::UUID,
        p_event_type,
        p_status,
        (p_data->>'amount')::DECIMAL,
        COALESCE(p_data->>'currency', 'BRL'),
        COALESCE(p_data->>'gateway_name', 'mercadopago'),
        COALESCE(p_data->'gateway_response', '{}'),
        COALESCE(p_data->'gateway_error', '{}'),
        p_data->>'webhook_id',
        CASE WHEN p_data ? 'webhook_received_at' THEN (p_data->>'webhook_received_at')::TIMESTAMP WITH TIME ZONE ELSE NULL END,
        CASE WHEN p_data ? 'webhook_processed_at' THEN (p_data->>'webhook_processed_at')::TIMESTAMP WITH TIME ZONE ELSE NULL END,
        COALESCE((p_data->>'webhook_retries')::INTEGER, 0),
        COALESCE(p_data->'metadata', '{}')
    ) RETURNING id INTO log_id;

    -- Retornar log criado
    SELECT 
        id,
        transaction_id,
        payment_id,
        subscription_id,
        user_id,
        plan_id,
        event_type,
        status,
        amount,
        currency,
        gateway_name,
        gateway_response,
        gateway_error,
        webhook_id,
        webhook_received_at,
        webhook_processed_at,
        webhook_retries,
        metadata,
        created_at
    INTO result_record
    FROM public.payment_transaction_logs
    WHERE id = log_id;

    RETURN to_jsonb(result_record);
END;
$$;

-- Políticas RLS
ALTER TABLE public.payment_gateway_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transaction_logs ENABLE ROW LEVEL SECURITY;

-- Apenas admins podem ver/editar configurações de gateway
CREATE POLICY "Admins can manage payment gateway configs" ON public.payment_gateway_configs
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- Usuários podem ver seus próprios logs, admins podem ver todos
CREATE POLICY "Users can view own payment logs" ON public.payment_transaction_logs
    FOR SELECT USING (
        user_id = auth.uid() OR 
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE user_id = auth.uid() AND role = 'admin'
        )
    );

-- Apenas sistema pode inserir logs (via service role)
CREATE POLICY "System can insert payment logs" ON public.payment_transaction_logs
    FOR INSERT WITH CHECK (true);

-- Comentários para documentação
COMMENT ON TABLE public.payment_gateway_configs IS 'Configurações dos gateways de pagamento por ambiente';
COMMENT ON TABLE public.payment_transaction_logs IS 'Logs de todas as transações de pagamento';
COMMENT ON FUNCTION public.get_active_payment_config IS 'Obtém configuração ativa do gateway para uso nas Edge Functions';
COMMENT ON FUNCTION public.get_payment_gateway_config IS 'Obtém configuração completa do gateway para administração';
COMMENT ON FUNCTION public.save_payment_gateway_config IS 'Salva configuração do gateway (apenas admins)';
COMMENT ON FUNCTION public.log_payment_transaction IS 'Registra log de transação de pagamento';