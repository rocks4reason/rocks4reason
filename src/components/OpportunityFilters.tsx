import { CalendarDays, Filter, MapPin, RotateCcw, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type OpportunityFiltersValue = {
  startDate: string;
  endDate: string;
  peopleNeeded: string;
  volunteerType: string;
  location: string;
};

type FilterProps = {
  filters: OpportunityFiltersValue;
  onFilterChange: (filters: OpportunityFiltersValue) => void;
  onClearFilters: () => void;
};

const OpportunityFilters = ({ filters, onFilterChange, onClearFilters }: FilterProps) => {
  const handleInputChange = (field: keyof OpportunityFiltersValue, value: string) => {
    onFilterChange({ ...filters, [field]: value });
  };

  return (
    <Card className="border-[#E2E0D7] bg-white shadow-sm">
      <CardHeader className="border-b border-[#E8E7E1] bg-[#FAFBF8] pb-4">
        <CardTitle className="flex items-center gap-2 text-lg text-slate-900">
          <Filter className="h-4 w-4 text-[#31563C]" aria-hidden="true" />
          Refine results
        </CardTitle>
        <CardDescription>Filter by timing, location, and the kind of help needed.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-4">
        <div className="space-y-2">
          <label htmlFor="opportunity-start-date" className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <CalendarDays className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Start date
          </label>
          <Input
            id="opportunity-start-date"
            type="date"
            className="h-10 bg-white"
            value={filters.startDate}
            onChange={(event) => handleInputChange("startDate", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="opportunity-end-date" className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <CalendarDays className="h-4 w-4 text-slate-500" aria-hidden="true" />
            End date
          </label>
          <Input
            id="opportunity-end-date"
            type="date"
            className="h-10 bg-white"
            value={filters.endDate}
            onChange={(event) => handleInputChange("endDate", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="opportunity-people-needed" className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Users className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Volunteers needed
          </label>
          <Input
            id="opportunity-people-needed"
            type="number"
            className="h-10 bg-white"
            min="1"
            placeholder="Any number"
            value={filters.peopleNeeded}
            onChange={(event) => handleInputChange("peopleNeeded", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="opportunity-type" className="block text-sm font-semibold text-slate-700">
            Category or type
          </label>
          <Input
            id="opportunity-type"
            placeholder="e.g., Community, Animals"
            className="h-10 bg-white"
            value={filters.volunteerType}
            onChange={(event) => handleInputChange("volunteerType", event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="opportunity-location" className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <MapPin className="h-4 w-4 text-slate-500" aria-hidden="true" />
            Location
          </label>
          <Input
            id="opportunity-location"
            placeholder="City, state, or address"
            className="h-10 bg-white"
            value={filters.location}
            onChange={(event) => handleInputChange("location", event.target.value)}
          />
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onClearFilters}
          className="mt-1 w-full border-[#C9CEC5] text-slate-700 hover:bg-[#F5F8F5]"
        >
          <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
          Clear filters
        </Button>
      </CardContent>
    </Card>
  );
};

export default OpportunityFilters;
