import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, Clock3, Loader2, RefreshCw, XCircle } from "lucide-react";
import { fetchAssignedClubs, fetchAssignedClubHoursHistory, type AssignedClub, type ClubHoursHistoryRow } from "@/lib/clubAdmin";
import AdminHoursFilters from "./AdminHoursFilters";

const PAGE_SIZE = 50;

const AdminPreviousHoursTable = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clubs, setClubs] = useState<AssignedClub[]>([]);
  const [hours, setHours] = useState<ClubHoursHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [filters, setFilters] = useState({
    studentName: "",
    dateFrom: "",
    dateTo: "",
    minHours: "",
    maxHours: "",
    status: "all",
    clubId: "all",
  });

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      if (!user) {
        setClubs([]);
        setHours([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setLoadError(null);
      try {
        const assignedClubs = await fetchAssignedClubs(user.id);
        const history = await fetchAssignedClubHoursHistory(assignedClubs);
        if (!active) return;
        setClubs(assignedClubs);
        setHours(history);
      } catch (error) {
        console.error("Error loading assigned club review history:", error);
        setLoadError(error instanceof Error ? error.message : "Refresh and try again.");
        toast({
          title: "Couldn't load approved hours",
          description: error instanceof Error ? error.message : "Refresh and try again.",
          variant: "destructive",
        });
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();
    return () => {
      active = false;
    };
  }, [refreshKey, toast, user]);

  const filteredHours = useMemo(() => hours.filter((entry) => {
    const search = filters.studentName.trim().toLowerCase();
    if (search && !entry.student_name.toLowerCase().includes(search) &&
      !entry.student_email.toLowerCase().includes(search)) return false;
    if (filters.clubId !== "all" && entry.club_id !== filters.clubId) return false;
    if (filters.dateFrom && (!entry.service_date || entry.service_date < filters.dateFrom)) return false;
    if (filters.dateTo && (!entry.service_date || entry.service_date > filters.dateTo)) return false;
    if (filters.minHours && (entry.hours ?? 0) < Number(filters.minHours)) return false;
    if (filters.maxHours && (entry.hours ?? 0) > Number(filters.maxHours)) return false;
    if (filters.status !== "all" && entry.status !== filters.status) return false;
    return true;
  }), [filters, hours]);

  const totalPages = Math.max(1, Math.ceil(filteredHours.length / PAGE_SIZE));
  const pageHours = filteredHours.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  useEffect(() => {
    setPageInput(String(page));
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const goToPage = () => {
    const requestedPage = Number.parseInt(pageInput, 10);
    if (!Number.isFinite(requestedPage)) {
      setPageInput(String(page));
      return;
    }

    const nextPage = Math.min(Math.max(requestedPage, 1), totalPages);
    setPage(nextPage);
    setPageInput(String(nextPage));
  };
  const approvedHours = filteredHours.filter((entry) => entry.status === "approved");
  const approvedHoursTotal = approvedHours.reduce((sum, entry) => sum + Number(entry.hours || 0), 0);
  const rejectedCount = filteredHours.filter((entry) => entry.status === "rejected").length;
  const onFilterChange = (key: string, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };
  const clearFilters = () => {
    setFilters({
      studentName: "",
      dateFrom: "",
      dateTo: "",
      minHours: "",
      maxHours: "",
      status: "all",
      clubId: "all",
    });
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#DCE7DE] bg-gradient-to-br from-white to-[#EDF4EE] p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#42684D]">Club decisions</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Approved hours &amp; review history</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              See each club’s decision, reviewer, and feedback. Filters apply across the clubs assigned to your account.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading} className="shrink-0 bg-white">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Refresh history
          </Button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#DCE7DE] bg-white/90 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              Approved entries
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
              {loading || loadError ? "—" : approvedHours.length.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE7DE] bg-white/90 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <Clock3 className="h-4 w-4 text-[#8A6A18]" aria-hidden="true" />
              Approved hours
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
              {loading || loadError ? "—" : approvedHoursTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE7DE] bg-white/90 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
              <XCircle className="h-4 w-4 text-rose-700" aria-hidden="true" />
              Rejected entries
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
              {loading || loadError ? "—" : rejectedCount.toLocaleString()}
            </p>
          </div>
        </div>
      </section>

      <AdminHoursFilters
        filters={filters}
        clubs={clubs}
        onFilterChange={onFilterChange}
        onClearFilters={clearFilters}
      />
      <Card className="overflow-hidden border-[#E6E2D8] shadow-sm">
        <CardHeader className="border-b bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-lg">Reviewed submissions</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Approved and rejected decisions are shown separately for each club.
              </p>
            </div>
            {!loadError && (
              <Badge variant="outline" className="border-[#DCE7DE] bg-[#F5F8F5] px-3 py-1 text-slate-700">
                {filteredHours.length.toLocaleString()} {filteredHours.length === 1 ? "record" : "records"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-muted-foreground">Loading assigned club hours...</p>
          ) : loadError ? (
            <p className="py-8 text-center text-destructive">
              Approved hours could not be loaded: {loadError}
            </p>
          ) : filteredHours.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No reviewed club approvals found. Older hours may still be stored in the original hours tables, but need a club approval record before they appear in this tab.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader className="bg-slate-50/80">
                    <TableRow>
                      <TableHead>Club</TableHead>
                      <TableHead>Student</TableHead>
                      <TableHead>Service date</TableHead>
                      <TableHead className="min-w-[220px]">Activity</TableHead>
                      <TableHead className="text-right">Hours</TableHead>
                      <TableHead>Decision</TableHead>
                      <TableHead>Decision by</TableHead>
                      <TableHead className="min-w-[200px]">Review notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageHours.map((entry) => (
                      <TableRow key={entry.approval_id}>
                        <TableCell className="font-medium">{entry.club_name}</TableCell>
                        <TableCell className="min-w-[180px]">
                          <div className="font-medium">{entry.student_name}</div>
                          <div className="text-sm text-muted-foreground">{entry.student_email}</div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {entry.service_date
                            ? new Date(`${entry.service_date}T00:00:00`).toLocaleDateString()
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-slate-900">{entry.custom_title || "Volunteer Work"}</div>
                          {entry.description && <div className="mt-1 max-w-[320px] text-sm text-muted-foreground">{entry.description}</div>}
                          {entry.proof_url && (
                            <a href={entry.proof_url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 underline">
                              View proof
                            </a>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">{entry.hours ?? "—"}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={entry.status === "approved"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-rose-200 bg-rose-50 text-rose-800"}
                          >
                            {entry.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-slate-800">
                            {entry.admin_signature || "Not recorded"}
                          </div>
                          <div className="mt-1 text-xs text-muted-foreground">
                            {entry.status === "approved" ? "Approved by" : "Rejected by"}
                            {entry.reviewed_at
                              ? ` · ${new Date(entry.reviewed_at).toLocaleDateString()}`
                              : ""}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[300px] whitespace-normal text-sm text-slate-700">
                          {entry.review_comment || <span className="text-muted-foreground">No note provided</span>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-sm text-muted-foreground">
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredHours.length)} of {filteredHours.length}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>
                    Previous
                  </Button>
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    Page
                    <Input
                      type="number"
                      min={1}
                      max={totalPages}
                      aria-label="Go to page"
                      value={pageInput}
                      onChange={(event) => setPageInput(event.target.value)}
                      onBlur={goToPage}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          goToPage();
                        }
                      }}
                      className="h-9 w-16 bg-white px-2 text-center tabular-nums"
                    />
                    of {totalPages}
                  </label>
                  <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage((current) => current + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPreviousHoursTable;
