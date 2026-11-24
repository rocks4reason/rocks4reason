
-- 1. Drop the security definer view and recreate as security invoker
DROP VIEW IF EXISTS public.clubs_public;
CREATE VIEW public.clubs_public
WITH (security_invoker = true)
AS SELECT id, name, description, created_by, created_at FROM public.clubs;

-- 2. Remove the policy that lets all authenticated users read clubs (including password_hash)
DROP POLICY IF EXISTS "Authenticated users can view clubs" ON public.clubs;

-- 3. Only admins can directly access the clubs table
-- (Regular users use clubs_public view, which excludes password_hash)
-- The "Admins can manage clubs" ALL policy already covers admin SELECT.

-- 4. Grant SELECT on clubs_public to authenticated users
GRANT SELECT ON public.clubs_public TO authenticated;

-- 5. Drop the overly permissive opportunities INSERT policy
DROP POLICY IF EXISTS "Authenticated users can create opportunities" ON public.opportunities;

-- 6. Remove duplicate SELECT policies on opportunities
DROP POLICY IF EXISTS "Public can read opportunities" ON public.opportunities;

-- 7. Remove duplicate SELECT policies on hours
DROP POLICY IF EXISTS "Student can read own hours" ON public.hours;
DROP POLICY IF EXISTS "Users can view their own hours" ON public.hours;

-- 8. Remove duplicate UPDATE policies on users
DROP POLICY IF EXISTS "User can update own profile" ON public.users;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.users;
