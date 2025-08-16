-- Criar função RPC para buscar usuários com email para o painel administrativo
-- Esta função é necessária para que o painel administrativo possa exibir os dados dos usuários
-- incluindo o email que vem da tabela auth.users

CREATE OR REPLACE FUNCTION get_users_with_email_for_admin()
RETURNS TABLE (
    user_id uuid,
    display_name text,
    avatar_url text,
    role text,
    account_status text,
    subscription_status text,
    trial_start_date timestamptz,
    trial_end_date timestamptz,
    trial_used boolean,
    created_at timestamptz,
    user_classification text,
    classification_display text,
    user_email text,
    cpf text,
    whatsapp text,
    email_personalizado text
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.user_id,
        p.display_name,
        p.avatar_url,
        p.role,
        p.account_status,
        p.subscription_status,
        p.trial_started_at as trial_start_date,
        p.trial_expires_at as trial_end_date,
        p.trial_used,
        p.created_at,
        -- Classificação do usuário baseada na lógica unificada
        CASE
            WHEN p.role = 'admin' THEN 'ADMIN'
            WHEN p.subscription_status = 'premium' THEN 'PAGO_ATIVO'
            WHEN p.account_status = 'suspended' OR (p.trial_expires_at IS NOT NULL AND p.trial_expires_at < now()) THEN 'TRIAL_EXPIRADO'
            ELSE 'TRIAL_ATIVO'
        END::text AS user_classification,
        -- Display da classificação
        CASE
            WHEN p.role = 'admin' THEN 'Administrador'
            WHEN p.subscription_status = 'premium' THEN 'Premium Ativo'
            WHEN p.account_status = 'suspended' OR (p.trial_expires_at IS NOT NULL AND p.trial_expires_at < now()) THEN 'Trial Expirado'
            ELSE 'Trial Ativo'
        END::text AS classification_display,
        -- Email do usuário da tabela auth.users
        COALESCE(au.email, p.email_personalizado, '')::text AS user_email,
        p.cpf,
        p.whatsapp,
        p.email_personalizado
    FROM
        profiles p
    LEFT JOIN
        auth.users au ON p.user_id = au.id
    ORDER BY
        p.created_at DESC;
END;
$$;

-- Garantir que apenas admins podem executar esta função
REVOKE ALL ON FUNCTION get_users_with_email_for_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_users_with_email_for_admin() TO authenticated;

-- Comentário da função
COMMENT ON FUNCTION get_users_with_email_for_admin() IS 'Função para buscar todos os usuários com email para o painel administrativo. Inclui dados do perfil e email da tabela auth.users.';