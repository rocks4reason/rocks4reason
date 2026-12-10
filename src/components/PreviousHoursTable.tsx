import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { fetchClubApprovalReferences } from "@/lib/clubHours";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type PreviousHoursEntry = {
  id: string;
  date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  status: string;
  proof_url: string | null;
  reviewed_at: string | null;
  review_comment: string | null;
  admin_signature: string | null;
  is_school_hours: boolean;
  club_name: string | null;
};

const PreviousHoursTable = ({ refreshKey }: { refreshKey: number }) => {
  const { user } = useAuth();
  const [previousHours, setPreviousHours] = useState<PreviousHoursEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPreviousHours = useCallback(async () => {
    if (!user) {
      setPreviousHours([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [
        { data: archivedRows, error: archivedError },
        { data: legacyApprovedRows, error: approvedError },
        clubApprovals,
      ] = await Promise.all([
        supabase
          .from("previous_hours")
          .select("*")
          .eq("user_id", user.id)
          .order("processed_at", { ascending: false }),
        supabase
          .from("hours")
          .select("*")
          .eq("user_id", user.id)
          .eq("status", "approved"),
        fetchClubApprovalReferences(user.id),
      ]);

      if (archivedError) throw archivedError;
      if (approvedError) throw approvedError;

      const clubRoutedHourIds = new Set(clubApprovals.map(({ hours_id }) => hours_id));
      const processedClubApprovals = clubApprovals.filter(
        ({ status }) => status === "approved" || status === "rejected"
      );
      const processedHourIds = [...new Set(processedClubApprovals.map(({ hours_id }) => hours_id))];
      const processedClubIds = [...new Set(processedClubApprovals.map(({ club_id }) => club_id))];

      const [
        { data: currentClubHours, error: currentHoursError },
        { data: clubs, error: clubsError },
      ] = await Promise.all([
        processedHourIds.length > 0
          ? supabase
            .from("hours")
            .select("*")
            .eq("user_id", user.id)
            .in("id", processedHourIds)
          : Promise.resolve({ data: [], error: null }),
        processedClubIds.length > 0
          ? supabase
            .from("clubs_public")
            .select("id, name")
            .in("id", processedClubIds)
          : Promise.resolve({ data: [], error: null }),
      ]);

      if (currentHoursError) throw currentHoursError;
      if (clubsError) throw clubsError;

      const archiveByHourId = new Map<string, NonNullable<typeof archivedRows>[number]>();
      (archivedRows || []).forEach((row) => {
        if (!archiveByHourId.has(row.original_hours_id)) {
          archiveByHourId.set(row.original_hours_id, row);
        }
      });
      const currentByHourId = new Map((currentClubHours || []).map((row) => [row.id, row]));
      const clubNameById = new Map(
        (clubs || []).flatMap((club) =>
          club.id && club.name ? [[club.id, club.name] as const] : []
        )
      );

      const unlinkedArchivedRows = (archivedRows || [])
        .filter((row) => !clubRoutedHourIds.has(row.original_hours_id))
        .map((row): PreviousHoursEntry => ({
          id: row.id,
          date: row.date,
          hours: row.hours,
          custom_title: row.custom_title,
          description: row.description,
          status: row.status,
          proof_url: row.proof_url,
          reviewed_at: row.approved_at || row.processed_at,
          review_comment: row.review_comment,
          admin_signature: row.admin_signature,
          is_school_hours: row.is_school_hours,
          club_name: null,
        }));

      const unlinkedLegacyApprovals = (legacyApprovedRows || [])
        .filter((row) =>
          !clubRoutedHourIds.has(row.id) &&
          !archivedRows?.some((archived) => archived.original_hours_id === row.id)
        )
        .map((row): PreviousHoursEntry => ({
          id: row.id,
          date: row.date,
          hours: row.hours,
          custom_title: row.custom_title,
          description: row.description,
          status: row.status || "approved",
          proof_url: row.proof_url,
          reviewed_at: null,
          review_comment: row.review_comment,
          admin_signature: row.admin_signature,
          is_school_hours: row.is_school_hours,
          club_name: null,
        }));

      const clubDecisionRows = processedClubApprovals.map((approval): PreviousHoursEntry => {
        const archived = archiveByHourId.get(approval.hours_id);
        const current = currentByHourId.get(approval.hours_id);
        const details = current || archived;

        return {
          id: approval.id,
          date: details?.date || "",
          hours: Number(details?.hours || 0),
          custom_title: details?.custom_title || null,
          description: details?.description || null,
          status: approval.status,
          proof_url: details?.proof_url || null,
          reviewed_at: approval.reviewed_at || archived?.approved_at || archived?.processed_at || null,
          review_comment: approval.review_comment || archived?.review_comment || null,
          admin_signature: approval.admin_signature || archived?.admin_signature || null,
          is_school_hours: details?.is_school_hours || false,
          club_name: clubNameById.get(approval.club_id) || "Club",
        };
      });

      setPreviousHours(
        [...clubDecisionRows, ...unlinkedArchivedRows, ...unlinkedLegacyApprovals]
          .sort((left, right) => right.date.localeCompare(left.date))
      );
    } catch (error) {
      console.error("Error fetching previous hours:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchPreviousHours();
  }, [fetchPreviousHours, refreshKey]);

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex rounded-full border px-2 py-1 text-xs font-medium capitalize";
    switch (status) {
      case "approved":
        return `${baseClasses} border-emerald-200 bg-emerald-50 text-emerald-800`;
      case "rejected":
        return `${baseClasses} border-rose-200 bg-rose-50 text-rose-700`;
      default:
        return `${baseClasses} border-[#E2C97E] bg-[#F9F1D8] text-[#6E591F]`;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Previous Hours</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center text-gray-500">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-[#E6E2D8] bg-white shadow-sm">
      <CardHeader className="border-b border-[#E8E7E1] bg-[#FAFBF8]">
        <CardTitle>Previous Hours</CardTitle>
        <p className="text-sm text-slate-600">
          Approved and rejected entries appear here. Club-routed entries are listed separately for each club decision.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        {previousHours.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No processed hours yet. Approved hours will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Activity</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>School</TableHead>
                  <TableHead>Club</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Review details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {previousHours.map((entry) => (
                  <TableRow key={`${entry.club_name || "archive"}-${entry.id}`}>
                    <TableCell className="whitespace-nowrap">
                      {entry.date ? new Date(`${entry.date}T00:00:00`).toLocaleDateString() : "—"}
                    </TableCell>
                    <TableCell className="min-w-40">
                      <div className="font-medium text-slate-900">
                        {entry.custom_title || "Volunteer Work"}
                      </div>
                      {entry.description && (
                        <div className="mt-1 max-w-xs text-sm text-slate-500">
                          {entry.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{entry.hours}</TableCell>
                    <TableCell>
                      <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${entry.is_school_hours ? "border-[#E2C97E] bg-[#F9F1D8] text-[#5C4B1B]" : "border-slate-200 bg-slate-50 text-slate-600"}`}>
                        {entry.is_school_hours ? "Yes" : "No"}
                      </span>
                    </TableCell>
                    <TableCell>{entry.club_name || "—"}</TableCell>
                    <TableCell>
                      <span className={getStatusBadge(entry.status)}>{entry.status}</span>
                    </TableCell>
                    <TableCell className="min-w-44 text-sm">
                      {entry.review_comment && (
                        <div className="text-slate-600">
                          <strong>Reason:</strong> {entry.review_comment}
                        </div>
                      )}
                      {entry.admin_signature && (
                        <div className="mt-1 text-slate-600">
                          <strong>Reviewed by:</strong> {entry.admin_signature}
                        </div>
                      )}
                      {entry.reviewed_at && (
                        <div className="mt-1 text-xs text-slate-500">
                          {new Date(entry.reviewed_at).toLocaleDateString()}
                        </div>
                      )}
                      {!entry.review_comment && !entry.admin_signature && !entry.reviewed_at && "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default PreviousHoursTable;
