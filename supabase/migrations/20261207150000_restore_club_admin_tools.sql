CREATE OR REPLACE FUNCTION public.is_any_club_admin()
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
  );
$function$;

REVOKE ALL ON FUNCTION public.is_any_club_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_any_club_admin() TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.opportunities TO authenticated;
DROP POLICY IF EXISTS "Assigned club admins can manage opportunities" ON public.opportunities;
CREATE POLICY "Assigned club admins can manage opportunities"
  ON public.opportunities FOR ALL TO authenticated
  USING (public.is_any_club_admin())
  WITH CHECK (public.is_any_club_admin());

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

CREATE OR REPLACE FUNCTION public.get_club_hours_history(p_club_id uuid)
RETURNS TABLE (
  approval_id uuid,
  hours_id uuid,
  user_id uuid,
  club_id uuid,
  student_name text,
  student_email text,
  student_grade integer,
  service_date date,
  hours numeric,
  custom_title text,
  description text,
  proof_url text,
  is_school_hours boolean,
  status text,
  review_comment text,
  admin_signature text,
  reviewed_by uuid,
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
    a.id, a.hours_id, a.user_id, a.club_id,
    u.full_name, u.email, u.grade,
    COALESCE(h.date, ph.date),
    COALESCE(h.hours, ph.hours),
    COALESCE(h.custom_title, ph.custom_title),
    COALESCE(h.description, ph.description),
    COALESCE(h.proof_url, ph.proof_url),
    COALESCE(h.is_school_hours, ph.is_school_hours, false),
    a.status,
    COALESCE(a.review_comment, h.review_comment, ph.review_comment),
    COALESCE(a.admin_signature, h.admin_signature, ph.admin_signature),
    COALESCE(a.reviewed_by, h.approved_by, ph.approved_by),
    COALESCE(a.reviewed_at, ph.approved_at, ph.processed_at)
  FROM public.hour_club_approvals a
  JOIN public.users u ON u.id = a.user_id
  LEFT JOIN public.hours h ON h.id = a.hours_id
  LEFT JOIN public.previous_hours ph
    ON ph.original_hours_id = a.hours_id
    AND ph.user_id = a.user_id
  WHERE a.club_id = p_club_id
    AND a.status IN ('approved', 'rejected')
  ORDER BY COALESCE(a.reviewed_at, ph.approved_at, ph.processed_at) DESC NULLS LAST,
           a.created_at DESC;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_club_hours_history(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_club_hours_history(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_club_students(p_club_id uuid)
RETURNS TABLE (
  student_id uuid,
  full_name text,
  email text,
  grade integer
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
  SELECT u.id, u.full_name, u.email, u.grade
  FROM public.club_memberships m
  JOIN public.users u ON u.id = m.user_id
  WHERE m.club_id = p_club_id
  ORDER BY u.full_name, u.email;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_club_students(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_club_students(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_club_pending_hours_export(p_club_id uuid)
RETURNS TABLE (
  approval_id uuid,
  hours_id uuid,
  club_id uuid,
  user_id uuid,
  student_name text,
  student_email text,
  student_grade integer,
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
    a.id, h.id, a.club_id, a.user_id, u.full_name, u.email, u.grade,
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

REVOKE ALL ON FUNCTION public.get_club_pending_hours_export(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_club_pending_hours_export(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_hours_for_student_to_club(
  p_student_id uuid,
  p_club_id uuid,
  p_date date,
  p_hours numeric,
  p_custom_title text,
  p_description text,
  p_is_school_hours boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_hours_id uuid := gen_random_uuid();
  v_admin_name text;
  v_signature text;
  v_now timestamptz := now();
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_club_admin(p_club_id) THEN
    RAISE EXCEPTION 'Assigned club administrator access required';
  END IF;

  IF p_date IS NULL OR p_hours IS NULL OR p_hours < 0.5
    OR p_hours * 2 <> trunc(p_hours * 2)
  THEN
    RAISE EXCEPTION 'A date and hours in 0.5-hour increments are required';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.club_memberships m
    WHERE m.club_id = p_club_id
      AND m.user_id = p_student_id
  ) THEN
    RAISE EXCEPTION 'The student must be a member of the selected club';
  END IF;

  SELECT NULLIF(btrim(u.full_name), '')
  INTO v_admin_name
  FROM public.users u
  WHERE u.id = auth.uid();
  v_signature := COALESCE(v_admin_name, 'Assigned club admin');

  INSERT INTO public.previous_hours (
    original_hours_id, user_id, date, hours, custom_title, description,
    status, submitted_at, approved_by, approved_at, processed_at,
    admin_signature, is_school_hours
  )
  VALUES (
    v_hours_id, p_student_id, p_date, p_hours,
    NULLIF(btrim(COALESCE(p_custom_title, '')), ''),
    NULLIF(btrim(COALESCE(p_description, '')), ''),
    'approved', v_now, auth.uid(), v_now, v_now, v_signature,
    COALESCE(p_is_school_hours, false)
  );

  INSERT INTO public.hour_club_approvals (
    hours_id, club_id, user_id, status, admin_signature,
    reviewed_by, reviewed_at, updated_at
  )
  VALUES (
    v_hours_id, p_club_id, p_student_id, 'approved', v_signature,
    auth.uid(), v_now, v_now
  );

  RETURN v_hours_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_hours_for_student_to_club(uuid, uuid, date, numeric, text, text, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_hours_for_student_to_club(uuid, uuid, date, numeric, text, text, boolean) TO authenticated;

NOTIFY pgrst, 'reload schema';
