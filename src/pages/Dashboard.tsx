import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { fetchClubApprovalReferences } from "@/lib/clubHours";
import HoursForm from "@/components/HoursForm";
import HoursTable from "@/components/HoursTable";
import PreviousHoursTable from "@/components/PreviousHoursTable";
import ClubHoursStatus from "@/components/ClubHoursStatus";
import ClubsSection from "@/components/ClubsSection";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
type HoursEntry = {
  id: string;
  date: string;
  hours: number;
  custom_title: string | null;
  description: string | null;
  status: string | null;
  proof_url: string | null;
  submitted_at: string | null;
  review_comment: string | null;
  is_school_hours: boolean;
};

const Dashboard = () => {
  const { user } = useAuth();
  const [pendingHours, setPendingHours] = useState<HoursEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [hoursRefreshKey, setHoursRefreshKey] = useState(0);
  const [clubsRefreshKey, setClubsRefreshKey] = useState(0);
  const [clubRoutedHourIds, setClubRoutedHourIds] = useState<string[]>([]);
  const [clubReviewedHourIds, setClubReviewedHourIds] = useState<string[]>([]);

  const fetchUserData = async () => {
    if (!user) {
      setPendingHours([]);
      setClubRoutedHourIds([]);
      setClubReviewedHourIds([]);
      setLoading(false);
      return;
    }

    try {
      console.log('Fetching user data for dashboard...');
      
      // Fetch current hours for this user (status = pending, null, or rejected)
      const { data: pendingData, error: pendingError } = await supabase
        .from('hours')
        .select('*')
        .eq('user_id', user.id)
        .or('status.eq.pending,status.eq.rejected,status.is.null')
        .order('submitted_at', { ascending: false });

      if (pendingError) {
        console.error('Error fetching pending hours:', pendingError);
        throw pendingError;
      }

      console.log('Fetched pending hours for user:', pendingData);
      setPendingHours(pendingData || []);
      
      const clubApprovalData = await fetchClubApprovalReferences(user.id);

      const clubRoutedHourIds = new Set((clubApprovalData || []).map((approval) => approval.hours_id));
      setClubRoutedHourIds(Array.from(clubRoutedHourIds));
      setClubReviewedHourIds(
        [...new Set((clubApprovalData || [])
          .filter((approval) => approval.status !== "pending")
          .map((approval) => approval.hours_id))]
      );
      
    } catch (error) {
      console.error('Error in fetchUserData:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();

    if (!user) return;
    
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

  const handleHoursSubmitted = async () => {
    setHoursRefreshKey((key) => key + 1);
    await fetchUserData();
  };

  return (
    <div className="min-h-screen py-6 md:py-12 pb-20 lg:pb-12 bg-background">
      <div className="container mx-auto px-4">
        <h1 className="mb-6 text-3xl font-bold tracking-tight text-slate-900">
          Dashboard
        </h1>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          <div>
          <Tabs defaultValue="current" className="w-full">
            <TabsList className="grid h-auto w-full grid-cols-2 rounded-lg bg-[#EFECE4] p-1">
              <TabsTrigger value="current" className="rounded-md py-2.5 text-sm data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm">Current Hours</TabsTrigger>
              <TabsTrigger value="previous" className="rounded-md py-2.5 text-sm data-[state=active]:bg-white data-[state=active]:text-slate-900 data-[state=active]:shadow-sm">Previous Hours</TabsTrigger>
            </TabsList>
            <TabsContent value="current" className="mt-6">
              <HoursTable
                hours={pendingHours}
                loading={loading}
                onHoursChanged={handleHoursSubmitted}
                clubRoutedHourIds={clubRoutedHourIds}
                clubReviewedHourIds={clubReviewedHourIds}
              />
            </TabsContent>
            <TabsContent value="previous" className="mt-6">
              <PreviousHoursTable refreshKey={hoursRefreshKey} />
            </TabsContent>
          </Tabs>
          </div>
          <div>
            <HoursForm onHoursSubmitted={handleHoursSubmitted} clubsRefreshKey={clubsRefreshKey} />
          </div>
        </div>

        <div className="mt-8">
          <ClubHoursStatus refreshKey={hoursRefreshKey} />
        </div>
        
        {/* Clubs Section */}
        <div className="mt-8">
          <ClubsSection onMembershipChanged={() => setClubsRefreshKey((key) => key + 1)} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
