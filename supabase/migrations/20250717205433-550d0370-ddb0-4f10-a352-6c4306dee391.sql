-- Create admin role policies for all tables

-- Drop existing restrictive policies first
DROP POLICY IF EXISTS "Anyone can view active offers" ON public.ofertas;
DROP POLICY IF EXISTS "Anyone can view active products" ON public.produtos;
DROP POLICY IF EXISTS "Anyone can view active supermarkets" ON public.supermercados;

-- Create admin-friendly policies for ofertas table
CREATE POLICY "Allow full access to ofertas for authenticated users" 
ON public.ofertas 
FOR ALL 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Create admin-friendly policies for produtos table  
CREATE POLICY "Allow full access to produtos for authenticated users"
ON public.produtos 
FOR ALL 
TO authenticated 
USING (true)
WITH CHECK (true);

-- Create admin-friendly policies for supermercados table
CREATE POLICY "Allow full access to supermercados for authenticated users"
ON public.supermercados 
FOR ALL 
TO authenticated 
USING (true)
WITH CHECK (true);