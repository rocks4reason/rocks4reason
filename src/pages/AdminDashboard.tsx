import AdminExportHours from "@/components/AdminExportHours";
import AdminOpportunityForm from "@/components/AdminOpportunityForm";
import AdminPreviousHoursTable from "@/components/AdminPreviousHoursTable";
import AdminStudentSummary from "@/components/AdminStudentSummary";
import AdminSubmitHours from "@/components/AdminSubmitHours";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ClubAdminDashboard from "@/pages/ClubAdminDashboard";
import { CalendarDays, CheckCircle2, ClipboardList, Download, UserRoundPlus, Users } from "lucide-react";

const AdminDashboard = () => {
  return (
    <main className="container min-h-[75vh] px-4 py-6 md:py-10">
      <div className="mb-7 rounded-2xl border border-[#DCE7DE] bg-gradient-to-br from-white via-white to-[#EDF4EE] p-5 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="outline" className="mb-3 border-[#C7D9CA] bg-white/80 text-[#18452B]">
              CLUB ADMINISTRATION
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Admin workspace</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Review service hours only for clubs assigned to your admin account, track decisions, and manage student support.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-xl border border-[#DCE7DE] bg-white/80 px-3 py-2 text-sm text-slate-600 sm:self-auto">
            <CheckCircle2 className="h-4 w-4 text-[#18452B]" aria-hidden="true" />
            Club-scoped access
          </div>
        </div>
      </div>

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-2 rounded-xl border border-[#E6E2D8] bg-white p-2 shadow-sm md:grid-cols-3 xl:grid-cols-6">
          <TabsTrigger value="pending" className="min-h-11 gap-2 rounded-lg border border-transparent px-2 text-xs sm:text-sm data-[state=active]:border-[#C7D9CA] data-[state=active]:bg-[#EDF4EE] data-[state=active]:text-[#18452B]">
            <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
            Pending review
          </TabsTrigger>
          <TabsTrigger value="approved" className="min-h-11 gap-2 rounded-lg border border-transparent px-2 text-xs sm:text-sm data-[state=active]:border-[#C7D9CA] data-[state=active]:bg-[#EDF4EE] data-[state=active]:text-[#18452B]">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            Approved history
          </TabsTrigger>
          <TabsTrigger value="summary" className="min-h-11 gap-2 rounded-lg border border-transparent px-2 text-xs sm:text-sm data-[state=active]:border-[#C7D9CA] data-[state=active]:bg-[#EDF4EE] data-[state=active]:text-[#18452B]">
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            Student summary
          </TabsTrigger>
          <TabsTrigger value="submit" className="min-h-11 gap-2 rounded-lg border border-transparent px-2 text-xs sm:text-sm data-[state=active]:border-[#C7D9CA] data-[state=active]:bg-[#EDF4EE] data-[state=active]:text-[#18452B]">
            <UserRoundPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            Submit for student
          </TabsTrigger>
          <TabsTrigger value="export" className="min-h-11 gap-2 rounded-lg border border-transparent px-2 text-xs sm:text-sm data-[state=active]:border-[#C7D9CA] data-[state=active]:bg-[#EDF4EE] data-[state=active]:text-[#18452B]">
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            Export hours
          </TabsTrigger>
          <TabsTrigger value="opportunities" className="min-h-11 gap-2 rounded-lg border border-transparent px-2 text-xs sm:text-sm data-[state=active]:border-[#C7D9CA] data-[state=active]:bg-[#EDF4EE] data-[state=active]:text-[#18452B]">
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
            Opportunities
          </TabsTrigger>
        </TabsList>
        <TabsContent value="pending" className="mt-5">
          <ClubAdminDashboard />
        </TabsContent>
        <TabsContent value="approved" className="mt-5">
          <AdminPreviousHoursTable />
        </TabsContent>
        <TabsContent value="summary" className="mt-5">
          <AdminStudentSummary />
        </TabsContent>
        <TabsContent value="submit" className="mt-5">
          <AdminSubmitHours />
        </TabsContent>
        <TabsContent value="export" className="mt-5">
          <AdminExportHours />
        </TabsContent>
        <TabsContent value="opportunities" className="mt-5">
          <AdminOpportunityForm />
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default AdminDashboard;
