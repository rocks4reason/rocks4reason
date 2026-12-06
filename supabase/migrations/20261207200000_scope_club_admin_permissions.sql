CREATE OR REPLACE FUNCTION public.is_club_admin(_club_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.club_admins
    WHERE user_id = auth.uid()
      AND club_id = _club_id
  );
$function$;

REVOKE ALL ON FUNCTION public.is_club_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_club_admin(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
