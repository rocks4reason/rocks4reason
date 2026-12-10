import { supabase } from "@/integrations/supabase/client";

export type ClubApprovalReference = {
  id: string;
  hours_id: string;
  club_id: string;
  status: string;
  review_comment: string | null;
  admin_signature: string | null;
  reviewed_at: string | null;
};

const FETCH_BATCH_SIZE = 500;

export const fetchClubApprovalReferences = async (userId?: string) => {
  const approvals: ClubApprovalReference[] = [];
  let offset = 0;

  while (true) {
    let query = supabase
      .from("hour_club_approvals")
      .select("id, hours_id, club_id, status, review_comment, admin_signature, reviewed_at")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true });

    if (userId) query = query.eq("user_id", userId);

    const { data, error } = await query.range(offset, offset + FETCH_BATCH_SIZE - 1);
    if (error) throw error;

    const batch = data || [];
    approvals.push(...batch);
    if (batch.length < FETCH_BATCH_SIZE) break;
    offset += FETCH_BATCH_SIZE;
  }

  return approvals;
};
