import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, ChevronDown, Clock3, Loader2, RefreshCw, XCircle } from "lucide-react";

type ClubApprovalRow = {
  id: string;
  hours_id: string;
  club_id: string;
  status: string;
  review_comment: string | null;
};

type ServiceDetails = {
  date: string;
  hours: number;
  custom_title: string | null;
};

type DisplayRow = ClubApprovalRow & ServiceDetails & { club_name: string };

const ClubHoursStatus = ({ refreshKey }: { refreshKey: number }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [rows, setRows] = useState<DisplayRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClubApprovals = useCallback(async () => {
    if (!user) {
      setRows([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const approvalRows: ClubApprovalRow[] = [];
      let offset = 0;
      const batchSize = 500;
      while (true) {
        const { data, error } = await supabase
          .from("hour_club_approvals")
          .select("id, hours_id, club_id, status, review_comment")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .order("id", { ascending: true })
          .range(offset, offset + batchSize - 1);
        if (error) throw error;

        const batch = data || [];
        approvalRows.push(...batch);
        if (batch.length < batchSize) break;
        offset += batchSize;
      }

      if (approvalRows.length === 0) {
        setRows([]);
        return;
      }

      const hourIds = [...new Set(approvalRows.map((approval) => approval.hours_id))];
      const clubIds = [...new Set(approvalRows.map((approval) => approval.club_id))];
      const [
        { data: activeHours, error: activeHoursError },
        { data: archivedHours, error: archivedHoursError },
        { data: clubs, error: clubsError },
      ] = await Promise.all([
        supabase
          .from("hours")
          .select("id, date, hours, custom_title")
          .eq("user_id", user.id)
          .in("id", hourIds),
        supabase
          .from("previous_hours")
          .select("original_hours_id, date, hours, custom_title")
          .eq("user_id", user.id)
          .in("original_hours_id", hourIds),
        supabase
          .from("clubs_public")
          .select("id, name")
          .in("id", clubIds),
      ]);
      if (activeHoursError) throw activeHoursError;
      if (archivedHoursError) throw archivedHoursError;
      if (clubsError) throw clubsError;

      const detailsByHourId = new Map<string, ServiceDetails>();
      (activeHours || []).forEach((hour) =>
        detailsByHourId.set(hour.id, {
          date: hour.date,
          hours: hour.hours,
          custom_title: hour.custom_title,
        })
      );
      (archivedHours || []).forEach((hour) =>
        detailsByHourId.set(hour.original_hours_id, {
          date: hour.date,
          hours: hour.hours,
          custom_title: hour.custom_title,
        })
      );
      const clubNameById = new Map(
        (clubs || []).flatMap((club) =>
          club.id && club.name ? [[club.id, club.name] as const] : []
        )
      );

      setRows(
        approvalRows.map((approval) => ({
          ...approval,
          ...(detailsByHourId.get(approval.hours_id) || {
            date: "",
            hours: 0,
            custom_title: null,
          }),
          club_name: clubNameById.get(approval.club_id) || "Club",
        }))
      );
    } catch (error) {
      console.error("Error fetching club hour reviews:", error);
      toast({
        title: "Couldn't load club reviews",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  useEffect(() => {
    fetchClubApprovals();
  }, [fetchClubApprovals, refreshKey]);

  const counts = rows.reduce(
    (result, row) => {
      if (row.status === "approved") result.approved += 1;
      else if (row.status === "rejected") result.rejected += 1;
      else if (row.status === "pending") result.pending += 1;
      return result;
    },
    { approved: 0, pending: 0, rejected: 0 }
  );
  const pendingRows = rows.filter((row) => row.status === "pending");

  const totalsByClub = rows.reduce<Record<string, { name: string; hours: number }>>((totals, row) => {
    if (row.status === "approved") {
      const total = totals[row.club_id] || { name: row.club_name, hours: 0 };
      total.hours += Number(row.hours || 0);
      totals[row.club_id] = total;
    }
    return totals;
  }, {});

  const statusStyles: Record<string, string> = {
    approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
    pending: "border-amber-200 bg-amber-50 text-amber-800",
    rejected: "border-rose-200 bg-rose-50 text-rose-800",
  };

  return (
    <Card className="border-[#DCE7DE] bg-white shadow-sm">
      <CardHeader className="flex flex-col gap-3 border-b border-[#E8E7E1] bg-[#FAFBF8] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-slate-900">Club review status</CardTitle>
          <p className="mt-1 text-sm text-slate-600">
            Each club reviews separately. Waiting decisions are shown here; completed decisions are in Previous Hours.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={fetchClubApprovals} disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium text-emerald-800">Approved</p>
              <p className="text-lg font-bold leading-6 text-emerald-950">{loading ? "—" : counts.approved}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/70 p-3">
            <Clock3 className="h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium text-amber-800">Waiting for review</p>
              <p className="text-lg font-bold leading-6 text-amber-950">{loading ? "—" : counts.pending}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50/70 p-3">
            <XCircle className="h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium text-rose-800">Rejected</p>
              <p className="text-lg font-bold leading-6 text-rose-950">{loading ? "—" : counts.rejected}</p>
            </div>
          </div>
        </div>

        {Object.keys(totalsByClub).length > 0 && (
          <div className="flex flex-wrap gap-2" aria-label="Approved hours by club">
            {Object.entries(totalsByClub).map(([clubId, total]) => (
              <Badge key={clubId} variant="outline" className="border-emerald-200 bg-white px-3 py-1.5 text-emerald-900">
                {total.name}: {total.hours} approved hours
              </Badge>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-4 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading club decisions...
          </div>
        ) : rows.length === 0 ? (
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
            No club-routed hour submissions yet.
          </p>
        ) : pendingRows.length > 0 ? (
          <details className="group rounded-xl border border-slate-200 bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-slate-800">
              <span>View submissions waiting for review ({pendingRows.length})</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="max-h-[28rem] space-y-2 overflow-y-auto border-t border-slate-100 p-3">
              {pendingRows.map((row) => (
                <article key={row.id} className="rounded-lg border border-slate-100 bg-[#FCFCFA] p-3 sm:flex sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900">
                      {row.custom_title || "Volunteer Work"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {row.date ? new Date(`${row.date}T00:00:00`).toLocaleDateString() : "Date unavailable"}
                      {" · "}{row.hours || "—"} {row.hours === 1 ? "hour" : "hours"}
                      {" · "}{row.club_name}
                    </p>
                    {row.review_comment && (
                      <p className="mt-2 text-sm text-slate-600">
                        <span className="font-medium">Feedback:</span> {row.review_comment}
                      </p>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className={`mt-2 w-fit shrink-0 capitalize sm:mt-0 ${statusStyles[row.status] || "border-slate-200 bg-slate-50 text-slate-700"}`}
                  >
                    {row.status}
                  </Badge>
                </article>
              ))}
            </div>
          </details>
        ) : (
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
            No submissions are waiting for club review. Completed decisions are listed in Previous Hours.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default ClubHoursStatus;
