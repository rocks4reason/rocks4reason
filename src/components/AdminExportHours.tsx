import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchAssignedClubs,
  fetchAssignedClubHoursHistory,
  fetchClubPendingHoursForExport,
  type AssignedClub,
} from "@/lib/clubAdmin";

type ExportRow = {
  student_name: string;
  student_email: string;
  student_grade: number | null;
  club_name: string;
  date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  is_school_hours: boolean;
  status: string;
  proof_url: string | null;
};

const AdminExportHours = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clubs, setClubs] = useState<AssignedClub[]>([]);
  const [loadingClubs, setLoadingClubs] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState({
    source: "approved",
    studentName: "",
    clubId: "all",
    dateFrom: "",
    dateTo: "",
    schoolHoursOnly: false,
    gradeFilter: "all",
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
        if (active) setClubs(assignedClubs);
      } catch (error) {
        console.error("Error loading export club assignments:", error);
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

  const handleExport = async () => {
    if (clubs.length === 0) {
      toast({ title: "No assigned clubs", description: "There are no club hours available to export.", variant: "destructive" });
      return;
    }

    setExporting(true);
    try {
      const selectedClubs = filters.clubId === "all"
        ? clubs
        : clubs.filter((club) => club.id === filters.clubId);
      let rows: ExportRow[] = [];

      if (filters.source === "approved") {
        const history = await fetchAssignedClubHoursHistory(selectedClubs);
        rows = history
          .filter((entry): entry is typeof entry & { service_date: string } =>
            entry.status === "approved" && entry.service_date !== null
          )
          .map((entry) => ({
            student_name: entry.student_name,
            student_email: entry.student_email,
            student_grade: entry.student_grade,
            club_name: entry.club_name,
            date: entry.service_date,
            hours: entry.hours ?? 0,
            custom_title: entry.custom_title,
            description: entry.description,
            is_school_hours: entry.is_school_hours,
            status: entry.status,
            proof_url: entry.proof_url,
          }));
      } else {
        const clubRows = await Promise.all(selectedClubs.map(async (club) => {
          const data = await fetchClubPendingHoursForExport(club.id);
          return data.map((entry) => ({
            student_name: entry.student_name,
            student_email: entry.student_email,
            student_grade: entry.student_grade,
            club_name: club.name,
            date: entry.service_date,
            hours: entry.hours,
            custom_title: entry.custom_title,
            description: entry.description,
            is_school_hours: entry.is_school_hours,
            status: "pending",
            proof_url: entry.proof_url,
          }));
        }));
        rows = clubRows.flat();
      }

      const search = filters.studentName.trim().toLowerCase();
      rows = rows.filter((row) => {
        if (search && !row.student_name.toLowerCase().includes(search) &&
          !row.student_email.toLowerCase().includes(search)) return false;
        if (filters.dateFrom && row.date < filters.dateFrom) return false;
        if (filters.dateTo && row.date > filters.dateTo) return false;
        if (filters.schoolHoursOnly && !row.is_school_hours) return false;
        if (filters.gradeFilter !== "all" && row.student_grade !== Number(filters.gradeFilter)) return false;
        return true;
      });

      const headers = ["Club", "Student Name", "Email", "Grade", "Date", "Hours", "Activity", "Description", "School Hours", "Status", "Proof URL"];
      const csvCell = (value: string | number | null) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      const csvRows = rows.map((row) => [
        row.club_name,
        row.student_name,
        row.student_email,
        row.student_grade,
        row.date,
        row.hours,
        row.custom_title || "",
        row.description || "",
        row.is_school_hours ? "Yes" : "No",
        row.status,
        row.proof_url || "",
      ].map(csvCell).join(","));

      const csv = [headers.map(csvCell).join(","), ...csvRows].join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `volunteer_hours_${filters.source}_${new Date().toISOString().split("T")[0]}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);

      toast({ title: "Export complete", description: `${rows.length} rows exported to CSV.` });
    } catch (error) {
      console.error("Club-scoped hour export failed:", error);
      toast({
        title: "Couldn't export hours",
        description: error instanceof Error ? error.message : "Refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const updateFilter = (key: string, value: string | boolean) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  return (
    <Card className="border-[#E6E2D8] bg-white shadow-sm">
      <CardHeader>
        <CardTitle>Export Hours to CSV</CardTitle>
        <p className="text-sm text-muted-foreground">Exports include only the assigned clubs shown here.</p>
      </CardHeader>
      <CardContent>
        {loadingClubs ? (
          <p className="py-6 text-center text-muted-foreground">Loading assigned clubs...</p>
        ) : clubs.length === 0 ? (
          <p className="py-6 text-center text-muted-foreground">No clubs are assigned to your admin account.</p>
        ) : (
          <>
            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <label className="space-y-2 text-sm font-medium">
                Source
                <Select value={filters.source} onValueChange={(value) => updateFilter("source", value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="approved">Approved Hours</SelectItem>
                    <SelectItem value="pending">Pending Hours</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-2 text-sm font-medium">
                Student
                <Input placeholder="Filter by name or email" value={filters.studentName} onChange={(event) => updateFilter("studentName", event.target.value)} />
              </label>
              <label className="space-y-2 text-sm font-medium">
                Club
                <Select value={filters.clubId} onValueChange={(value) => updateFilter("clubId", value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All assigned clubs</SelectItem>
                    {clubs.map((club) => <SelectItem key={club.id} value={club.id}>{club.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-2 text-sm font-medium">
                Grade
                <Select value={filters.gradeFilter} onValueChange={(value) => updateFilter("gradeFilter", value)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All grades</SelectItem>
                    {[9, 10, 11, 12].map((grade) => <SelectItem key={grade} value={String(grade)}>Grade {grade}</SelectItem>)}
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-2 text-sm font-medium">
                Date From
                <Input type="date" value={filters.dateFrom} onChange={(event) => updateFilter("dateFrom", event.target.value)} />
              </label>
              <label className="space-y-2 text-sm font-medium">
                Date To
                <Input type="date" value={filters.dateTo} onChange={(event) => updateFilter("dateTo", event.target.value)} />
              </label>
              <div className="flex items-end gap-2 pb-2">
                <Checkbox id="exportSchoolOnly" checked={filters.schoolHoursOnly} onCheckedChange={(checked) => updateFilter("schoolHoursOnly", checked === true)} />
                <label htmlFor="exportSchoolOnly" className="text-sm font-medium">School Hours Only</label>
              </div>
            </div>
            <Button onClick={handleExport} disabled={exporting} className="w-full bg-[#18452B] text-white hover:bg-[#1E5636] md:w-auto">
              {exporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              {exporting ? "Exporting..." : "Export CSV"}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default AdminExportHours;
