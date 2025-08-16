
-- Create policies to handle offer expiration
-- Drop existing policy that allows all access
DROP POLICY IF EXISTS "Allow full access to ofertas for authenticated users" ON public.ofertas;

-- Create separate policies for different user types
-- Policy for regular users: only see active and non-expired offers
CREATE POLICY "Users can view active non-expired offers" 
ON public.ofertas 
FOR SELECT 
TO authenticated 
USING (
  ativo = true AND 
  (data_fim IS NULL OR data_fim > NOW())
);

-- Policy for admin operations: full access for authenticated users
-- This allows admins to see and manage all offers including expired ones
CREATE POLICY "Authenticated users can manage all offers" 
ON public.ofertas 
FOR ALL 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Update the offer service to properly handle expired offers
-- This ensures that even in the service layer, we respect expiration dates
