import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type AssignedClub = { id: string; name: string };
export type ClubHoursHistoryRow =
  Database["public"]["Functions"]["get_club_hours_history"]["Returns"][number] & {
    club_name: string;
  };

const FETCH_BATCH_SIZE = 500;

const toSupabaseError = (error: {
  message: string;
  details: string;
  hint: string;
  code: string;
}) => new Error(
  [error.message, error.details, error.hint, error.code ? `code ${error.code}` : ""]
    .filter(Boolean)
    .join(" | ")
);

export const fetchAssignedClubs = async (userId: string): Promise<AssignedClub[]> => {
  const { data: assignments, error: assignmentError } = await supabase
    .from("club_admins")
    .select("club_id")
    .eq("user_id", userId);
  if (assignmentError) throw toSupabaseError(assignmentError);

  const clubIds = [...new Set((assignments || []).map(({ club_id }) => club_id))];
  if (clubIds.length === 0) return [];

  const { data, error } = await supabase
    .from("clubs_public")
    .select("id, name")
    .in("id", clubIds)
    .order("name");
  if (error) throw toSupabaseError(error);

  return (data || []).flatMap((club) =>
    club.id && club.name ? [{ id: club.id, name: club.name }] : []
  );
};

export const fetchAssignedClubHoursHistory = async (
  clubs: AssignedClub[]
): Promise<ClubHoursHistoryRow[]> => {
  const histories = await Promise.all(
    clubs.map(async (club) => {
      const rows: Database["public"]["Functions"]["get_club_hours_history"]["Returns"] = [];
      let offset = 0;

      while (true) {
        const { data, error } = await supabase
          .rpc("get_club_hours_history", { p_club_id: club.id })
          .range(offset, offset + FETCH_BATCH_SIZE - 1);
        if (error) throw toSupabaseError(error);

        const batch = data || [];
        rows.push(...batch);
        if (batch.length < FETCH_BATCH_SIZE) break;
        offset += FETCH_BATCH_SIZE;
      }

      return rows.map((row) => ({ ...row, club_name: club.name }));
    })
  );

  return histories.flat();
};

export const fetchClubPendingHours = async (clubId: string) => {
  const rows: Database["public"]["Functions"]["get_club_pending_hours"]["Returns"] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .rpc("get_club_pending_hours", { p_club_id: clubId })
      .range(offset, offset + FETCH_BATCH_SIZE - 1);
    if (error) throw toSupabaseError(error);

    const batch = data || [];
    rows.push(...batch);
    if (batch.length < FETCH_BATCH_SIZE) break;
    offset += FETCH_BATCH_SIZE;
  }

  return rows;
};

export const fetchClubPendingHoursForExport = async (clubId: string) => {
  const rows: Database["public"]["Functions"]["get_club_pending_hours_export"]["Returns"] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .rpc("get_club_pending_hours_export", { p_club_id: clubId })
      .range(offset, offset + FETCH_BATCH_SIZE - 1);
    if (error) throw toSupabaseError(error);

    const batch = data || [];
    rows.push(...batch);
    if (batch.length < FETCH_BATCH_SIZE) break;
    offset += FETCH_BATCH_SIZE;
  }

  return rows;
};
