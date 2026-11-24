import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Club = { id: string; name: string };

const AdminExportHours = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [clubMembers, setClubMembers] = useState<{ [clubId: string]: string[] }>({});
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState({
    source: 'approved', // 'approved' or 'pending'
    studentName: '',
    clubId: 'all',
    dateFrom: '',
    dateTo: '',
    schoolHoursOnly: false,
    gradeFilter: 'all',
  });

  useEffect(() => {
    fetchClubs();
  }, []);

  const fetchClubs = async () => {
    const { data: clubsData } = await supabase.from('clubs').select('id, name').order('name');
    setClubs(clubsData || []);
    const { data: membershipsData } = await supabase.from('club_memberships').select('club_id, user_id');
    const membersByClub: { [clubId: string]: string[] } = {};
    (membershipsData || []).forEach(m => {
      if (!membersByClub[m.club_id]) membersByClub[m.club_id] = [];
      membersByClub[m.club_id].push(m.user_id);
    });
    setClubMembers(membersByClub);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      let rows: any[] = [];

      if (filters.source === 'approved') {
        let query = supabase.from('previous_hours').select('*').eq('status', 'approved');
        if (filters.dateFrom) query = query.gte('date', filters.dateFrom);
        if (filters.dateTo) query = query.lte('date', filters.dateTo);
        if (filters.schoolHoursOnly) query = query.eq('is_school_hours', true);
        const { data, error } = await query;
        if (error) throw error;
        rows = data || [];
      } else {
        let query = supabase.from('hours').select('*').eq('status', 'pending');
        if (filters.dateFrom) query = query.gte('date', filters.dateFrom);
        if (filters.dateTo) query = query.lte('date', filters.dateTo);
        if (filters.schoolHoursOnly) query = query.eq('is_school_hours', true);
        const { data, error } = await query;
        if (error) throw error;
        rows = data || [];
      }

      // Fetch user info
      const userIds = [...new Set(rows.map(r => r.user_id).filter(Boolean))];
      const { data: usersData } = await supabase.from('users').select('id, full_name, email, grade').in('id', userIds);
      const usersMap = new Map<string, any>();
      (usersData || []).forEach(u => usersMap.set(u.id, u));

      // Apply client-side filters
      if (filters.studentName) {
        const search = filters.studentName.toLowerCase();
        rows = rows.filter(r => {
          const u = usersMap.get(r.user_id);
          return u && (u.full_name.toLowerCase().includes(search) || u.email.toLowerCase().includes(search));
        });
      }

      if (filters.clubId !== 'all') {
        const members = clubMembers[filters.clubId] || [];
        rows = rows.filter(r => members.includes(r.user_id));
      }

      if (filters.gradeFilter !== 'all') {
        const grade = parseInt(filters.gradeFilter);
        rows = rows.filter(r => usersMap.get(r.user_id)?.grade === grade);
      }

      // Build CSV
      const headers = ['Student Name', 'Email', 'Grade', 'Date', 'Hours', 'Activity', 'Description', 'School Hours', 'Status', 'Proof URL'];
      const csvRows = rows.map(r => {
        const u = usersMap.get(r.user_id);
        return [
          u?.full_name || 'Unknown',
          u?.email || '',
          u?.grade || '',
          r.date,
          r.hours,
          r.custom_title || '',
          (r.description || '').replace(/"/g, '""'),
          r.is_school_hours ? 'Yes' : 'No',
          r.status,
          r.proof_url || '',
        ].map(v => `"${v}"`).join(',');
      });

      const csv = [headers.join(','), ...csvRows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `volunteer_hours_${filters.source}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);

      toast({ title: "Exported!", description: `${rows.length} rows exported to CSV.` });
    } catch (error) {
      console.error('Export error:', error);
      toast({ title: "Error", description: "Failed to export.", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  if (!user?.isAdmin) return null;

  return (
    <Card className="border-[#E6E2D8] bg-white shadow-sm">
      <CardHeader>
        <CardTitle>Export Hours to CSV</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="space-y-2">
            <label className="text-sm font-medium">Source</label>
            <Select value={filters.source} onValueChange={v => setFilters(p => ({ ...p, source: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="approved">Approved Hours</SelectItem>
                <SelectItem value="pending">Pending Hours</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Student Name</label>
            <Input placeholder="Filter by name..." value={filters.studentName} onChange={e => setFilters(p => ({ ...p, studentName: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Club</label>
            <Select value={filters.clubId} onValueChange={v => setFilters(p => ({ ...p, clubId: v }))}>
              <SelectTrigger><SelectValue placeholder="All clubs" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clubs</SelectItem>
                {clubs.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Grade</label>
            <Select value={filters.gradeFilter} onValueChange={v => setFilters(p => ({ ...p, gradeFilter: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All grades</SelectItem>
                {[9, 10, 11, 12].map(g => <SelectItem key={g} value={String(g)}>Grade {g}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Date From</label>
            <Input type="date" value={filters.dateFrom} onChange={e => setFilters(p => ({ ...p, dateFrom: e.target.value }))} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Date To</label>
            <Input type="date" value={filters.dateTo} onChange={e => setFilters(p => ({ ...p, dateTo: e.target.value }))} />
          </div>
          <div className="flex items-end space-x-2 pb-1">
            <Checkbox id="schoolOnly" checked={filters.schoolHoursOnly} onCheckedChange={c => setFilters(p => ({ ...p, schoolHoursOnly: c === true }))} />
            <label htmlFor="schoolOnly" className="text-sm font-medium">School Hours Only</label>
          </div>
        </div>
        <Button onClick={handleExport} disabled={exporting} className="w-full bg-[#18452B] text-white hover:bg-[#1E5636] disabled:bg-slate-200 disabled:text-slate-500 md:w-auto">
          <Download className="mr-2 h-4 w-4" />
          {exporting ? "Exporting..." : "Export CSV"}
        </Button>
      </CardContent>
    </Card>
  );
};

export default AdminExportHours;
