import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CalendarDays, Circle, Clock3, ExternalLink, FileText, Loader2, RefreshCw, School } from "lucide-react";
import { fetchAssignedClubs, fetchClubPendingHours, type AssignedClub } from "@/lib/clubAdmin";

type ClubOption = AssignedClub;
type PendingClubHour = {
  approval_id: string;
  hours_id: string;
  club_id: string;
  user_id: string;
  student_name: string;
  student_email: string;
  service_date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  proof_url: string | null;
  is_school_hours: boolean;
  submitted_at: string | null;
};
const ClubAdminDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clubs, setClubs] = useState<ClubOption[]>([]);
  const [selectedClubId, setSelectedClubId] = useState("");
  const [pendingHours, setPendingHours] = useState<PendingClubHour[]>([]);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [signatures, setSignatures] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [pendingError, setPendingError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [filters, setFilters] = useState({
    studentName: "",
    dateFrom: "",
    dateTo: "",
    minHours: "",
    maxHours: "",
  });

  const filteredPendingHours = useMemo(() => pendingHours.filter((entry) => {
    const search = filters.studentName.trim().toLowerCase();
    if (search && !entry.student_name.toLowerCase().includes(search) &&
      !entry.student_email.toLowerCase().includes(search)) return false;
    if (filters.dateFrom && entry.service_date < filters.dateFrom) return false;
    if (filters.dateTo && entry.service_date > filters.dateTo) return false;
    if (filters.minHours && entry.hours < Number(filters.minHours)) return false;
    if (filters.maxHours && entry.hours > Number(filters.maxHours)) return false;
    return true;
  }), [filters, pendingHours]);

  const pageSize = 25;
  const totalPages = Math.max(1, Math.ceil(filteredPendingHours.length / pageSize));
  const visiblePendingHours = filteredPendingHours.slice((page - 1) * pageSize, page * pageSize);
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

  const fetchClubs = useCallback(async () => {
    if (!user) {
      setClubs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const availableClubs = await fetchAssignedClubs(user.id);
      if (availableClubs.length === 0) {
        setClubs([]);
        setSelectedClubId("");
        return;
      }

      setClubs(availableClubs);
      setSelectedClubId((current) =>
        availableClubs.some((club) => club.id === current)
          ? current
          : availableClubs[0]?.id || ""
      );
    } catch (error) {
      console.error("Error loading clubs for review:", error);
      toast({
        title: "Couldn't load club assignments",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast, user]);

  const fetchPendingHours = useCallback(async () => {
    if (!selectedClubId) {
      setPendingHours([]);
      setPendingError(null);
      return;
    }

    setRefreshing(true);
    setPendingError(null);
    try {
      const pending = await fetchClubPendingHours(selectedClubId);
      setPendingHours(pending);
      setPage(1);
    } catch (error) {
      console.error("Error fetching pending club submissions:", error);
      setPendingError(error instanceof Error ? error.message : "Refresh and try again.");
      toast({
        title: "Couldn't load pending submissions",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setRefreshing(false);
    }
  }, [selectedClubId, toast]);

  useEffect(() => {
    fetchClubs();
  }, [fetchClubs]);

  useEffect(() => {
    fetchPendingHours();
  }, [fetchPendingHours]);

  const reviewHours = async (entry: PendingClubHour, action: "approved" | "rejected") => {
    const signature = signatures[entry.approval_id]?.trim();
    const comment = comments[entry.approval_id]?.trim() || "";

    if (!signature) {
      toast({
        title: "Signature required",
        description: "Enter your name before reviewing this submission.",
        variant: "destructive",
      });
      return;
    }
    if (action === "rejected" && !comment) {
      toast({
        title: "Reason required",
        description: "Explain why this club is rejecting the submission.",
        variant: "destructive",
      });
      return;
    }

    setProcessingId(entry.approval_id);
    try {
      const { error } = await supabase.rpc("review_club_hours", {
        p_hours_id: entry.hours_id,
        p_club_id: entry.club_id,
        p_action: action,
        p_signature: signature,
        p_comment: comment || null,
      });
      if (error) throw error;

      toast({
        title: action === "approved" ? "Club approval recorded" : "Club rejection recorded",
        description: `This decision applies only to ${clubs.find((club) => club.id === entry.club_id)?.name || "this club"}.`,
      });
      setComments((current) => {
        const next = { ...current };
        delete next[entry.approval_id];
        return next;
      });
      setSignatures((current) => {
        const next = { ...current };
        delete next[entry.approval_id];
        return next;
      });
      await fetchPendingHours();
    } catch (error) {
      console.error("Error reviewing club submission:", error);
      toast({
        title: "Review failed",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setProcessingId(null);
    }
  };

  const selectedClubName = clubs.find((club) => club.id === selectedClubId)?.name;
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-[#E6E2D8] shadow-sm">
        <CardHeader className="flex flex-col justify-between gap-4 border-b bg-white sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#42684D]">Review queue</p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <CardTitle className="text-xl">Pending volunteer hours</CardTitle>
              {!pendingError && (
                <Badge className="border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-50">
                  {pendingHours.length.toLocaleString()} awaiting review
                </Badge>
              )}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Review the selected club’s queue. Your decision does not affect a student’s other club reviews.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={fetchPendingHours} disabled={refreshing || !selectedClubId} className="shrink-0">
            {refreshing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Refresh queue
          </Button>
        </CardHeader>
        <CardContent className="space-y-5">
          {loading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading your clubs...</p>
          ) : clubs.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No clubs are assigned to your account for review.
            </p>
          ) : (
            <>
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#DCE7DE] bg-[#F7FAF7] p-4 sm:flex-row sm:items-end">
                <label className="block w-full max-w-md space-y-2 text-sm font-semibold text-slate-700">
                  Review club
                  <select
                    value={selectedClubId}
                    onChange={(event) => setSelectedClubId(event.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm font-normal"
                  >
                    {clubs.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}
                  </select>
                </label>
                {selectedClubName && (
                  <p className="text-sm text-slate-600">
                    Showing queue for <span className="font-semibold text-slate-900">{selectedClubName}</span>
                  </p>
                )}
              </div>

              <div className="grid gap-3 rounded-xl border border-[#E6E2D8] bg-slate-50/60 p-4 sm:grid-cols-2 lg:grid-cols-5">
                <label className="space-y-2 text-sm font-medium">
                  Student
                  <Input
                    placeholder="Search name or email"
                    value={filters.studentName}
                    onChange={(event) => {
                      setFilters((current) => ({ ...current, studentName: event.target.value }));
                      setPage(1);
                    }}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium">
                  Date From
                  <Input type="date" value={filters.dateFrom} onChange={(event) => {
                    setFilters((current) => ({ ...current, dateFrom: event.target.value }));
                    setPage(1);
                  }} />
                </label>
                <label className="space-y-2 text-sm font-medium">
                  Date To
                  <Input type="date" value={filters.dateTo} onChange={(event) => {
                    setFilters((current) => ({ ...current, dateTo: event.target.value }));
                    setPage(1);
                  }} />
                </label>
                <label className="space-y-2 text-sm font-medium">
                  Min Hours
                  <Input type="number" min="0" value={filters.minHours} onChange={(event) => {
                    setFilters((current) => ({ ...current, minHours: event.target.value }));
                    setPage(1);
                  }} />
                </label>
                <label className="space-y-2 text-sm font-medium">
                  Max Hours
                  <Input type="number" min="0" value={filters.maxHours} onChange={(event) => {
                    setFilters((current) => ({ ...current, maxHours: event.target.value }));
                    setPage(1);
                  }} />
                </label>
              </div>

              {refreshing ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Loading pending submissions...</p>
              ) : pendingError ? (
                <p className="py-8 text-center text-sm text-destructive">
                  Pending hours could not be loaded: {pendingError}
                </p>
              ) : filteredPendingHours.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {pendingHours.length === 0
                    ? `No routed pending submissions for ${selectedClubName}. Older hours without a club approval are still in their original records, but need to be assigned to this club before they appear here.`
                    : "No pending submissions match these filters."}
                </p>
              ) : (
                <div className="space-y-4">
                  {visiblePendingHours.map((entry) => {
                    const processing = processingId === entry.approval_id;
                    return (
                      <article key={entry.approval_id} className="overflow-hidden rounded-xl border border-[#DCE7DE] bg-white shadow-sm">
                        <div className="grid gap-4 border-b border-[#E6E2D8] bg-[#FAFCFA] p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto]">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Student</p>
                            <h2 className="mt-1 break-words text-lg font-bold text-slate-900">{entry.student_name}</h2>
                            <p className="break-all text-sm text-slate-600">{entry.student_email}</p>
                            <div className="mt-4">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Activity</p>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                <p className="text-base font-semibold text-[#18452B]">
                                  {entry.custom_title || "Volunteer Work"}
                                </p>
                                <Badge
                                  variant="outline"
                                  className={entry.is_school_hours
                                    ? "border-amber-200 bg-amber-50 px-3 py-1 text-amber-900"
                                    : "border-slate-200 bg-slate-50 px-3 py-1 text-slate-700"}
                                >
                                  {entry.is_school_hours
                                    ? <School className="mr-1.5 h-4 w-4" aria-hidden="true" />
                                    : <Circle className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />}
                                  {entry.is_school_hours ? "School hours" : "Non-school hours"}
                                </Badge>
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:min-w-[280px]">
                            <div className="rounded-lg border border-[#E6E2D8] bg-white p-3">
                              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                                Service date
                              </p>
                              <p className="mt-2 text-sm font-bold tabular-nums text-slate-900">
                                {new Date(`${entry.service_date}T00:00:00`).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </p>
                            </div>
                            <div className="rounded-lg border border-[#DCE7DE] bg-[#EDF4EE] p-3">
                              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#42684D]">
                                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                                Hours logged
                              </p>
                              <p className="mt-1 text-2xl font-bold tabular-nums text-[#18452B]">
                                {entry.hours}
                                <span className="ml-1 text-sm font-semibold">{entry.hours === 1 ? "hour" : "hours"}</span>
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4 p-4 sm:p-5">
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                                <FileText className="h-4 w-4" aria-hidden="true" />
                                Description
                              </p>
                              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">
                                {entry.description?.trim() || "No description provided."}
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Proof</p>
                              {entry.proof_url ? (
                                <a
                                  href={entry.proof_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-md border border-[#C7D9CA] bg-white px-3 py-2 text-sm font-semibold text-[#18452B] hover:bg-[#EDF4EE]"
                                >
                                  View submitted proof
                                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                </a>
                              ) : (
                                <p className="mt-2 text-sm text-slate-600">No proof attached.</p>
                              )}
                            </div>
                          </div>

                          <div className="grid gap-3 rounded-lg bg-slate-50/70 p-3 md:grid-cols-2">
                            <label className="space-y-2 text-sm font-medium">
                              Review comment / rejection reason
                              <Textarea
                                value={comments[entry.approval_id] || ""}
                                onChange={(event) => setComments((current) => ({
                                  ...current,
                                  [entry.approval_id]: event.target.value,
                                }))}
                                disabled={processing}
                                placeholder="A reason is required to reject."
                              />
                            </label>
                            <label className="space-y-2 text-sm font-medium">
                              Admin signature
                              <Input
                                value={signatures[entry.approval_id] || ""}
                                onChange={(event) => setSignatures((current) => ({
                                  ...current,
                                  [entry.approval_id]: event.target.value,
                                }))}
                                disabled={processing}
                                placeholder="Your full name"
                              />
                            </label>
                          </div>
                          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={processing}
                              onClick={() => reviewHours(entry, "rejected")}
                              className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                            >
                              {processing ? "Saving..." : "Reject for this club"}
                            </Button>
                            <Button
                              type="button"
                              disabled={processing}
                              onClick={() => reviewHours(entry, "approved")}
                              className="bg-[#18452B] text-white hover:bg-[#1E5636]"
                            >
                              {processing ? "Saving..." : "Approve for this club"}
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                    <p className="text-sm text-muted-foreground">
                      Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredPendingHours.length)} of {filteredPendingHours.length} matching submissions
                    </p>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>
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
                      <Button type="button" variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage((current) => current + 1)}>
                        Next
                      </Button>
                    </div>
                  </div>
                </div>
              )}

            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ClubAdminDashboard;
