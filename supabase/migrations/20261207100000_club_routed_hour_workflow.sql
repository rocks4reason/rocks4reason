CREATE TABLE IF NOT EXISTS public.club_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, club_id)
);

CREATE TABLE IF NOT EXISTS public.hour_club_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hours_id uuid NOT NULL,
  club_id uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending',
  review_comment text,
  admin_signature text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (hours_id, club_id)
);

ALTER TABLE public.club_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hour_club_approvals ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.club_admins FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.club_admins TO authenticated;
REVOKE ALL ON public.hour_club_approvals FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.hour_club_approvals TO authenticated;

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

DROP POLICY IF EXISTS "Admins can manage club admins" ON public.club_admins;
DROP POLICY IF EXISTS "Admins can view club admins" ON public.club_admins;
DROP POLICY IF EXISTS "Club admins can view their assignments" ON public.club_admins;
CREATE POLICY "Club admins can view their assignments"
  ON public.club_admins FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Club admins can only read their assignments"
  ON public.club_admins AS RESTRICTIVE FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can view their own club approvals" ON public.hour_club_approvals;
CREATE POLICY "Users can view their own club approvals"
  ON public.hour_club_approvals FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_club_admin(club_id)
  );
DROP POLICY IF EXISTS "Club admins can only read assigned approvals" ON public.hour_club_approvals;
CREATE POLICY "Club admins can only read assigned approvals"
  ON public.hour_club_approvals AS RESTRICTIVE FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_club_admin(club_id));

CREATE OR REPLACE FUNCTION public.can_edit_pending_hours(_hours_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.hours h
    WHERE h.id = _hours_id
      AND h.user_id = auth.uid()
      AND h.status = 'pending'
      AND NOT EXISTS (
        SELECT 1
        FROM public.hour_club_approvals a
        WHERE a.hours_id = h.id
          AND a.status <> 'pending'
      )
  );
$function$;

REVOKE ALL ON FUNCTION public.can_edit_pending_hours(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_edit_pending_hours(uuid) TO authenticated;

DROP POLICY IF EXISTS "Users can update their own pending hours" ON public.hours;
CREATE POLICY "Users can update their own pending hours"
  ON public.hours FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND status = 'pending'
    AND public.can_edit_pending_hours(id)
  )
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "Users can insert their own hours" ON public.hours;
DROP POLICY IF EXISTS "Users can create their own hours" ON public.hours;
DROP POLICY IF EXISTS "Student can insert hours" ON public.hours;
DROP POLICY IF EXISTS "Users can delete their own pending hours" ON public.hours;
REVOKE INSERT, DELETE ON public.hours FROM authenticated;
REVOKE ALL ON public.hours FROM anon;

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

CREATE OR REPLACE FUNCTION public.get_club_pending_hours(p_club_id uuid)
RETURNS TABLE (
  approval_id uuid,
  hours_id uuid,
  club_id uuid,
  user_id uuid,
  student_name text,
  student_email text,
  service_date date,
  hours numeric,
  custom_title text,
  description text,
  proof_url text,
  is_school_hours boolean,
  submitted_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_club_admin(p_club_id) THEN
    RAISE EXCEPTION 'Assigned club administrator access required';
  END IF;

  RETURN QUERY
  SELECT
    a.id, h.id, a.club_id, a.user_id, u.full_name, u.email,
    h.date, h.hours, h.custom_title, h.description, h.proof_url,
    h.is_school_hours, h.submitted_at
  FROM public.hour_club_approvals a
  JOIN public.hours h ON h.id = a.hours_id
  JOIN public.users u ON u.id = a.user_id
  WHERE a.club_id = p_club_id
    AND a.status = 'pending'
    AND h.status = 'pending'
  ORDER BY h.submitted_at DESC NULLS LAST, h.id;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_club_pending_hours(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_club_pending_hours(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_club_review_history(p_club_id uuid)
RETURNS TABLE (
  approval_id uuid,
  hours_id uuid,
  user_id uuid,
  student_name text,
  student_email text,
  service_date date,
  hours numeric,
  custom_title text,
  proof_url text,
  status text,
  review_comment text,
  admin_signature text,
  reviewed_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_club_admin(p_club_id) THEN
    RAISE EXCEPTION 'Assigned club administrator access required';
  END IF;

  RETURN QUERY
  SELECT
    a.id, a.hours_id, a.user_id, u.full_name, u.email,
    COALESCE(h.date, ph.date), COALESCE(h.hours, ph.hours),
    COALESCE(h.custom_title, ph.custom_title),
    COALESCE(h.proof_url, ph.proof_url),
    a.status, COALESCE(a.review_comment, ph.review_comment),
    COALESCE(a.admin_signature, ph.admin_signature), a.reviewed_at
  FROM public.hour_club_approvals a
  JOIN public.users u ON u.id = a.user_id
  LEFT JOIN public.hours h ON h.id = a.hours_id
  LEFT JOIN public.previous_hours ph
    ON ph.original_hours_id = a.hours_id
    AND ph.user_id = a.user_id
  WHERE a.club_id = p_club_id
    AND a.status IN ('approved', 'rejected')
  ORDER BY a.reviewed_at DESC NULLS LAST, a.created_at DESC;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_club_review_history(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_club_review_history(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_club_hours(
  p_hours_id uuid,
  p_club_id uuid,
  p_action text,
  p_signature text,
  p_comment text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_club_admin(p_club_id) THEN
    RAISE EXCEPTION 'Assigned club administrator access required';
  END IF;

  IF p_action NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid action';
  END IF;

  IF btrim(COALESCE(p_signature, '')) = '' THEN
    RAISE EXCEPTION 'Signature required';
  END IF;

  IF p_action = 'rejected' AND btrim(COALESCE(p_comment, '')) = '' THEN
    RAISE EXCEPTION 'A reason is required when rejecting hours';
  END IF;

  PERFORM 1
  FROM public.hours h
  WHERE h.id = p_hours_id
    AND h.status = 'pending'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending submission not found';
  END IF;

  UPDATE public.hour_club_approvals
  SET status = p_action,
      admin_signature = btrim(p_signature),
      review_comment = NULLIF(btrim(COALESCE(p_comment, '')), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      updated_at = now()
  WHERE hours_id = p_hours_id
    AND club_id = p_club_id
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This submission has already been reviewed for this club';
  END IF;

  RETURN 'recorded';
END;
$function$;

REVOKE ALL ON FUNCTION public.review_club_hours(uuid, uuid, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_club_hours(uuid, uuid, text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.withdraw_pending_hours(p_hours_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1
    FROM public.hours h
    WHERE h.id = p_hours_id
      AND h.user_id = auth.uid()
      AND h.status = 'pending'
    FOR UPDATE
  ) THEN
    RAISE EXCEPTION 'Pending submission not found';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.hour_club_approvals a
    WHERE a.hours_id = p_hours_id
      AND a.status <> 'pending'
  ) THEN
    RAISE EXCEPTION 'A club has already reviewed this submission';
  END IF;

  DELETE FROM public.hour_club_approvals
  WHERE hours_id = p_hours_id
    AND user_id = auth.uid()
    AND status = 'pending';

  DELETE FROM public.hours
  WHERE id = p_hours_id
    AND user_id = auth.uid()
    AND status = 'pending';

  RETURN FOUND;
END;
$function$;

REVOKE ALL ON FUNCTION public.withdraw_pending_hours(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.withdraw_pending_hours(uuid) TO authenticated;

ALTER TABLE public.hours DROP CONSTRAINT IF EXISTS hours_status_check;
ALTER TABLE public.hours
  ADD CONSTRAINT hours_status_check
  CHECK (status = ANY (ARRAY['pending', 'verified', 'approved', 'rejected']));
