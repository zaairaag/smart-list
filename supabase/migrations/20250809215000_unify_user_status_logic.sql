CREATE OR REPLACE FUNCTION get_users_with_status()
RETURNS TABLE (
    user_id uuid,
    display_name text,
    avatar_url text,
    role text,
    account_status text,
    subscription_status text,
    trial_started_at timestamptz,
    trial_expires_at timestamptz,
    trial_used boolean,
    created_at timestamptz,
    status text -- Campo calculado
)
LANGUAGE plpgsql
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
        p.trial_started_at,
        p.trial_expires_at,
        p.trial_used,
        p.created_at,
        -- Lógica de status unificada
        CASE
            WHEN p.role = 'admin' THEN 'admin'
            WHEN p.subscription_status = 'premium' THEN 'premium'
            WHEN p.account_status = 'suspended' OR (p.trial_expires_at IS NOT NULL AND p.trial_expires_at < now()) THEN 'trial_expired'
            ELSE 'testing'
        END::text AS status
    FROM
        profiles p;
END;
$$;
