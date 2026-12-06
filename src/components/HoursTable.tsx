
import React, { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Clock3, Loader2 } from "lucide-react";

type HoursEntry = {
  id: string;
  date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  status: string | null;
  proof_url: string | null;
  submitted_at: string | null;
  review_comment: string | null;
  is_school_hours: boolean;
};
type JoinedClub = { id: string; name: string };

interface HoursTableProps {
  hours: HoursEntry[];
  loading: boolean;
  onHoursChanged: () => void | Promise<void>;
  clubRoutedHourIds: string[];
  clubReviewedHourIds: string[];
}

const HoursTable = ({
  hours,
  loading,
  onHoursChanged,
  clubRoutedHourIds,
  clubReviewedHourIds,
}: HoursTableProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [editingEntry, setEditingEntry] = useState<HoursEntry | null>(null);
  const [routingEntry, setRoutingEntry] = useState<HoursEntry | null>(null);
  const [joinedClubs, setJoinedClubs] = useState<JoinedClub[]>([]);
  const [selectedRouteClubIds, setSelectedRouteClubIds] = useState<string[]>([]);
  const [loadingClubs, setLoadingClubs] = useState(false);
  const [routing, setRouting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    date: "",
    hours: "",
    customTitle: "",
    description: "",
    proofUrl: "",
    isSchoolHours: false,
  });

  const startEditing = (entry: HoursEntry) => {
    setEditingEntry(entry);
    setEditForm({
      date: entry.date,
      hours: String(entry.hours),
      customTitle: entry.custom_title || "",
      description: entry.description || "",
      proofUrl: entry.proof_url || "",
      isSchoolHours: entry.is_school_hours,
    });
  };

  const normalizeUrl = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed || trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed || null;
    return `https://${trimmed}`;
  };

  const openRouteDialog = async (entry: HoursEntry) => {
    if (!user) return;

    setLoadingClubs(true);
    try {
      const { data: memberships, error: membershipsError } = await supabase
        .from("club_memberships")
        .select("club_id")
        .eq("user_id", user.id);
      if (membershipsError) throw membershipsError;

      const clubIds = (memberships || []).map((membership) => membership.club_id);
      if (clubIds.length === 0) {
        setJoinedClubs([]);
        toast({
          title: "Join a club first",
          description: "Pending submissions must be sent to at least one club for review.",
          variant: "destructive",
        });
        return;
      }

      const { data: clubs, error: clubsError } = await supabase
        .from("clubs_public")
        .select("id, name")
        .in("id", clubIds);
      if (clubsError) throw clubsError;

      const availableClubs = (clubs || []).flatMap((club) =>
        club.id && club.name ? [{ id: club.id, name: club.name }] : []
      );
      setJoinedClubs(availableClubs);
      setSelectedRouteClubIds([]);
      setRoutingEntry(entry);
    } catch (error) {
      console.error("Error loading clubs for pending submission:", error);
      toast({
        title: "Couldn't load your clubs",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setLoadingClubs(false);
    }
  };

  const routePendingEntry = async () => {
    if (!user || !routingEntry || selectedRouteClubIds.length === 0 || routing) return;

    setRouting(true);
    try {
      const { error } = await supabase.rpc("route_pending_hours_to_clubs", {
        p_hours_id: routingEntry.id,
        p_club_ids: selectedRouteClubIds,
      });
      if (error) throw error;

      toast({
        title: "Submission sent to clubs",
        description: "Each selected club can now review this pending submission independently.",
      });
      setRoutingEntry(null);
      await onHoursChanged();
    } catch (error) {
      console.error("Error routing pending hours to clubs:", error);
      toast({
        title: "Couldn't route this submission",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setRouting(false);
    }
  };

  const saveEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !editingEntry || saving) return;

    const hoursValue = Number(editForm.hours);
    if (!Number.isFinite(hoursValue) || hoursValue < 0.5 || hoursValue % 0.5 !== 0) {
      toast({
        title: "Check the hours entered",
        description: "Enter a number of hours in 0.5-hour increments, starting at 0.5.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("hours")
        .update({
          date: editForm.date,
          hours: hoursValue,
          custom_title: editForm.customTitle.trim() || null,
          description: editForm.description.trim() || null,
          proof_url: normalizeUrl(editForm.proofUrl),
          is_school_hours: editForm.isSchoolHours,
        })
        .eq("id", editingEntry.id)
        .eq("user_id", user.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();

      if (error) throw error;
      if (!data) throw new Error("This submission is no longer pending and cannot be edited.");

      toast({ title: "Submission updated", description: "Your pending hours have been updated." });
      setEditingEntry(null);
      await onHoursChanged();
    } catch (error) {
      console.error("Error updating pending hours:", error);
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const deleteEntry = async (entry: HoursEntry) => {
    if (!user || !window.confirm("Delete this pending hour submission? This cannot be undone.")) return;

    try {
      const { data, error } = await supabase.rpc("withdraw_pending_hours", {
        p_hours_id: entry.id,
      });

      if (error) throw error;
      if (!data) throw new Error("This submission is no longer pending and cannot be deleted.");

      toast({ title: "Submission deleted", description: "Your pending hours were removed." });
      await onHoursChanged();
    } catch (error) {
      console.error("Error deleting pending hours:", error);
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string | null) => {
    const baseClasses = "inline-flex rounded-full border px-2 py-1 text-xs font-medium";
    switch (status) {
      case 'approved':
        return `${baseClasses} border-emerald-200 bg-emerald-50 text-emerald-800`;
      case 'rejected':
        return `${baseClasses} border-rose-200 bg-rose-50 text-rose-700`;
      case 'pending':
      default:
        return `${baseClasses} border-[#E2C97E] bg-[#F9F1D8] text-[#6E591F]`;
    }
  };

  if (loading) {
    return (
      <Card className="border-[#E6E2D8] bg-white shadow-sm">
        <CardHeader>
          <CardTitle>Your Submitted Hours</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your Submitted Hours</CardTitle>
      </CardHeader>
      <CardContent>
        {hours.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
            <Clock3 className="mb-3 h-8 w-8 text-slate-400" />
            <p className="font-medium text-slate-700">No submitted hours</p>
            <p className="mt-1 text-sm">Use the form to log your first volunteer hours.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Activity</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>School</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hours.filter(entry => entry.status === "pending" || entry.status === "rejected" || entry.status === null).map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{new Date(entry.date).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">
                        {entry.custom_title || 'Volunteer Work'}
                      </div>
                      {entry.description && (
                        <div className="text-sm text-gray-500 mt-1">
                          {entry.description}
                        </div>
                      )}
                      {entry.status === "rejected" && entry.review_comment && (
                        <div className="mt-2 text-sm text-rose-700">
                          <strong>Reason:</strong> {entry.review_comment}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{entry.hours}</TableCell>
                  <TableCell>
                    <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${entry.is_school_hours ? 'border-[#E2C97E] bg-[#F9F1D8] text-[#5C4B1B]' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                      {entry.is_school_hours ? 'Yes' : 'No'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={getStatusBadge(
                      entry.status === "pending" && clubRoutedHourIds.includes(entry.id)
                        ? "club review"
                        : entry.status
                    )}>
                      {entry.status === "pending" && clubRoutedHourIds.includes(entry.id)
                        ? "club review"
                        : entry.status || 'pending'}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {entry.submitted_at ? new Date(entry.submitted_at).toLocaleDateString() : '-'}
                  </TableCell>
                  <TableCell>
                    {entry.status === "pending" && !clubReviewedHourIds.includes(entry.id) && (
                      <div className="flex gap-2">
                        {!clubRoutedHourIds.includes(entry.id) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openRouteDialog(entry)}
                            disabled={loadingClubs}
                          >
                            {loadingClubs ? "Loading..." : "Route to clubs"}
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => startEditing(entry)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => deleteEntry(entry)}>
                          Delete
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      <Dialog open={Boolean(editingEntry)} onOpenChange={(open) => !open && setEditingEntry(null)}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] max-w-2xl gap-0 overflow-y-auto rounded-2xl border-[#DCE7DE] bg-[#FCFCFA] p-0 shadow-2xl">
          <DialogHeader className="border-b border-[#DCE7DE] bg-gradient-to-br from-white to-[#EDF4EE] px-6 py-5 pr-14 text-left">
            <div className="mb-2 flex w-fit items-center gap-1.5 rounded-full border border-[#C7D9CA] bg-white px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-[#42684D]">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              Pending submission
            </div>
            <DialogTitle className="text-2xl font-bold text-slate-900">Edit pending hours</DialogTitle>
            <DialogDescription className="mt-1 text-sm leading-6 text-slate-600">
              Update the details below. You can edit this submission while it is pending.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveEdit} className="divide-y divide-[#E6E2D8]">
            <div className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="edit-date" className="block text-sm font-semibold text-slate-700">Service date</label>
                  <Input
                    id="edit-date"
                    type="date"
                    className="h-11 bg-white"
                    value={editForm.date}
                    onChange={(event) => setEditForm({ ...editForm, date: event.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="edit-hours" className="block text-sm font-semibold text-slate-700">Hours</label>
                  <Input
                    id="edit-hours"
                    type="number"
                    min="0.5"
                    step="0.5"
                    className="h-11 bg-white"
                    value={editForm.hours}
                    onChange={(event) => setEditForm({ ...editForm, hours: event.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label htmlFor="edit-title" className="block text-sm font-semibold text-slate-700">Activity title</label>
                <Input
                  id="edit-title"
                  className="h-11 bg-white"
                  value={editForm.customTitle}
                  onChange={(event) => setEditForm({ ...editForm, customTitle: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="edit-description" className="block text-sm font-semibold text-slate-700">Description</label>
                <Textarea
                  id="edit-description"
                  className="min-h-28 resize-y bg-white"
                  value={editForm.description}
                  onChange={(event) => setEditForm({ ...editForm, description: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="edit-proof" className="block text-sm font-semibold text-slate-700">Proof URL</label>
                <Input
                  id="edit-proof"
                  placeholder="https://..."
                  className="h-11 bg-white"
                  value={editForm.proofUrl}
                  onChange={(event) => setEditForm({ ...editForm, proofUrl: event.target.value })}
                />
                <p className="text-xs text-slate-500">Add a link to a document, photo, or other proof of service.</p>
              </div>
              <label
                htmlFor="edit-school-hours"
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#DCE7DE] bg-white p-4 transition-colors hover:bg-[#F7FAF7]"
              >
                <Checkbox
                  id="edit-school-hours"
                  checked={editForm.isSchoolHours}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, isSchoolHours: checked === true })}
                  className="mt-0.5"
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-800">School hours</span>
                  <span className="mt-1 block text-xs leading-5 text-slate-500">
                  Mark this if this service counted for a school activity, club, or community.
                  </span>
                </span>
              </label>
            </div>
            <DialogFooter className="gap-2 bg-white px-6 py-4">
              <Button type="button" variant="outline" onClick={() => setEditingEntry(null)} disabled={saving} className="min-w-24">
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="min-w-36 bg-[#18452B] text-white hover:bg-[#1E5636]">
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(routingEntry)} onOpenChange={(open) => !open && !routing && setRoutingEntry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Route pending hours to clubs</DialogTitle>
            <DialogDescription>
              Select one or more clubs for independent review. This keeps older pending submissions from being left in a global queue.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {joinedClubs.map((club) => (
              <div key={club.id} className="flex items-center gap-2">
                <Checkbox
                  id={`route-${routingEntry?.id}-${club.id}`}
                  checked={selectedRouteClubIds.includes(club.id)}
                  onCheckedChange={(checked) => setSelectedRouteClubIds((current) =>
                    checked === true
                      ? current.includes(club.id) ? current : [...current, club.id]
                      : current.filter((clubId) => clubId !== club.id)
                  )}
                  disabled={routing}
                />
                <label htmlFor={`route-${routingEntry?.id}-${club.id}`} className="text-sm font-medium">
                  {club.name}
                </label>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRoutingEntry(null)} disabled={routing}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={routePendingEntry}
              disabled={routing || selectedRouteClubIds.length === 0}
            >
              {routing ? "Sending..." : "Send to selected clubs"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

export default HoursTable;
