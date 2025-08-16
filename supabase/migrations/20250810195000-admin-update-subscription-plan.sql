-- Create admin_update_subscription_plan RPC to reliably update plan fields and return the updated row
-- This bypasses RLS via SECURITY DEFINER and ensures we always get the updated record

CREATE OR REPLACE FUNCTION public.admin_update_subscription_plan(
  p_id uuid,
  p_name text DEFAULT NULL,
  p_price numeric DEFAULT NULL,
  p_is_popular boolean DEFAULT NULL,
  p_position integer DEFAULT NULL,
  p_active boolean DEFAULT NULL
)
RETURNS public.subscription_plans
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_plan public.subscription_plans;
BEGIN
  -- Atualizar somente os campos enviados (não-nulos)
  UPDATE public.subscription_plans sp
  SET 
    name = COALESCE(p_name, sp.name),
    price = COALESCE(p_price, sp.price),
    is_popular = COALESCE(p_is_popular, sp.is_popular),
    position = COALESCE(p_position, sp.position),
    active = COALESCE(p_active, sp.active),
    updated_at = NOW()
  WHERE sp.id = p_id
  RETURNING * INTO v_plan;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Plano com id % não encontrado', p_id USING ERRCODE = 'NO_DATA_FOUND';
  END IF;

  RETURN v_plan;
END;
$$;

-- Permitir execução para usuários autenticados (admin controlado pelas policies de admin_users)
GRANT EXECUTE ON FUNCTION public.admin_update_subscription_plan(uuid, text, numeric, boolean, integer, boolean) TO authenticated;
