DO $migration$
DECLARE
  v_nhs_club_id uuid;
  v_nhs_club_count integer;
BEGIN
  SELECT count(*)::integer
  INTO v_nhs_club_count
  FROM public.clubs
  WHERE name = 'National Honor Society';

  IF v_nhs_club_count <> 1 THEN
    RAISE EXCEPTION
      'Expected exactly one National Honor Society club, found %',
      v_nhs_club_count;
  END IF;

  SELECT id
  INTO v_nhs_club_id
  FROM public.clubs
  WHERE name = 'National Honor Society';

  IF EXISTS (
    SELECT 1
    FROM public.hours h
    WHERE h.user_id IS NULL
      AND h.status IN ('pending', 'rejected')
      AND NOT EXISTS (
        SELECT 1
        FROM public.hour_club_approvals a
        WHERE a.hours_id = h.id
      )
  ) THEN
    RAISE EXCEPTION 'Cannot backfill an unassigned current hour with no user';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.hours h
    WHERE (h.status IS NULL OR h.status NOT IN ('pending', 'rejected'))
      AND NOT EXISTS (
        SELECT 1
        FROM public.hour_club_approvals a
        WHERE a.hours_id = h.id
      )
  ) THEN
    RAISE EXCEPTION 'Found an unassigned current hour with an unexpected status';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.previous_hours ph
    WHERE ph.status <> 'approved'
      AND NOT EXISTS (
        SELECT 1
        FROM public.hour_club_approvals a
        WHERE a.hours_id = ph.original_hours_id
      )
  ) THEN
    RAISE EXCEPTION 'Found an unassigned archived hour with an unexpected status';
  END IF;

  INSERT INTO public.hour_club_approvals (
    hours_id, club_id, user_id, status, review_comment, admin_signature,
    reviewed_by, reviewed_at
  )
  SELECT
    h.id, v_nhs_club_id, h.user_id, h.status, h.review_comment,
    h.admin_signature, h.approved_by, NULL
  FROM public.hours h
  WHERE h.status IN ('pending', 'rejected')
    AND NOT EXISTS (
      SELECT 1
      FROM public.hour_club_approvals a
      WHERE a.hours_id = h.id
    )
  ON CONFLICT (hours_id, club_id) DO NOTHING;

  INSERT INTO public.hour_club_approvals (
    hours_id, club_id, user_id, status, review_comment, admin_signature,
    reviewed_by, reviewed_at
  )
  SELECT
    ph.original_hours_id, v_nhs_club_id, ph.user_id, 'approved',
    ph.review_comment, ph.admin_signature, ph.approved_by,
    COALESCE(ph.approved_at, ph.processed_at)
  FROM public.previous_hours ph
  WHERE ph.status = 'approved'
    AND NOT EXISTS (
      SELECT 1
      FROM public.hour_club_approvals a
      WHERE a.hours_id = ph.original_hours_id
    )
  ON CONFLICT (hours_id, club_id) DO NOTHING;
END;
$migration$;
