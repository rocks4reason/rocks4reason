-- Rename column from password_hash to password (now plain text)
ALTER TABLE public.clubs RENAME COLUMN password_hash TO password;

-- Update join_club function to use plain text comparison
CREATE OR REPLACE FUNCTION public.join_club(p_club_id uuid, p_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_password TEXT;
BEGIN
  SELECT password INTO v_password FROM public.clubs WHERE id = p_club_id;
  
  IF v_password IS NULL THEN
    RETURN FALSE;
  END IF;
  
  IF v_password = p_password THEN
    INSERT INTO public.club_memberships (user_id, club_id)
    VALUES (auth.uid(), p_club_id)
    ON CONFLICT (user_id, club_id) DO NOTHING;
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$function$;