-- Keep the public view limited to non-secret club fields while allowing members
-- to read it without granting direct access to the clubs table.
CREATE OR REPLACE VIEW public.clubs_public
WITH (security_invoker = false)
AS
SELECT id, name, description, created_at, created_by
FROM public.clubs;

GRANT SELECT ON public.clubs_public TO authenticated;

-- Match passcodes independent of case and surrounding whitespace. The current
-- clubs.password column stores the configured passcode as plain text.
CREATE OR REPLACE FUNCTION public.join_club(p_club_id uuid, p_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_password text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT password INTO v_password
  FROM public.clubs
  WHERE id = p_club_id;

  IF v_password IS NULL OR upper(btrim(v_password)) <> upper(btrim(p_password)) THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.club_memberships (user_id, club_id)
  VALUES (auth.uid(), p_club_id)
  ON CONFLICT (user_id, club_id) DO NOTHING;

  RETURN TRUE;
END;
$function$;

-- Student submissions must be pending and remain editable/deletable only while
-- pending; approvals and rejections are performed by an admin.
DROP POLICY IF EXISTS "Users can insert their own hours" ON public.hours;
CREATE POLICY "Users can insert their own hours"
  ON public.hours FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "Users can update their own pending hours" ON public.hours;
CREATE POLICY "Users can update their own pending hours"
  ON public.hours FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'pending')
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "Users can delete their own pending hours" ON public.hours;
CREATE POLICY "Users can delete their own pending hours"
  ON public.hours FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND status = 'pending');
