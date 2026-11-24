
DROP VIEW IF EXISTS public.clubs_public;

CREATE VIEW public.clubs_public
WITH (security_invoker=off) AS
  SELECT id, name, description, created_at
  FROM public.clubs;

GRANT SELECT ON public.clubs_public TO authenticated, anon;
