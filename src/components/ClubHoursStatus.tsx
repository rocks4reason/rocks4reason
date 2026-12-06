import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Loader2, RefreshCw } from "lucide-react";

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

  const totalsByClub = rows.reduce<Record<string, { name: string; hours: number }>>((totals, row) => {
    if (row.status === "approved") {
      const total = totals[row.club_id] || { name: row.club_name, hours: 0 };
      total.hours += row.hours;
      totals[row.club_id] = total;
    }
    return totals;
  }, {});

  return (
    <Card className="border-[#E6E2D8] bg-white shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <CardTitle className="text-slate-900">Club Reviews</CardTitle>
        <Button type="button" variant="outline" size="sm" onClick={fetchClubApprovals} disabled={loading}>
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
          Refresh
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        {Object.keys(totalsByClub).length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(totalsByClub).map(([clubId, total]) => (
              <div key={clubId} className="rounded-lg border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-sm font-medium text-emerald-900">{total.name} approved</p>
                <p className="mt-1 font-mono text-2xl font-bold text-emerald-900">{total.hours}</p>
              </div>
            ))}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading club reviews...
          </div>
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No club-routed hour submissions yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Activity</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Club</TableHead>
                <TableHead>Decision</TableHead>
                <TableHead>Reason / comment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{row.date ? new Date(`${row.date}T00:00:00`).toLocaleDateString() : "—"}</TableCell>
                  <TableCell>{row.custom_title || "Volunteer Work"}</TableCell>
                  <TableCell>{row.hours || "—"}</TableCell>
                  <TableCell>{row.club_name}</TableCell>
                  <TableCell className="capitalize">{row.status}</TableCell>
                  <TableCell>{row.review_comment || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default ClubHoursStatus;
