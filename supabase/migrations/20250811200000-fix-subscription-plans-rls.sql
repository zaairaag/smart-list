-- Fix RLS policies for subscription_plans table
-- The current admin policy is too permissive and doesn't check if user is actually admin

-- Drop existing admin policy
DROP POLICY IF EXISTS "Admins can manage subscription plans" ON public.subscription_plans;

-- Create proper admin policy that checks if user is admin
CREATE POLICY "Admins can manage subscription plans" 
  ON public.subscription_plans 
  FOR ALL 
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Also create a policy to allow system/service operations for seeding data
-- This allows authenticated users to create plans if no admin exists yet
CREATE POLICY "Allow plan creation for seeding" 
  ON public.subscription_plans 
  FOR INSERT 
  TO authenticated
  WITH CHECK (
    -- Allow if user is admin OR if no plans exist yet (for initial seeding)
    public.is_admin(auth.uid()) OR 
    (SELECT COUNT(*) FROM public.subscription_plans) = 0
  );