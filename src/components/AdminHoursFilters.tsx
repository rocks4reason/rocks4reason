import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type Club = {
  id: string;
  name: string;
};

interface AdminHoursFiltersProps {
  filters: {
    studentName: string;
    dateFrom: string;
    dateTo: string;
    minHours: string;
    maxHours: string;
    status: string;
    clubId: string;
  };
  clubs?: Club[];
  hideStatus?: boolean;
  onFilterChange: (key: string, value: string) => void;
  onClearFilters: () => void;
}

const AdminHoursFilters = ({ filters, clubs = [], hideStatus = false, onFilterChange, onClearFilters }: AdminHoursFiltersProps) => {
  return (
    <Card className="mb-6 border-[#E6E2D8] bg-white shadow-sm">
      <CardContent className="p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Student Name</label>
            <Input
              className="h-9 text-sm"
              placeholder="Search by student name..."
              value={filters.studentName}
              onChange={(e) => onFilterChange('studentName', e.target.value)}
            />
          </div>
          
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Club</label>
            <Select value={filters.clubId} onValueChange={(value) => onFilterChange('clubId', value)}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="All clubs" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All clubs</SelectItem>
                {clubs.map((club) => (
                  <SelectItem key={club.id} value={club.id}>
                    {club.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Date From</label>
            <Input
              type="date"
              className="h-9 text-sm"
              value={filters.dateFrom}
              onChange={(e) => onFilterChange('dateFrom', e.target.value)}
            />
          </div>
          
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Date To</label>
            <Input
              type="date"
              className="h-9 text-sm"
              value={filters.dateTo}
              onChange={(e) => onFilterChange('dateTo', e.target.value)}
            />
          </div>
          
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Min Hours</label>
            <Input
              type="number"
              className="h-9 text-sm"
              placeholder="0"
              value={filters.minHours}
              onChange={(e) => onFilterChange('minHours', e.target.value)}
            />
          </div>
          
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Max Hours</label>
            <Input
              type="number"
              className="h-9 text-sm"
              placeholder="100"
              value={filters.maxHours}
              onChange={(e) => onFilterChange('maxHours', e.target.value)}
            />
          </div>
          
          {!hideStatus && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">Status</label>
              <Select value={filters.status} onValueChange={(value) => onFilterChange('status', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        
        <div className="mt-3 flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClearFilters} className="text-slate-600 hover:text-slate-900">
            Clear Filters
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminHoursFilters;