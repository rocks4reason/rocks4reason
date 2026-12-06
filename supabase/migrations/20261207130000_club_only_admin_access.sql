CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT false;
$function$;

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;
UPDATE public.users
SET is_admin = false
WHERE is_admin IS DISTINCT FROM false;

REVOKE ALL ON public.club_admins FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.club_admins TO authenticated;
DROP POLICY IF EXISTS "Admins can manage club admins" ON public.club_admins;
DROP POLICY IF EXISTS "Admins can view club admins" ON public.club_admins;
DROP POLICY IF EXISTS "Club admins can view their assignments" ON public.club_admins;
CREATE POLICY "Club admins can view their assignments"
  ON public.club_admins FOR SELECT TO authenticated
  USING (user_id = auth.uid());
DROP POLICY IF EXISTS "Club admins can only read their assignments" ON public.club_admins;
CREATE POLICY "Club admins can only read their assignments"
  ON public.club_admins AS RESTRICTIVE FOR SELECT TO authenticated
  USING (user_id = auth.uid());

REVOKE ALL ON public.hour_club_approvals FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.hour_club_approvals TO authenticated;
DROP POLICY IF EXISTS "Users can view their own club approvals" ON public.hour_club_approvals;
CREATE POLICY "Users can view their own club approvals"
  ON public.hour_club_approvals FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_admin(club_id));
DROP POLICY IF EXISTS "Club admins can only read assigned approvals" ON public.hour_club_approvals;
CREATE POLICY "Club admins can only read assigned approvals"
  ON public.hour_club_approvals AS RESTRICTIVE FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_admin(club_id));

DROP POLICY IF EXISTS "Users can insert their own hours" ON public.hours;
DROP POLICY IF EXISTS "Users can create their own hours" ON public.hours;
DROP POLICY IF EXISTS "Student can insert hours" ON public.hours;
DROP POLICY IF EXISTS "Users can delete their own pending hours" ON public.hours;
REVOKE ALL ON public.hours FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.hours TO authenticated;

DROP POLICY IF EXISTS "Hours are visible only to their owner" ON public.hours;
CREATE POLICY "Hours are visible only to their owner"
  ON public.hours AS RESTRICTIVE FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Only own editable pending hours can be updated" ON public.hours;
CREATE POLICY "Only own editable pending hours can be updated"
  ON public.hours AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND status = 'pending'
    AND public.can_edit_pending_hours(id)
  )
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

ALTER TABLE public.previous_hours ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.previous_hours FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.previous_hours TO authenticated;
DROP POLICY IF EXISTS "Previous hours are visible only to their owner" ON public.previous_hours;
CREATE POLICY "Previous hours are visible only to their owner"
  ON public.previous_hours AS RESTRICTIVE FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.submit_hours_to_clubs(
  p_date date,
  p_hours numeric,
  p_custom_title text,
  p_description text,
  p_proof_url text,
  p_is_school_hours boolean,
  p_club_ids uuid[]
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_hours_id uuid;
  v_selected_count integer;
  v_unique_count integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_date IS NULL OR p_hours IS NULL OR p_hours <= 0 THEN
    RAISE EXCEPTION 'A date and a positive number of hours are required';
  END IF;

  IF btrim(COALESCE(p_proof_url, '')) = '' THEN
    RAISE EXCEPTION 'Proof URL is required';
  END IF;

  v_selected_count := cardinality(COALESCE(p_club_ids, ARRAY[]::uuid[]));
  IF v_selected_count = 0 THEN
    RAISE EXCEPTION 'At least one club must be selected';
  END IF;

  SELECT count(DISTINCT selected.club_id)::integer
  INTO v_unique_count
  FROM unnest(COALESCE(p_club_ids, ARRAY[]::uuid[])) AS selected(club_id);

  IF v_selected_count <> COALESCE(v_unique_count, 0) THEN
    RAISE EXCEPTION 'A club can only be selected once';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM unnest(COALESCE(p_club_ids, ARRAY[]::uuid[])) AS selected(club_id)
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.club_memberships m
      WHERE m.user_id = v_user_id
        AND m.club_id = selected.club_id
    )
  ) THEN
    RAISE EXCEPTION 'You can only send hours to clubs you have joined';
  END IF;

  INSERT INTO public.hours (
    user_id, date, hours, custom_title, description, proof_url,
    is_school_hours, status, submitted_at
  )
  VALUES (
    v_user_id, p_date, p_hours,
    NULLIF(btrim(COALESCE(p_custom_title, '')), ''),
    NULLIF(btrim(COALESCE(p_description, '')), ''),
    btrim(p_proof_url), COALESCE(p_is_school_hours, false),
    'pending', now()
  )
  RETURNING id INTO v_hours_id;

  INSERT INTO public.hour_club_approvals (hours_id, club_id, user_id, status)
  SELECT v_hours_id, selected.club_id, v_user_id, 'pending'
  FROM unnest(COALESCE(p_club_ids, ARRAY[]::uuid[])) AS selected(club_id);

  RETURN v_hours_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_hours_to_clubs(date, numeric, text, text, text, boolean, uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_hours_to_clubs(date, numeric, text, text, text, boolean, uuid[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.route_pending_hours_to_clubs(
  p_hours_id uuid,
  p_club_ids uuid[]
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_selected_count integer;
  v_unique_count integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_selected_count := cardinality(COALESCE(p_club_ids, ARRAY[]::uuid[]));
  IF v_selected_count = 0 THEN
    RAISE EXCEPTION 'At least one club must be selected';
  END IF;

  SELECT count(DISTINCT selected.club_id)::integer
  INTO v_unique_count
  FROM unnest(COALESCE(p_club_ids, ARRAY[]::uuid[])) AS selected(club_id);

  IF v_selected_count <> COALESCE(v_unique_count, 0) THEN
    RAISE EXCEPTION 'A club can only be selected once';
  END IF;

  PERFORM 1
  FROM public.hours h
  WHERE h.id = p_hours_id
    AND h.user_id = v_user_id
    AND h.status = 'pending'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending submission not found';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.hour_club_approvals a
    WHERE a.hours_id = p_hours_id
  ) THEN
    RAISE EXCEPTION 'This submission has already been routed to clubs';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM unnest(COALESCE(p_club_ids, ARRAY[]::uuid[])) AS selected(club_id)
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.club_memberships m
      WHERE m.user_id = v_user_id
        AND m.club_id = selected.club_id
    )
  ) THEN
    RAISE EXCEPTION 'You can only send hours to clubs you have joined';
  END IF;

  INSERT INTO public.hour_club_approvals (hours_id, club_id, user_id, status)
  SELECT p_hours_id, selected.club_id, v_user_id, 'pending'
  FROM unnest(COALESCE(p_club_ids, ARRAY[]::uuid[])) AS selected(club_id);

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.route_pending_hours_to_clubs(uuid, uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.route_pending_hours_to_clubs(uuid, uuid[]) TO authenticated;
