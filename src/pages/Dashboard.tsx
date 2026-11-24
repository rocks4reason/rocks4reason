import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import HoursForm from "@/components/HoursForm";
import HoursTable from "@/components/HoursTable";
import PreviousHoursTable from "@/components/PreviousHoursTable";
import ClubsSection from "@/components/ClubsSection";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Award, CheckCircle2, Clock3 } from "lucide-react";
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

const Dashboard = () => {
  const { user } = useAuth();
  const [pendingHours, setPendingHours] = useState<HoursEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalApprovedHours, setTotalApprovedHours] = useState(0);
  const [totalSchoolHours, setTotalSchoolHours] = useState(0);

  const fetchUserData = async () => {
    if (!user) return;

    try {
      console.log('Fetching user data for dashboard...');
      
      // Fetch current hours for this user (status = pending, null, or rejected)
      const { data: pendingData, error: pendingError } = await supabase
        .from('hours')
        .select('*')
        .eq('user_id', user.id)
        .in('status', ['pending', 'rejected', null])
        .order('submitted_at', { ascending: false });

      if (pendingError) {
        console.error('Error fetching pending hours:', pendingError);
        throw pendingError;
      }

      console.log('Fetched pending hours for user:', pendingData);
      setPendingHours(pendingData || []);
      
      // Fetch approved hours total from previous_hours table
      const { data: approvedData, error: approvedError } = await supabase
        .from('previous_hours')
        .select('hours, is_school_hours')
        .eq('user_id', user.id)
        .eq('status', 'approved');

      if (approvedError) {
        console.error('Error fetching approved hours:', approvedError);
        throw approvedError;
      }

      const totalApproved = (approvedData || []).reduce((total, entry) => total + entry.hours, 0);
      const schoolTotal = (approvedData || []).reduce((total, entry) => total + (entry.is_school_hours ? entry.hours : 0), 0);
      setTotalApprovedHours(totalApproved);
      setTotalSchoolHours(schoolTotal);
      
    } catch (error) {
      console.error('Error in fetchUserData:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
    
    // Real-time subscription for hours table changes (for this user's pending hours)
    const hoursSubscription = supabase
      .channel(`user-hours-${user?.id}`)
      .on('postgres_changes', 
        { 
          event: '*', 
          schema: 'public', 
          table: 'hours',
          filter: `user_id=eq.${user?.id}`
        }, 
        (payload) => {
          console.log('User: Hours table changed:', payload);
          fetchUserData();
        }
      )
      .subscribe();

    // Real-time subscription for previous_hours table changes (to update approved total)
    const previousHoursSubscription = supabase
      .channel(`user-previous-hours-${user?.id}`)
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'previous_hours',
          filter: `user_id=eq.${user?.id}`
        }, 
        (payload) => {
          console.log('User: Previous hours added:', payload);
          fetchUserData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(hoursSubscription);
      supabase.removeChannel(previousHoursSubscription);
    };
  }, [user]);

  const handleHoursSubmitted = () => {
    fetchUserData();
  };

  return (
    <div className="min-h-screen py-6 md:py-12 pb-20 lg:pb-12 bg-background">
      <div className="container mx-auto px-4">
        <h1 className="mb-6 text-3xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Total Approved Hours</p>
              <span className="rounded-lg border border-emerald-100 bg-emerald-50 p-2 text-emerald-800"><CheckCircle2 className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 font-mono text-3xl font-bold tabular-nums text-slate-900">{totalApprovedHours}</p>
          </section>
          <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">School Hours</p>
              <span className="rounded-lg border border-[#E2C97E] bg-[#F9F1D8] p-2 text-[#6E591F]"><Award className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 font-mono text-3xl font-bold tabular-nums text-slate-900">{totalSchoolHours}</p>
          </section>
          <section className="rounded-xl border border-[#E6E2D8] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Pending / Submitted</p>
              <span className="rounded-lg border border-[#E2C97E] bg-[#F9F1D8] p-2 text-[#6E591F]"><Clock3 className="h-5 w-5" /></span>
            </div>
            <p className="mt-4 font-mono text-3xl font-bold tabular-nums text-slate-900">{pendingHours.length}</p>
          </section>
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          <div>
          <Tabs defaultValue="current" className="w-full">
            <TabsList className="grid h-auto w-full grid-cols-2 rounded-lg bg-[#EFECE4] p-1">
              <TabsTrigger value="current" className="rounded-md py-2.5 text-sm data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm">Current Hours</TabsTrigger>
              <TabsTrigger value="previous" className="rounded-md py-2.5 text-sm data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm">Previous Hours</TabsTrigger>
            </TabsList>
            <TabsContent value="current" className="mt-6">
              <HoursTable hours={pendingHours} loading={loading} />
            </TabsContent>
            <TabsContent value="previous" className="mt-6">
              <PreviousHoursTable />
            </TabsContent>
          </Tabs>
          </div>
          <div>
            <HoursForm onHoursSubmitted={handleHoursSubmitted} />
          </div>
        </div>
        
        {/* Clubs Section */}
        <div className="mt-8">
          <ClubsSection />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
