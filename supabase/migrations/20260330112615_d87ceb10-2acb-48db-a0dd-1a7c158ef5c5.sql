
-- 1. Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Hash existing plaintext passwords in clubs table
UPDATE public.clubs 
SET password_hash = crypt(password_hash, gen_salt('bf'));

-- 3. Update join_club RPC to use bcrypt comparison
CREATE OR REPLACE FUNCTION public.join_club(p_club_id uuid, p_password text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_password_hash TEXT;
BEGIN
  SELECT password_hash INTO v_password_hash FROM public.clubs WHERE id = p_club_id;
  
  IF v_password_hash IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Compare using bcrypt
  IF v_password_hash = crypt(p_password, v_password_hash) THEN
    INSERT INTO public.club_memberships (user_id, club_id)
    VALUES (auth.uid(), p_club_id)
    ON CONFLICT (user_id, club_id) DO NOTHING;
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$;

-- 4. Create a view for clubs that excludes password_hash
CREATE OR REPLACE VIEW public.clubs_public AS
SELECT id, name, description, created_by, created_at
FROM public.clubs;

-- 5. Drop the overly permissive "Anyone can view clubs" policy and replace
DROP POLICY IF EXISTS "Anyone can view clubs" ON public.clubs;

-- Only authenticated users can view clubs (without password_hash via the view)
CREATE POLICY "Authenticated users can view clubs"
ON public.clubs FOR SELECT TO authenticated
USING (true);

-- 6. Add storage RLS policies for proof-uploads bucket
CREATE POLICY "Users can upload own proofs"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'proof-uploads' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view own proofs"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'proof-uploads' AND (
  auth.uid()::text = (storage.foldername(name))[1]
  OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true)
));

CREATE POLICY "Users can delete own proofs"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'proof-uploads' AND (
  auth.uid()::text = (storage.foldername(name))[1]
  OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true)
));

-- 7. Fix hours UPDATE policies - drop overly permissive ones
DROP POLICY IF EXISTS "Student can update own logs" ON public.hours;
DROP POLICY IF EXISTS "Users can update their own hours" ON public.hours;
DROP POLICY IF EXISTS "Users can update their own pending hours" ON public.hours;

-- Recreate with proper restriction
CREATE POLICY "Users can update their own pending hours"
ON public.hours FOR UPDATE TO public
USING (auth.uid() = user_id AND status = 'pending')
WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- 8. Drop duplicate INSERT policies on hours, keep one
DROP POLICY IF EXISTS "Student can insert hours" ON public.hours;
DROP POLICY IF EXISTS "Users can create their own hours" ON public.hours;
-- Keep "Users can insert their own hours"

-- 9. Fix is_current_user_admin to set search_path
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() AND is_admin = true
  );
END;
$$;

-- 10. Fix handle_approved_hours to set search_path
CREATE OR REPLACE FUNCTION public.handle_approved_hours()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    INSERT INTO public.previous_hours (
      original_hours_id, user_id, date, hours, custom_title, description,
      proof_url, opportunity_id, status, review_comment, submitted_at,
      approved_by, approved_at, admin_signature, is_school_hours
    ) VALUES (
      NEW.id, NEW.user_id, NEW.date, NEW.hours, NEW.custom_title, NEW.description,
      NEW.proof_url, NEW.opportunity_id, 'approved', NEW.review_comment, NEW.submitted_at,
      auth.uid(), now(), NEW.admin_signature, NEW.is_school_hours
    );
    DELETE FROM public.hours WHERE id = NEW.id;
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$$;

-- 11. Fix handle_new_user to set search_path
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, grade)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    (NEW.raw_user_meta_data->>'grade')::integer
  );
  RETURN NEW;
END;
$$;
