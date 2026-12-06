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

CREATE OR REPLACE FUNCTION public.withdraw_pending_hours(p_hours_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_deleted_count integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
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
      AND a.status <> 'pending'
  ) THEN
    RAISE EXCEPTION 'A club has already reviewed this submission';
  END IF;

  DELETE FROM public.hour_club_approvals
  WHERE hours_id = p_hours_id
    AND user_id = v_user_id
    AND status = 'pending';

  DELETE FROM public.hours
  WHERE id = p_hours_id
    AND user_id = v_user_id
    AND status = 'pending';

  GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  IF v_deleted_count <> 1 THEN
    RAISE EXCEPTION 'Pending submission could not be deleted';
  END IF;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.withdraw_pending_hours(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.withdraw_pending_hours(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
