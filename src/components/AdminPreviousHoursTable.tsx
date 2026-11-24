import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import AdminHoursFilters from "./AdminHoursFilters";

const PAGE_SIZE = 50;
const FETCH_BATCH_SIZE = 500;

type PreviousHoursEntry = {
  id: string;
  user_id: string;
  date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  status: string;
  proof_url: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  approved_by: string | null;
  review_comment: string | null;
  admin_signature: string | null;
  processed_at: string | null;
  student_users: {
    full_name: string;
    email: string;
  } | null;
  admin_users: {
    full_name: string;
    email: string;
  } | null;
  opportunities?: {
    title: string;
  } | null;
};

type Club = {
  id: string;
  name: string;
};

const AdminPreviousHoursTable = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [previousHours, setPreviousHours] = useState<PreviousHoursEntry[]>([]);
  const [filteredHours, setFilteredHours] = useState<PreviousHoursEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [clubMembers, setClubMembers] = useState<{ [clubId: string]: string[] }>({});
  const [filters, setFilters] = useState({
    studentName: '',
    dateFrom: '',
    dateTo: '',
    minHours: '',
    maxHours: '',
    status: 'all',
    clubId: 'all',
  });

  const fetchClubs = async () => {
    try {
      const { data: clubsData, error: clubsError } = await supabase
        .from('clubs')
        .select('id, name')
        .order('name');

      if (clubsError) throw clubsError;
      setClubs(clubsData || []);

      // Fetch all club memberships
      const { data: membershipsData, error: membershipsError } = await supabase
        .from('club_memberships')
        .select('club_id, user_id');

      if (membershipsError) throw membershipsError;

      // Group members by club
      const membersByClub: { [clubId: string]: string[] } = {};
      (membershipsData || []).forEach((m) => {
        if (!membersByClub[m.club_id]) {
          membersByClub[m.club_id] = [];
        }
        membersByClub[m.club_id].push(m.user_id);
      });
      setClubMembers(membersByClub);
    } catch (error) {
      console.error('Error fetching clubs:', error);
    }
  };

  const fetchPreviousHoursBatch = async (offset: number) => {
    const { data, error } = await supabase
      .from('previous_hours')
      .select('*')
      .order('processed_at', { ascending: false })
      .order('id', { ascending: true })
      .range(offset, offset + FETCH_BATCH_SIZE - 1);

    if (error) throw error;
    return data || [];
  };

  const fetchPreviousHours = async () => {
    if (!user?.isAdmin) {
      setLoading(false);
      return;
    }

    try {
      const previousHoursData: Awaited<ReturnType<typeof fetchPreviousHoursBatch>> = [];
      let offset = 0;

      while (true) {
        const batch = await fetchPreviousHoursBatch(offset);
        previousHoursData.push(...batch);
        if (batch.length < FETCH_BATCH_SIZE) break;
        offset += FETCH_BATCH_SIZE;
      }

      if (!previousHoursData || previousHoursData.length === 0) {
        console.log('No previous hours found');
        setPreviousHours([]);
        setFilteredHours([]);
        setLoading(false);
        return;
      }

      // Get all unique user IDs (both students and approvers)
      const userIds = new Set<string>();
      previousHoursData.forEach(entry => {
        if (entry.user_id) userIds.add(entry.user_id);
        if (entry.approved_by) userIds.add(entry.approved_by);
      });

      // Fetch user details for all involved users
      // Create user lookup map
      const usersMap = new Map();
      const allUserIds = Array.from(userIds);
      for (let offset = 0; offset < allUserIds.length; offset += FETCH_BATCH_SIZE) {
        const { data: usersData, error: usersError } = await supabase
          .from('users')
          .select('id, full_name, email')
          .in('id', allUserIds.slice(offset, offset + FETCH_BATCH_SIZE));

        if (usersError) throw usersError;
        usersData?.forEach(user => {
          usersMap.set(user.id, user);
        });
      }

      // Combine the data
      const enrichedData = previousHoursData.map(entry => ({
        ...entry,
        student_users: entry.user_id ? usersMap.get(entry.user_id) : null,
        admin_users: entry.approved_by ? usersMap.get(entry.approved_by) : null,
      }));

      console.log('Enriched previous hours data:', enrichedData);
      setPreviousHours(enrichedData);
      setFilteredHours(enrichedData);
      setPage(1);
    } catch (error) {
      console.error('Error fetching previous hours:', error);
      toast({
        title: "Error",
        description: "Failed to fetch previous hours.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClubs();
    fetchPreviousHours();
    
    // Set up real-time subscription to refresh when new previous hours are added
    const previousHoursSubscription = supabase
      .channel('admin-previous-hours-changes')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'previous_hours'
        }, 
        (payload) => {
          console.log('New previous hours added:', payload);
          fetchPreviousHours();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(previousHoursSubscription);
    };
  }, [user]);

  useEffect(() => {
    applyFilters();
  }, [filters, previousHours, clubMembers]);

  useEffect(() => {
    setPage(currentPage => Math.min(currentPage, Math.max(1, Math.ceil(filteredHours.length / PAGE_SIZE))));
  }, [filteredHours]);

  const applyFilters = () => {
    let filtered = previousHours;

    if (filters.studentName) {
      filtered = filtered.filter(entry => 
        entry.student_users?.full_name?.toLowerCase().includes(filters.studentName.toLowerCase()) ||
        entry.student_users?.email?.toLowerCase().includes(filters.studentName.toLowerCase())
      );
    }

    // Filter by club membership
    if (filters.clubId && filters.clubId !== 'all') {
      const membersOfClub = clubMembers[filters.clubId] || [];
      filtered = filtered.filter(entry => membersOfClub.includes(entry.user_id));
    }

    if (filters.dateFrom) {
      filtered = filtered.filter(entry => entry.date >= filters.dateFrom);
    }

    if (filters.dateTo) {
      filtered = filtered.filter(entry => entry.date <= filters.dateTo);
    }

    if (filters.minHours) {
      filtered = filtered.filter(entry => entry.hours >= parseFloat(filters.minHours));
    }

    if (filters.maxHours) {
      filtered = filtered.filter(entry => entry.hours <= parseFloat(filters.maxHours));
    }

    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(entry => entry.status === filters.status);
    }

    setFilteredHours(filtered);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setPage(1);
    setFilters({
      studentName: '',
      dateFrom: '',
      dateTo: '',
      minHours: '',
      maxHours: '',
      status: 'all',
      clubId: 'all',
    });
  };

  const removeFromPreviousHours = async (entryId: string) => {
    if (!window.confirm('Are you sure you want to remove this entry? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('previous_hours')
        .delete()
        .eq('id', entryId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Entry removed successfully.",
      });

      fetchPreviousHours();
    } catch (error) {
      console.error('Error removing entry:', error);
      toast({
        title: "Error",
        description: "Failed to remove entry.",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "px-2 py-1 rounded-full text-xs font-medium";
    switch (status) {
      case 'approved':
        return `${baseClasses} bg-green-100 text-green-800`;
      case 'rejected':
        return `${baseClasses} bg-red-100 text-red-800`;
      default:
        return `${baseClasses} bg-yellow-100 text-yellow-800`;
    }
  };

  const totalPages = Math.max(1, Math.ceil(filteredHours.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageHours = filteredHours.slice(pageStart, pageStart + PAGE_SIZE);

  if (!user?.isAdmin) {
    return (
      <Card>
        <CardContent className="text-center py-8">
          <p className="text-red-600">Access denied. Admin privileges required.</p>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Previously Approved Hours</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div>
      <AdminHoursFilters 
        filters={filters}
        clubs={clubs}
        hideStatus
        onFilterChange={handleFilterChange}
        onClearFilters={clearFilters}
      />
      
      <Card>
        <CardHeader>
          <CardTitle>Previously Approved Hours ({filteredHours.length.toLocaleString()})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredHours.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No processed hours found with current filters.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Activity</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>School</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Approved By</TableHead>
                  <TableHead>Approved At</TableHead>
                  <TableHead>Review Comment</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageHours.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{entry.student_users?.full_name || 'Unknown Student'}</div>
                        <div className="text-sm text-gray-500">{entry.student_users?.email || 'No email'}</div>
                      </div>
                    </TableCell>
                    <TableCell>{new Date(entry.date).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {entry.custom_title || entry.opportunities?.title || 'Volunteer Work'}
                        </div>
                        {entry.description && (
                          <div className="text-sm text-gray-500 mt-1">
                            {entry.description}
                          </div>
                        )}
                        {entry.proof_url && (
                          <a 
                            href={entry.proof_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-sm"
                          >
                            View Proof
                          </a>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{entry.hours}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${(entry as any).is_school_hours ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-600'}`}>
                        {(entry as any).is_school_hours ? 'Yes' : 'No'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={getStatusBadge(entry.status)}>
                        {entry.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {entry.admin_users ? (
                          <div>
                            <div className="font-medium">{entry.admin_users.full_name}</div>
                            <div className="text-gray-500">{entry.admin_users.email}</div>
                          </div>
                        ) : (
                          <div className="text-gray-500">-</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {entry.approved_at ? new Date(entry.approved_at).toLocaleString() : 
                       entry.processed_at ? new Date(entry.processed_at).toLocaleString() : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm max-w-xs">
                        {entry.review_comment || '-'}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => removeFromPreviousHours(entry.id)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {filteredHours.length > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E6E2D8] px-6 py-4 sm:flex-row">
              <p className="text-sm text-slate-600">
                Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filteredHours.length)} of {filteredHours.length.toLocaleString()}
              </p>
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage(currentPage => Math.max(1, currentPage - 1))}
                >
                  Previous
                </Button>
                <span className="text-sm tabular-nums text-slate-600">Page {page} of {totalPages}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage(currentPage => Math.min(totalPages, currentPage + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminPreviousHoursTable;