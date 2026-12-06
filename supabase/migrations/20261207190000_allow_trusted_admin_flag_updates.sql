CREATE OR REPLACE FUNCTION public.protect_user_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF session_user IN ('postgres', 'supabase_admin')
    OR public.is_current_user_admin()
  THEN
    RETURN NEW;
  END IF;

  NEW.email := OLD.email;
  NEW.is_admin := OLD.is_admin;
  NEW.id := OLD.id;

  IF NEW.grade IS NULL OR NEW.grade < 9 OR NEW.grade > 12 THEN
    RAISE EXCEPTION 'Grade must be between 9 and 12.';
  END IF;

  IF btrim(COALESCE(NEW.full_name, '')) = '' OR char_length(NEW.full_name) > 100 THEN
    RAISE EXCEPTION 'Full name is required and must be 100 characters or fewer.';
  END IF;

  RETURN NEW;
END;
$function$;
