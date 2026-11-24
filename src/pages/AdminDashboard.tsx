
import { useState } from "react";
import AdminHoursTable from "@/components/AdminHoursTable";
import AdminPreviousHoursTable from "@/components/AdminPreviousHoursTable";
import AdminOpportunityForm from "@/components/AdminOpportunityForm";
import AdminStudentSummary from "@/components/AdminStudentSummary";
import AdminExportHours from "@/components/AdminExportHours";
import AdminSubmitHours from "@/components/AdminSubmitHours";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const AdminDashboard = () => {
  const [pendingCount, setPendingCount] = useState(0);

  return (
  <div className="container mb-16 min-h-[75vh] px-4 py-6 md:py-12 lg:mb-0">
    <h1 className="mb-6 text-2xl font-bold tracking-tight text-slate-900 md:mb-8 md:text-3xl">Admin Dashboard</h1>
    
    <Tabs defaultValue="pending" className="w-full">
      <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl bg-[#EFECE4] p-1.5 md:grid-cols-3 lg:grid-cols-6">
        <TabsTrigger value="pending" className="gap-1.5 text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm md:text-sm">
          Pending Hours
          {pendingCount > 0 && <span className="rounded-full bg-[#F9F1D8] px-1.5 py-0.5 font-mono text-[10px] text-[#6E591F]">{pendingCount}</span>}
        </TabsTrigger>
        <TabsTrigger value="previous" className="text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm md:text-sm">Approved Hours</TabsTrigger>
        <TabsTrigger value="summary" className="text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm md:text-sm">Student Summary</TabsTrigger>
        <TabsTrigger value="submit" className="text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm md:text-sm">Submit for Student</TabsTrigger>
        <TabsTrigger value="export" className="text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm md:text-sm">Export CSV</TabsTrigger>
        <TabsTrigger value="opportunities" className="text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm md:text-sm">Opportunities</TabsTrigger>
      </TabsList>
      <TabsContent value="pending" className="mt-6">
        <AdminHoursTable onCountChange={setPendingCount} />
      </TabsContent>
      <TabsContent value="previous" className="mt-6">
        <AdminPreviousHoursTable />
      </TabsContent>
      <TabsContent value="summary" className="mt-6">
        <AdminStudentSummary />
      </TabsContent>
      <TabsContent value="submit" className="mt-6">
        <AdminSubmitHours />
      </TabsContent>
      <TabsContent value="export" className="mt-6">
        <AdminExportHours />
      </TabsContent>
      <TabsContent value="opportunities" className="mt-6">
        <AdminOpportunityForm />
      </TabsContent>
    </Tabs>
  </div>
  );
};

export default AdminDashboard;
