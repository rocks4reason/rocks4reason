
import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { fetchClubApprovalReferences } from "@/lib/clubHours";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type PreviousHoursEntry = {
  id: string;
  date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  status: string;
  proof_url: string | null;
  submitted_at: string | null;
  approved_at: string | null;
  review_comment: string | null;
  admin_signature: string | null;
  is_school_hours: boolean;
  original_hours_id?: string;
};

const PreviousHoursTable = ({ refreshKey }: { refreshKey: number }) => {
  const { user } = useAuth();
  const [previousHours, setPreviousHours] = useState<PreviousHoursEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPreviousHours = async () => {
    if (!user) {
      setPreviousHours([]);
      setLoading(false);
      return;
    }

    try {
      const [
        { data, error },
        { data: approvedRows, error: approvedError },
      ] = await Promise.all([
        supabase
          .from('previous_hours')
          .select('*')
          .eq('user_id', user.id)
          .order('processed_at', { ascending: false }),
        supabase
          .from('hours')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'approved'),
      ]);
      const clubApprovals = await fetchClubApprovalReferences(user.id);

      if (error) throw error;
      if (approvedError) throw approvedError;

      const clubRoutedIds = new Set((clubApprovals || []).map((approval) => approval.hours_id));
      const globalPreviousHours = (data || []).filter((entry) => !clubRoutedIds.has(entry.original_hours_id));
      const archivedIds = new Set(globalPreviousHours.map((entry) => entry.original_hours_id));
      const legacyApprovedRows = (approvedRows || [])
        .filter((entry) => !clubRoutedIds.has(entry.id) && !archivedIds.has(entry.id))
        .map((entry) => ({
          ...entry,
          approved_at: null,
          original_hours_id: entry.id,
        }));
      setPreviousHours([...globalPreviousHours, ...legacyApprovedRows]);
    } catch (error) {
      console.error('Error fetching previous hours:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPreviousHours();
  }, [user, refreshKey]);

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex rounded-full border px-2 py-1 text-xs font-medium";
    switch (status) {
      case 'approved':
        return `${baseClasses} border-emerald-200 bg-emerald-50 text-emerald-800`;
      case 'rejected':
        return `${baseClasses} border-rose-200 bg-rose-50 text-rose-700`;
      default:
        return `${baseClasses} border-[#E2C97E] bg-[#F9F1D8] text-[#6E591F]`;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Previous Hours</CardTitle>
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
        <CardTitle>Previous Hours</CardTitle>
      </CardHeader>
      <CardContent>
        {previousHours.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No processed hours yet.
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
                <TableHead>Admin Review</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {previousHours.map((entry) => (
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
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{entry.hours}</TableCell>
                  <TableCell>
                    <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${entry.is_school_hours ? 'border-[#E2C97E] bg-[#F9F1D8] text-[#5C4B1B]' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                      {entry.is_school_hours ? 'Yes' : 'No'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={getStatusBadge(entry.status)}>
                      {entry.status}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {entry.review_comment && (
                        <div className="text-gray-600 mb-1">
                          <strong>Comment:</strong> {entry.review_comment}
                        </div>
                      )}
                      {entry.admin_signature && (
                        <div className="text-gray-600">
                          <strong>Signed by:</strong> {entry.admin_signature}
                        </div>
                      )}
                      {entry.approved_at && (
                        <div className="text-gray-500 text-xs mt-1">
                          {new Date(entry.approved_at).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default PreviousHoursTable;
