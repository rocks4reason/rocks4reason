import { useEffect, useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { fetchAssignedClubs, fetchAssignedClubHoursHistory, type AssignedClub, type ClubHoursHistoryRow } from "@/lib/clubAdmin";

type StudentSummary = {
  key: string;
  clubName: string;
  userId: string;
  fullName: string;
  email: string;
  grade: number | null;
  totalHours: number;
  schoolHours: number;
  nonSchoolHours: number;
};

const AdminStudentSummary = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clubs, setClubs] = useState<AssignedClub[]>([]);
  const [history, setHistory] = useState<ClubHoursHistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    studentName: "",
    clubId: "all",
    dateFrom: "",
    dateTo: "",
    minHours: "",
    maxHours: "",
    hoursType: "all",
    gradeFilter: "all",
  });

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      if (!user) {
        setClubs([]);
        setHistory([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const assignedClubs = await fetchAssignedClubs(user.id);
        const rows = await fetchAssignedClubHoursHistory(assignedClubs);
        if (!active) return;
        setClubs(assignedClubs);
        setHistory(rows);
      } catch (error) {
        console.error("Error loading assigned club student summary:", error);
        toast({
          title: "Couldn't load student summary",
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
  }, [toast, user]);

  const filtered = useMemo(() => {
    const scopedRows = history.filter((entry) => {
      if (entry.status !== "approved") return false;
      if (filters.clubId !== "all" && entry.club_id !== filters.clubId) return false;
      if (filters.dateFrom && (!entry.service_date || entry.service_date < filters.dateFrom)) return false;
      if (filters.dateTo && (!entry.service_date || entry.service_date > filters.dateTo)) return false;
      return true;
    });

    const summaries = new Map<string, StudentSummary>();
    scopedRows.forEach((entry) => {
      const key = `${entry.club_id}:${entry.user_id}`;
      const summary = summaries.get(key) || {
        key,
        clubName: entry.club_name,
        userId: entry.user_id,
        fullName: entry.student_name,
        email: entry.student_email,
        grade: entry.student_grade,
        totalHours: 0,
        schoolHours: 0,
        nonSchoolHours: 0,
      };
      const hours = entry.hours ?? 0;
      summary.totalHours += hours;
      if (entry.is_school_hours) summary.schoolHours += hours;
      else summary.nonSchoolHours += hours;
      summaries.set(key, summary);
    });

    const search = filters.studentName.trim().toLowerCase();
    const min = filters.minHours ? Number(filters.minHours) : null;
    const max = filters.maxHours ? Number(filters.maxHours) : null;
    return Array.from(summaries.values())
      .filter((summary) => {
        if (search && !summary.fullName.toLowerCase().includes(search) &&
          !summary.email.toLowerCase().includes(search)) return false;
        if (filters.gradeFilter !== "all" && summary.grade !== Number(filters.gradeFilter)) return false;
        const metric = filters.hoursType === "school"
          ? summary.schoolHours
          : filters.hoursType === "non-school"
            ? summary.nonSchoolHours
            : summary.totalHours;
        if (min !== null && metric < min) return false;
        if (max !== null && metric > max) return false;
        return true;
      })
      .sort((a, b) => b.totalHours - a.totalHours);
  }, [filters, history]);

  const clearFilters = () => setFilters({
    studentName: "",
    clubId: "all",
    dateFrom: "",
    dateTo: "",
    minHours: "",
    maxHours: "",
    hoursType: "all",
    gradeFilter: "all",
  });
  const updateFilter = (key: string, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  return (
    <div>
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-2 text-sm font-medium">
              Student
              <Input placeholder="Search by name or email" value={filters.studentName} onChange={(event) => updateFilter("studentName", event.target.value)} />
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
              Date From
              <Input type="date" value={filters.dateFrom} onChange={(event) => updateFilter("dateFrom", event.target.value)} />
            </label>
            <label className="space-y-2 text-sm font-medium">
              Date To
              <Input type="date" value={filters.dateTo} onChange={(event) => updateFilter("dateTo", event.target.value)} />
            </label>
            <label className="space-y-2 text-sm font-medium">
              Hours Type
              <Select value={filters.hoursType} onValueChange={(value) => updateFilter("hoursType", value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All hours</SelectItem>
                  <SelectItem value="school">School hours</SelectItem>
                  <SelectItem value="non-school">Non-school hours</SelectItem>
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
              Min Hours
              <Input type="number" min="0" value={filters.minHours} onChange={(event) => updateFilter("minHours", event.target.value)} />
            </label>
            <label className="space-y-2 text-sm font-medium">
              Max Hours
              <Input type="number" min="0" value={filters.maxHours} onChange={(event) => updateFilter("maxHours", event.target.value)} />
            </label>
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="outline" onClick={clearFilters}>Clear Filters</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Approved Student Hours by Club ({filtered.length} records)</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-muted-foreground">Loading assigned club summary...</p>
          ) : filtered.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">No approved hours match these filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Club</TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>School</TableHead>
                    <TableHead>Non-school</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((summary) => (
                    <TableRow key={summary.key}>
                      <TableCell>{summary.clubName}</TableCell>
                      <TableCell>
                        <div className="font-medium">{summary.fullName}</div>
                        <div className="text-sm text-muted-foreground">{summary.email}</div>
                      </TableCell>
                      <TableCell>{summary.grade ?? "—"}</TableCell>
                      <TableCell className="font-medium">{summary.totalHours}</TableCell>
                      <TableCell>{summary.schoolHours}</TableCell>
                      <TableCell>{summary.nonSchoolHours}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminStudentSummary;
