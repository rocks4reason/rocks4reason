
-- Fix 1: Add SELECT policy so users can view their own pending hours
CREATE POLICY "Users can view their own hours"
  ON public.hours FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Fix 2: Remove the direct INSERT policy on club_memberships to prevent bypassing password check
-- Users must go through the join_club RPC which verifies password server-side
DROP POLICY IF EXISTS "Users can join clubs" ON public.club_memberships;
