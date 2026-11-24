
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Clock3 } from "lucide-react";

type HoursEntry = {
  id: string;
  date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  status: string | null;
  proof_url: string | null;
  submitted_at: string | null;
};

interface HoursTableProps {
  hours: HoursEntry[];
  loading: boolean;
}

const HoursTable = ({ hours, loading }: HoursTableProps) => {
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
              </TableRow>
            </TableHeader>
            <TableBody>
              {hours.filter(entry => entry.status === 'pending').map((entry) => (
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
                    <span className={`inline-flex rounded-full border px-2 py-1 text-xs font-medium ${(entry as any).is_school_hours ? 'border-[#E2C97E] bg-[#F9F1D8] text-[#5C4B1B]' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                      {(entry as any).is_school_hours ? 'Yes' : 'No'}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={getStatusBadge(entry.status)}>
                      {entry.status || 'pending'}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {entry.submitted_at ? new Date(entry.submitted_at).toLocaleDateString() : '-'}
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

export default HoursTable;
