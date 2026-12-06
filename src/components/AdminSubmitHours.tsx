import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { fetchAssignedClubs, type AssignedClub } from "@/lib/clubAdmin";

type Student = { student_id: string; full_name: string; email: string };

const today = () => new Date().toISOString().split("T")[0];

const AdminSubmitHours = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clubs, setClubs] = useState<AssignedClub[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClubId, setSelectedClubId] = useState("");
  const [loadingClubs, setLoadingClubs] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    studentId: "",
    date: today(),
    hours: "",
    customTitle: "",
    description: "",
    isSchoolHours: false,
  });

  useEffect(() => {
    let active = true;
    const loadClubs = async () => {
      if (!user) {
        setClubs([]);
        setLoadingClubs(false);
        return;
      }

      try {
        const assignedClubs = await fetchAssignedClubs(user.id);
        if (!active) return;
        setClubs(assignedClubs);
        setSelectedClubId(assignedClubs[0]?.id || "");
      } catch (error) {
        console.error("Error loading clubs for student submission:", error);
        toast({
          title: "Couldn't load your clubs",
          description: error instanceof Error ? error.message : "Refresh and try again.",
          variant: "destructive",
        });
      } finally {
        if (active) setLoadingClubs(false);
      }
    };
    loadClubs();
    return () => {
      active = false;
    };
  }, [toast, user]);

  useEffect(() => {
    let active = true;
    const loadStudents = async () => {
      if (!selectedClubId) {
        setStudents([]);
        setFormData((current) => ({ ...current, studentId: "" }));
        return;
      }

      setLoadingStudents(true);
      try {
        const { data, error } = await supabase.rpc("get_club_students", {
          p_club_id: selectedClubId,
        });
        if (error) throw error;
        if (!active) return;
        setStudents(data || []);
        setFormData((current) => ({ ...current, studentId: "" }));
      } catch (error) {
        console.error("Error loading club students:", error);
        toast({
          title: "Couldn't load students",
          description: error instanceof Error ? error.message : "Refresh and try again.",
          variant: "destructive",
        });
      } finally {
        if (active) setLoadingStudents(false);
      }
    };
    loadStudents();
    return () => {
      active = false;
    };
  }, [selectedClubId, toast]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hours = Number(formData.hours);
    if (!selectedClubId || !formData.studentId || !formData.date ||
      !Number.isFinite(hours) || hours < 0.5 || hours * 2 !== Math.trunc(hours * 2)) {
      toast({
        title: "Check the form",
        description: "Choose an assigned club and one of its students, then enter hours in 0.5-hour increments.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.rpc("submit_hours_for_student_to_club", {
        p_student_id: formData.studentId,
        p_club_id: selectedClubId,
        p_date: formData.date,
        p_hours: hours,
        p_custom_title: formData.customTitle.trim() || null,
        p_description: formData.description.trim() || null,
        p_is_school_hours: formData.isSchoolHours,
      });
      if (error) throw error;

      toast({
        title: "Hours added",
        description: `The hours were submitted and approved for ${clubs.find((club) => club.id === selectedClubId)?.name}.`,
      });
      setFormData({
        studentId: "",
        date: today(),
        hours: "",
        customTitle: "",
        description: "",
        isSchoolHours: false,
      });
    } catch (error) {
      console.error("Error submitting hours for student:", error);
      toast({
        title: "Couldn't submit hours",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit Hours for a Student</CardTitle>
        <p className="text-sm text-muted-foreground">
          The entry is auto-approved for the selected club only.
        </p>
      </CardHeader>
      <CardContent>
        {loadingClubs ? (
          <p className="py-6 text-center text-muted-foreground">Loading assigned clubs...</p>
        ) : clubs.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">No clubs are assigned to your admin account.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-2 text-sm font-medium">
              Club
              <Select value={selectedClubId} onValueChange={setSelectedClubId}>
                <SelectTrigger><SelectValue placeholder="Select an assigned club" /></SelectTrigger>
                <SelectContent>
                  {clubs.map((club) => <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </label>

            <label className="block space-y-2 text-sm font-medium">
              Student
              <Select
                value={formData.studentId}
                onValueChange={(studentId) => setFormData((current) => ({ ...current, studentId }))}
                disabled={loadingStudents || students.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder={loadingStudents ? "Loading students..." : "Select a student"} />
                </SelectTrigger>
                <SelectContent>
                  {students.map((student) => (
                    <SelectItem key={student.student_id} value={student.student_id}>
                      {student.full_name} ({student.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!loadingStudents && students.length === 0 && (
                <span className="text-xs text-muted-foreground">No members are currently in this club.</span>
              )}
            </label>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm font-medium">
                Date
                <Input type="date" value={formData.date} onChange={(event) => setFormData((current) => ({ ...current, date: event.target.value }))} required />
              </label>
              <label className="space-y-2 text-sm font-medium">
                Hours
                <Input type="number" step="0.5" min="0.5" placeholder="2.5" value={formData.hours} onChange={(event) => setFormData((current) => ({ ...current, hours: event.target.value }))} required />
              </label>
            </div>

            <label className="block space-y-2 text-sm font-medium">
              Activity Title
              <Input placeholder="e.g., Community cleanup" value={formData.customTitle} onChange={(event) => setFormData((current) => ({ ...current, customTitle: event.target.value }))} />
            </label>
            <label className="block space-y-2 text-sm font-medium">
              Description
              <Input placeholder="Brief description" value={formData.description} onChange={(event) => setFormData((current) => ({ ...current, description: event.target.value }))} />
            </label>

            <div className="flex items-start gap-3 rounded-lg border border-[#E6E2D8] bg-white p-3">
              <Checkbox id="adminSchoolHours" className="mt-0.5" checked={formData.isSchoolHours} onCheckedChange={(checked) => setFormData((current) => ({ ...current, isSchoolHours: checked === true }))} />
              <label htmlFor="adminSchoolHours" className="cursor-pointer">
                <span className="block text-sm font-semibold text-slate-800">School hours</span>
                <span className="mt-1 block text-xs leading-5 text-slate-500">
                  Mark this if this service counted for a school activity, club, or community.
                </span>
              </label>
            </div>

            <Button type="submit" disabled={submitting || loadingStudents || !formData.studentId} className="w-full bg-[#18452B] text-white hover:bg-[#1E5636]">
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {submitting ? "Submitting..." : "Submit & Auto-Approve Hours"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminSubmitHours;
