-- Create clubs table
CREATE TABLE public.clubs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_by UUID REFERENCES public.users(id)
);

-- Create club memberships table
CREATE TABLE public.club_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, club_id)
);

-- Enable RLS
ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_memberships ENABLE ROW LEVEL SECURITY;

-- Clubs policies: everyone can view clubs, only admins can manage
CREATE POLICY "Anyone can view clubs" ON public.clubs
FOR SELECT USING (true);

CREATE POLICY "Admins can manage clubs" ON public.clubs
FOR ALL USING (is_current_user_admin());

-- Club memberships policies
CREATE POLICY "Users can view their own memberships" ON public.club_memberships
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can join clubs" ON public.club_memberships
FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can leave clubs" ON public.club_memberships
FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all memberships" ON public.club_memberships
FOR SELECT USING (is_current_user_admin());

-- Function to verify club password and join
CREATE OR REPLACE FUNCTION public.join_club(p_club_id UUID, p_password TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_password_hash TEXT;
BEGIN
  -- Get the club's password hash
  SELECT password_hash INTO v_password_hash FROM public.clubs WHERE id = p_club_id;
  
  IF v_password_hash IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Simple password check (storing as plain text for simplicity, hash in production)
  IF v_password_hash = p_password THEN
    -- Insert membership
    INSERT INTO public.club_memberships (user_id, club_id)
    VALUES (auth.uid(), p_club_id)
    ON CONFLICT (user_id, club_id) DO NOTHING;
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$;