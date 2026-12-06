
import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { HelpCircle, Loader2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

type JoinedClub = {
  id: string;
  name: string;
};

const getTodayLocalDate = () => {
  const today = new Date();
  const timezoneOffset = today.getTimezoneOffset() * 60000;
  return new Date(today.getTime() - timezoneOffset).toISOString().split("T")[0];
};

const HoursForm = ({
  onHoursSubmitted,
  clubsRefreshKey,
}: {
  onHoursSubmitted: () => void | Promise<void>;
  clubsRefreshKey: number;
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [clubsLoading, setClubsLoading] = useState(true);
  const [joinedClubs, setJoinedClubs] = useState<JoinedClub[]>([]);
  const [selectedClubIds, setSelectedClubIds] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    date: getTodayLocalDate(),
    hours: '',
    customTitle: '',
    description: '',
    proofUrl: '',
    isSchoolHours: false
  });

  const normalizeUrl = (url: string) => {
    if (!url) return url;
    const trimmed = url.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return `https://${trimmed}`;
    }
    return trimmed;
  };

  useEffect(() => {
    const fetchJoinedClubs = async () => {
      if (!user) {
        setJoinedClubs([]);
        setSelectedClubIds([]);
        setClubsLoading(false);
        return;
      }

      setClubsLoading(true);
      try {
        const { data: memberships, error: membershipError } = await supabase
          .from("club_memberships")
          .select("club_id")
          .eq("user_id", user.id);
        if (membershipError) throw membershipError;

        const clubIds = (memberships || []).map((membership) => membership.club_id);
        if (clubIds.length === 0) {
          setJoinedClubs([]);
          setSelectedClubIds([]);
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
        setSelectedClubIds((current) =>
          current.filter((clubId) => availableClubs.some((club) => club.id === clubId))
        );
      } catch (error) {
        console.error("Error fetching joined clubs for hour submission:", error);
        toast({
          title: "Couldn't load your clubs",
          description: error instanceof Error ? error.message : "Refresh the page and try again.",
          variant: "destructive",
        });
      } finally {
        setClubsLoading(false);
      }
    };

    fetchJoinedClubs();
  }, [user, toast, clubsRefreshKey]);

  const toggleClub = (clubId: string, checked: boolean) => {
    setSelectedClubIds((current) =>
      checked
        ? current.includes(clubId) ? current : [...current, clubId]
        : current.filter((selectedId) => selectedId !== clubId)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in again before submitting hours.",
        variant: "destructive",
      });
      return;
    }

    if (selectedClubIds.length === 0) {
      toast({
        title: "Choose at least one club",
        description: "Every service-hour submission must be sent to a club for review.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.date) {
      toast({
        title: "Date required",
        description: "Choose the date you completed the service activity.",
        variant: "destructive",
      });
      return;
    }

    const hours = Number(formData.hours);
    if (!Number.isFinite(hours) || hours < 0.5 || hours % 0.5 !== 0) {
      toast({
        title: "Check the hours entered",
        description: "Enter a number of hours in 0.5-hour increments, starting at 0.5.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.proofUrl.trim()) {
      toast({
        title: "Proof URL required",
        description: "Add a link to documentation for this service activity.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.rpc("submit_hours_to_clubs", {
        p_date: formData.date,
        p_hours: hours,
        p_custom_title: formData.customTitle || null,
        p_description: formData.description || null,
        p_proof_url: normalizeUrl(formData.proofUrl) || "",
        p_is_school_hours: formData.isSchoolHours,
        p_club_ids: selectedClubIds,
      });

      if (error) throw error;

      toast({
        title: "Hours submitted!",
        description: `Your hours were sent to ${selectedClubIds.length} club${selectedClubIds.length === 1 ? "" : "s"} for separate review.`,
      });
      setSelectedClubIds([]);

      setFormData({
        date: getTodayLocalDate(),
        hours: '',
        customTitle: '',
        description: '',
        proofUrl: '',
        isSchoolHours: false
      });

      await onHoursSubmitted();
    } catch (error) {
      console.error('Error submitting hours:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit hours. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <TooltipProvider>
      <Card className="border-[#E6E2D8] bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-slate-900">Log New Hours</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="date" className="block text-sm font-medium mb-2">
                Date
              </label>
              <Input
                id="date"
                type="date"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="hours" className="block text-sm font-medium mb-2">
                Hours
              </label>
              <Input
                id="hours"
                type="number"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                step="0.5"
                min="0.5"
                placeholder="2.5"
                value={formData.hours}
                onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="customTitle" className="block text-sm font-medium mb-2">
                Activity Title
              </label>
              <Input
                id="customTitle"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                placeholder="e.g., Beach cleanup, Food bank volunteer"
                value={formData.customTitle}
                onChange={(e) => setFormData({ ...formData, customTitle: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium mb-2">
                Description
              </label>
              <Input
                id="description"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                placeholder="Brief description of your volunteer work"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <label htmlFor="proofUrl" className="block text-sm font-medium">
                  Proof URL (required)
                </label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Upload to Google Drive and make it available to all, then input that URL here</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Input
                id="proofUrl"
                type="text"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                placeholder="Link to photo or documentation (e.g., drive.google.com/file/...)"
                value={formData.proofUrl}
                onChange={(e) => setFormData({ ...formData, proofUrl: e.target.value })}
                required
              />
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-[#E6E2D8] bg-white p-3">
              <Checkbox
                id="isSchoolHours"
                checked={formData.isSchoolHours}
                onCheckedChange={(checked) => setFormData({ ...formData, isSchoolHours: checked === true })}
                className="mt-0.5"
              />
              <label htmlFor="isSchoolHours" className="cursor-pointer">
                <span className="block text-sm font-semibold text-slate-800">School hours</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  Mark this if this service counted for a school activity, club, or community.
                </span>
              </label>
            </div>

            <fieldset className="space-y-2 rounded-md border border-[#E6E2D8] p-3">
              <legend className="px-1 text-sm font-medium">Send to clubs (required)</legend>
              {clubsLoading ? (
                <p className="text-sm text-muted-foreground">Loading your clubs...</p>
              ) : joinedClubs.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Join a club before submitting service hours so its assigned admin can review them.
                </p>
              ) : (
                <>
                  <p className="text-xs text-muted-foreground">
                    Each selected club reviews this submission independently. Select at least one club.
                  </p>
                  {joinedClubs.map((club) => (
                    <div key={club.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`submit-to-${club.id}`}
                        checked={selectedClubIds.includes(club.id)}
                        onCheckedChange={(checked) => toggleClub(club.id, checked === true)}
                      />
                      <label htmlFor={`submit-to-${club.id}`} className="text-sm font-medium">
                        {club.name}
                      </label>
                    </div>
                  ))}
                </>
              )}
            </fieldset>

            <Button
              type="submit"
              disabled={loading || clubsLoading || joinedClubs.length === 0 || selectedClubIds.length === 0}
              className="h-10 w-full bg-[#18452B] text-white hover:bg-[#1E5636] disabled:bg-slate-200 disabled:text-slate-500"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? "Submitting..." : "Submit Hours"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
};

export default HoursForm;
