-- Drop the opportunity-specific RLS policies for hours table first
DROP POLICY IF EXISTS "Opportunity admins can update their opportunity hours" ON public.hours;
DROP POLICY IF EXISTS "Opportunity admins can view their opportunity hours" ON public.hours;

-- Drop the opportunity-specific RLS policy for previous_hours table  
DROP POLICY IF EXISTS "Opportunity admins can view their processed hours" ON public.previous_hours;

-- Now remove opportunity_id column from users table
ALTER TABLE public.users DROP COLUMN opportunity_id;