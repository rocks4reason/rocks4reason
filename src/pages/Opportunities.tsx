import { useCallback, useEffect, useState } from "react";
import { SearchX } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AdminOpportunityForm from "@/components/AdminOpportunityForm";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import OpportunityCard from "@/components/OpportunityCard";
import OpportunityFilters from "@/components/OpportunityFilters";

type Opportunity = {
  id: string;
  title: string;
  tags: string[];
  signup_link: string;
  location: string | null;
  description: string | null;
  category: string | null;
  start_date: string | null;
  end_date: string | null;
  people_needed: number | null;
  volunteer_type: string | null;
};

const initialFilters = {
  startDate: "",
  endDate: "",
  peopleNeeded: "",
  volunteerType: "",
  location: "",
};

const Opportunities = () => {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [filteredOpportunities, setFilteredOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filters, setFilters] = useState(initialFilters);
  const [managementOpen, setManagementOpen] = useState(false);
  const canManageOpportunities = Boolean(user?.isAdmin || user?.isClubAdmin);

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from("opportunities")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const availableOpportunities: Opportunity[] = (data || []).map((op) => ({
        id: op.id,
        title: op.title,
        tags: op.tags || [],
        signup_link: op.signup_link || "",
        location: op.location,
        description: op.description,
        category: op.category,
        start_date: op.start_date,
        end_date: op.end_date,
        people_needed: op.people_needed,
        volunteer_type: op.volunteer_type,
      }));

      setOpportunities(availableOpportunities);
      setFilteredOpportunities(availableOpportunities);
    } catch (error) {
      console.error("Error fetching opportunities:", error);
      setLoadError(error instanceof Error ? error.message : "Please try again.");
      setOpportunities([]);
      setFilteredOpportunities([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOpportunities();
  }, [fetchOpportunities]);

  useEffect(() => {
    let filtered = opportunities;

    if (filters.startDate) {
      filtered = filtered.filter((op) =>
        !op.start_date || new Date(op.start_date) >= new Date(filters.startDate)
      );
    }
    if (filters.endDate) {
      filtered = filtered.filter((op) =>
        !op.end_date || new Date(op.end_date) <= new Date(filters.endDate)
      );
    }
    if (filters.peopleNeeded) {
      const needsNumber = parseInt(filters.peopleNeeded, 10);
      filtered = filtered.filter((op) =>
        !op.people_needed || op.people_needed >= needsNumber
      );
    }
    if (filters.volunteerType) {
      const search = filters.volunteerType.toLowerCase();
      filtered = filtered.filter((op) =>
        op.volunteer_type?.toLowerCase().includes(search) ||
        op.category?.toLowerCase().includes(search) ||
        op.tags.some((tag) => tag.toLowerCase().includes(search))
      );
    }
    if (filters.location) {
      const search = filters.location.toLowerCase();
      filtered = filtered.filter((op) => op.location?.toLowerCase().includes(search));
    }

    setFilteredOpportunities(filtered);
  }, [filters, opportunities]);

  const handleClearFilters = () => setFilters(initialFilters);

  return (
    <main className="min-h-screen bg-[#FAF9F5] py-8 sm:py-12">
      <div className="container mx-auto px-4">
        <header className="overflow-hidden rounded-3xl bg-[#18452B] px-6 py-8 text-white shadow-md sm:px-9 sm:py-10">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E8D58E]">Make an impact</p>
              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                Volunteer opportunities
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/85 sm:text-base">
                Find a service opportunity that fits your interests, schedule, and community.
              </p>
            </div>
            <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 sm:min-w-40">
              <p className="text-sm font-medium text-white/80">Available opportunities</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">
                {loading ? "—" : opportunities.length.toLocaleString()}
              </p>
            </div>
          </div>
        </header>

        {canManageOpportunities && (
          <section className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7DE] bg-white p-4 shadow-sm">
              <div>
                <h2 className="font-semibold text-slate-900">Opportunity administration</h2>
                <p className="mt-1 text-sm text-slate-600">Admins can add or remove shared opportunities.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                aria-expanded={managementOpen}
                onClick={() => setManagementOpen((open) => !open)}
              >
                {managementOpen ? "Close management" : "Manage opportunities"}
              </Button>
            </div>
            {managementOpen && (
              <div className="mt-5">
                <AdminOpportunityForm />
              </div>
            )}
          </section>
        )}

        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
          <aside>
            <OpportunityFilters
              filters={filters}
              onFilterChange={setFilters}
              onClearFilters={handleClearFilters}
            />
          </aside>

          <section className="min-w-0">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Explore opportunities</h2>
                <p className="mt-1 text-sm text-slate-600">Review the details, then use the signup link to get involved.</p>
              </div>
              {!loading && !loadError && (
                <Badge variant="outline" className="border-[#DCE7DE] bg-white px-3 py-1.5 text-slate-700">
                  Showing {filteredOpportunities.length} of {opportunities.length}
                </Badge>
              )}
            </div>

            {loading ? (
              <div className="rounded-2xl border border-[#E6E2D8] bg-white py-16 text-center text-sm text-slate-600">
                Loading opportunities...
              </div>
            ) : loadError ? (
              <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
                <p className="font-semibold text-slate-900">Opportunities couldn’t be loaded</p>
                <p className="mt-2 text-sm text-slate-600">{loadError}</p>
                <Button type="button" onClick={fetchOpportunities} className="mt-5 bg-[#18452B] text-white hover:bg-[#1E5636]">
                  Try again
                </Button>
              </div>
            ) : filteredOpportunities.length > 0 ? (
              <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                {filteredOpportunities.map((opportunity) => (
                  <OpportunityCard op={opportunity} key={opportunity.id} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#D6D8CF] bg-white px-6 py-14 text-center">
                <SearchX className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {opportunities.length === 0 ? "No opportunities available yet" : "No matching opportunities"}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                  {opportunities.length === 0
                    ? "Check back soon for new ways to serve your community."
                    : "Try changing your filters to see more opportunities."}
                </p>
                {opportunities.length > 0 && (
                  <Button type="button" variant="outline" onClick={handleClearFilters} className="mt-5">
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default Opportunities;
