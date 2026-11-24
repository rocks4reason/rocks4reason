import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

type StudentSummary = {
  userId: string;
  fullName: string;
  email: string;
  grade: number;
  totalHours: number;
  schoolHours: number;
  nonSchoolHours: number;
};

type Club = { id: string; name: string };

const AdminStudentSummary = () => {
  const { user } = useAuth();
  const [summaries, setSummaries] = useState<StudentSummary[]>([]);
  const [filtered, setFiltered] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [clubMembers, setClubMembers] = useState<{ [clubId: string]: string[] }>({});
  const [filters, setFilters] = useState({
    studentName: '',
    clubId: 'all',
    dateFrom: '',
    dateTo: '',
    minHours: '',
    maxHours: '',
    hoursType: 'all', // all, school, non-school
    gradeFilter: 'all',
  });

  useEffect(() => {
    if (user?.isAdmin) {
      fetchData();
    }
  }, [user]);

  useEffect(() => {
    applyFilters();
  }, [filters, summaries, clubMembers]);

  const fetchData = async () => {
    try {
      // Fetch clubs & memberships
      const { data: clubsData } = await supabase.from('clubs').select('id, name').order('name');
      setClubs(clubsData || []);

      const { data: membershipsData } = await supabase.from('club_memberships').select('club_id, user_id');
      const membersByClub: { [clubId: string]: string[] } = {};
      (membershipsData || []).forEach((m) => {
        if (!membersByClub[m.club_id]) membersByClub[m.club_id] = [];
        membersByClub[m.club_id].push(m.user_id);
      });
      setClubMembers(membersByClub);

      // Build date filter for the query
      let query = supabase.from('previous_hours').select('user_id, hours, is_school_hours, date').eq('status', 'approved');

      if (filters.dateFrom) query = query.gte('date', filters.dateFrom);
      if (filters.dateTo) query = query.lte('date', filters.dateTo);

      const { data: hoursData, error } = await query;
      if (error) throw error;

      // Fetch all users
      const { data: usersData } = await supabase.from('users').select('id, full_name, email, grade');

      const usersMap = new Map<string, { full_name: string; email: string; grade: number }>();
      (usersData || []).forEach(u => usersMap.set(u.id, u));

      // Aggregate
      const aggregated = new Map<string, StudentSummary>();
      (hoursData || []).forEach(entry => {
        const existing = aggregated.get(entry.user_id) || {
          userId: entry.user_id,
          fullName: usersMap.get(entry.user_id)?.full_name || 'Unknown',
          email: usersMap.get(entry.user_id)?.email || '',
          grade: usersMap.get(entry.user_id)?.grade || 0,
          totalHours: 0,
          schoolHours: 0,
          nonSchoolHours: 0,
        };
        existing.totalHours += entry.hours;
        if (entry.is_school_hours) {
          existing.schoolHours += entry.hours;
        } else {
          existing.nonSchoolHours += entry.hours;
        }
        aggregated.set(entry.user_id, existing);
      });

      setSummaries(Array.from(aggregated.values()));
    } catch (error) {
      console.error('Error fetching student summary:', error);
    } finally {
      setLoading(false);
    }
  };

  // Re-fetch when date filters change (since they affect the query)
  useEffect(() => {
    if (user?.isAdmin) {
      setLoading(true);
      fetchData();
    }
  }, [filters.dateFrom, filters.dateTo]);

  const applyFilters = () => {
    let result = summaries;

    if (filters.studentName) {
      const search = filters.studentName.toLowerCase();
      result = result.filter(s => s.fullName.toLowerCase().includes(search) || s.email.toLowerCase().includes(search));
    }

    if (filters.clubId !== 'all') {
      const members = clubMembers[filters.clubId] || [];
      result = result.filter(s => members.includes(s.userId));
    }

    if (filters.gradeFilter !== 'all') {
      result = result.filter(s => s.grade === parseInt(filters.gradeFilter));
    }

    if (filters.minHours) {
      const min = parseFloat(filters.minHours);
      result = result.filter(s => {
        const hrs = filters.hoursType === 'school' ? s.schoolHours : filters.hoursType === 'non-school' ? s.nonSchoolHours : s.totalHours;
        return hrs >= min;
      });
    }

    if (filters.maxHours) {
      const max = parseFloat(filters.maxHours);
      result = result.filter(s => {
        const hrs = filters.hoursType === 'school' ? s.schoolHours : filters.hoursType === 'non-school' ? s.nonSchoolHours : s.totalHours;
        return hrs <= max;
      });
    }

    setFiltered(result);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  if (!user?.isAdmin) return null;

  return (
    <div>
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Student Name</label>
              <Input placeholder="Search..." value={filters.studentName} onChange={e => handleFilterChange('studentName', e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Club</label>
              <Select value={filters.clubId} onValueChange={v => handleFilterChange('clubId', v)}>
                <SelectTrigger><SelectValue placeholder="All clubs" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All clubs</SelectItem>
                  {clubs.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Date From</label>
              <Input type="date" value={filters.dateFrom} onChange={e => handleFilterChange('dateFrom', e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Date To</label>
              <Input type="date" value={filters.dateTo} onChange={e => handleFilterChange('dateTo', e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Hours Type</label>
              <Select value={filters.hoursType} onValueChange={v => handleFilterChange('hoursType', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Hours</SelectItem>
                  <SelectItem value="school">School Hours Only</SelectItem>
                  <SelectItem value="non-school">Non-School Hours Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Grade</label>
              <Select value={filters.gradeFilter} onValueChange={v => handleFilterChange('gradeFilter', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All grades</SelectItem>
                  {[9, 10, 11, 12].map(g => <SelectItem key={g} value={String(g)}>Grade {g}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Min Hours</label>
              <Input type="number" placeholder="0" value={filters.minHours} onChange={e => handleFilterChange('minHours', e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Max Hours</label>
              <Input type="number" placeholder="100" value={filters.maxHours} onChange={e => handleFilterChange('maxHours', e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <Button variant="outline" onClick={() => setFilters({ studentName: '', clubId: 'all', dateFrom: '', dateTo: '', minHours: '', maxHours: '', hoursType: 'all', gradeFilter: 'all' })}>Clear Filters</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Student Hours Summary ({filtered.length} students)</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No students found.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Total Hours</TableHead>
                  <TableHead>School Hours</TableHead>
                  <TableHead>Non-School Hours</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.sort((a, b) => b.totalHours - a.totalHours).map(s => (
                  <TableRow key={s.userId}>
                    <TableCell>
                      <div className="font-medium">{s.fullName}</div>
                      <div className="text-sm text-muted-foreground">{s.email}</div>
                    </TableCell>
                    <TableCell>{s.grade}</TableCell>
                    <TableCell className="font-medium">{s.totalHours}</TableCell>
                    <TableCell>{s.schoolHours}</TableCell>
                    <TableCell>{s.nonSchoolHours}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminStudentSummary;
