CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = auth.uid()
      AND is_admin IS TRUE
  );
$function$;

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.is_club_admin(_club_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT public.is_current_user_admin()
    OR EXISTS (
      SELECT 1
      FROM public.club_admins
      WHERE user_id = auth.uid()
        AND club_id = _club_id
    );
$function$;

REVOKE ALL ON FUNCTION public.is_club_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_club_admin(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_any_club_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT public.is_current_user_admin()
    OR EXISTS (
      SELECT 1
      FROM public.club_admins
      WHERE user_id = auth.uid()
    );
$function$;

REVOKE ALL ON FUNCTION public.is_any_club_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_any_club_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.prevent_authenticated_admin_flag_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'auth'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NEW.is_admin IS DISTINCT FROM OLD.is_admin THEN
    RAISE EXCEPTION 'Only a trusted administrator can change the is_admin flag';
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.prevent_authenticated_admin_flag_changes() FROM PUBLIC;

DROP TRIGGER IF EXISTS prevent_authenticated_admin_flag_changes ON public.users;
CREATE TRIGGER prevent_authenticated_admin_flag_changes
  BEFORE UPDATE OF is_admin ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_authenticated_admin_flag_changes();

NOTIFY pgrst, 'reload schema';
