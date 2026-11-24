
import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import AdminHoursFilters from "./AdminHoursFilters";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

type HoursEntry = {
  id: string;
  date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  status: string | null;
  proof_url: string | null;
  submitted_at: string | null;
  user_id: string;
  opportunity_id: string | null;
  users: {
    full_name: string;
    email: string;
  };
  opportunities?: {
    title: string;
  };
};

type Club = {
  id: string;
  name: string;
};

const AdminHoursTable = ({ onCountChange }: { onCountChange?: (count: number) => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [hours, setHours] = useState<HoursEntry[]>([]);
  const [filteredHours, setFilteredHours] = useState<HoursEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState<{ [key: string]: string }>({});
  const [signatures, setSignatures] = useState<{ [key: string]: string }>({});
  const [processing, setProcessing] = useState<{ [key: string]: boolean }>({});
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

  const fetchPendingHours = async () => {
    if (!user?.isAdmin) {
      setLoading(false);
      return;
    }

    try {
      console.log('Fetching pending hours for admin...');
      const { data, error } = await supabase
        .from('hours')
        .select(`
          *,
          users (
            full_name,
            email
          ),
          opportunities (
            title
          )
        `)
        .eq('status', 'pending')
        .order('submitted_at', { ascending: false });

      if (error) {
        console.error('Error fetching pending hours:', error);
        throw error;
      }
      
      console.log('Fetched pending hours for admin:', data);
      setHours(data || []);
      setFilteredHours(data || []);
      onCountChange?.((data || []).length);
    } catch (error) {
      console.error('Error in fetchPendingHours:', error);
      toast({
        title: "Error",
        description: "Failed to fetch pending volunteer hours.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClubs();
    fetchPendingHours();
    
    // Real-time subscription for hours table changes
    const hoursSubscription = supabase
      .channel('admin-hours-realtime')
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'hours'
        }, 
        (payload) => {
          console.log('Admin: Hours table changed:', payload);
          fetchPendingHours();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(hoursSubscription);
    };
  }, [user]);

  useEffect(() => {
    applyFilters();
  }, [filters, hours, clubMembers]);

  const applyFilters = () => {
    let filtered = hours;

    if (filters.studentName) {
      filtered = filtered.filter(entry => 
        entry.users?.full_name?.toLowerCase().includes(filters.studentName.toLowerCase()) ||
        entry.users?.email?.toLowerCase().includes(filters.studentName.toLowerCase())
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
  };

  const clearFilters = () => {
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

  const processHours = async (hoursId: string, action: 'approved' | 'rejected') => {
    console.log(`Starting processHours for ${action} with hoursId:`, hoursId);
    
    const signature = signatures[hoursId]?.trim();
    console.log('Signature for this entry:', signature);
    
    if (!signature) {
      console.log('No signature provided, showing error');
      toast({
        title: "Signature Required",
        description: "Please enter your full name to sign off on this decision.",
        variant: "destructive",
      });
      return;
    }

    console.log('Setting processing state to true');
    setProcessing(prev => ({ ...prev, [hoursId]: true }));

    try {
      console.log(`Processing ${action} for hours:`, hoursId);

      if (action === 'approved') {
        // Update status to approved with signature and comment
        // The database trigger will automatically move it to previous_hours
        const { error } = await supabase
          .from('hours')
          .update({
            status: 'approved',
            review_comment: comments[hoursId] || null,
            admin_signature: signature,
          })
          .eq('id', hoursId);

        if (error) {
          console.error('Error approving hours:', error);
          throw error;
        }
      } else {
        // For rejected: Delete the entry from the hours table
        console.log('About to delete entry from hours table');
        const { error } = await supabase
          .from('hours')
          .delete()
          .eq('id', hoursId);

        if (error) {
          console.error('Error deleting rejected hours:', error);
          throw error;
        }
        console.log('Successfully deleted entry from hours table');
      }

      console.log(`Successfully processed ${action}`);

      // Optimistically remove the row immediately so admin sees it disappear
      const entry = hours.find((h) => h.id === hoursId);
      setHours((prev) => prev.filter((h) => h.id !== hoursId));
      setFilteredHours((prev) => prev.filter((h) => h.id !== hoursId));
      onCountChange?.(Math.max(0, hours.length - 1));

      const studentName = entry?.users?.full_name || 'Student';
      const activity = entry?.custom_title || entry?.opportunities?.title || 'Volunteer Work';
      const hrs = entry?.hours ?? '';
      const dateStr = entry?.date ? new Date(entry.date).toLocaleDateString() : '';

      toast({
        title: action === 'approved' ? 'Submission approved' : 'Submission rejected',
        description: `${studentName} — ${hrs} hr${hrs === 1 ? '' : 's'} for "${activity}"${dateStr ? ` on ${dateStr}` : ''}.`,
      });

      // Clear form data
      setComments(prev => {
        const newComments = { ...prev };
        delete newComments[hoursId];
        return newComments;
      });

      setSignatures(prev => {
        const newSignatures = { ...prev };
        delete newSignatures[hoursId];
        return newSignatures;
      });

    } catch (error) {
      console.error(`Error ${action} hours:`, error);
      toast({
        title: "Error",
        description: `Failed to ${action.replace('ed', '')} hours. Please try again.`,
        variant: "destructive",
      });
    } finally {
      console.log('Setting processing state to false');
      setProcessing(prev => ({ ...prev, [hoursId]: false }));
    }
  };

  const handleCommentChange = (hoursId: string, comment: string) => {
    setComments(prev => ({
      ...prev,
      [hoursId]: comment
    }));
  };

  const handleSignatureChange = (hoursId: string, signature: string) => {
    setSignatures(prev => ({
      ...prev,
      [hoursId]: signature
    }));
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
            <CardTitle>Pending Volunteer Hours - Admin Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">Loading...</div>
          </CardContent>
        </Card>
      </div>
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
          <CardTitle>Pending Volunteer Hours - Admin Review ({filteredHours.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredHours.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No pending volunteer hours found.
            </div>
          ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Date & Activity</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredHours.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium text-slate-900">{entry.users?.full_name}</div>
                      <div className="text-xs text-slate-500">{entry.users?.email}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="font-mono text-xs tabular-nums text-slate-500">{new Date(entry.date).toLocaleDateString()}</div>
                      <div className="font-medium text-slate-900">{entry.custom_title || entry.opportunities?.title || 'Volunteer Work'}</div>
                      {entry.proof_url && (
                        <a 
                          href={entry.proof_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          View Proof
                        </a>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-mono text-sm font-bold tabular-nums text-slate-900">{entry.hours}</div>
                    {(entry as any).is_school_hours && <span className="mt-1 inline-flex rounded-full border border-[#E2C97E] bg-[#F9F1D8] px-2 py-0.5 text-xs text-[#5C4B1B]">School</span>}
                  </TableCell>
                  <TableCell>
                    <span className={getStatusBadge(entry.status)}>
                      {entry.status || 'pending'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline" className="border-[#E6E2D8] text-slate-800">Review</Button>
                      </DialogTrigger>
                      <DialogContent className="bg-white sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle className="text-slate-900">Review Volunteer Hours</DialogTitle>
                          <DialogDescription className="text-slate-600">
                            {entry.users?.full_name} — {entry.hours} hours for {entry.custom_title || entry.opportunities?.title || 'Volunteer Work'}
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 pt-2">
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Review Comment</label>
                            <Textarea
                              placeholder="Add review comment..."
                              value={comments[entry.id] || ''}
                              onChange={(e) => handleCommentChange(entry.id, e.target.value)}
                              className="min-h-24 border-[#E6E2D8] bg-white text-slate-900"
                              disabled={processing[entry.id]}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Admin Signature</label>
                            <Input
                              placeholder="Enter your full name"
                              value={signatures[entry.id] || ''}
                              onChange={(e) => handleSignatureChange(entry.id, e.target.value)}
                              className="border-[#E6E2D8] bg-white text-slate-900"
                              required
                              disabled={processing[entry.id]}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <Button
                              onClick={() => processHours(entry.id, 'approved')}
                              className="bg-[#18452B] text-white hover:bg-[#1E5636]"
                              disabled={processing[entry.id]}
                            >
                              {processing[entry.id] ? 'Processing...' : 'Approve'}
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => processHours(entry.id, 'rejected')}
                              disabled={processing[entry.id]}
                              className="border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                            >
                              {processing[entry.id] ? 'Processing...' : 'Reject'}
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </TableCell>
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

export default AdminHoursTable;
