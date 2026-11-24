-- Add RLS policy to allow admins to delete hours entries
CREATE POLICY "Admins can delete hours" 
ON public.hours 
FOR DELETE 
USING (EXISTS ( SELECT 1
   FROM users
  WHERE ((users.id = auth.uid()) AND (users.is_admin = true))));