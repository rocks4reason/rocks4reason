import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Users, Lock, Check, X } from "lucide-react";

type Club = {
  id: string;
  name: string;
  description: string | null;
};

type Membership = {
  club_id: string;
  clubs: Club;
};

const ClubsSection = ({ onMembershipChanged }: { onMembershipChanged?: () => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [memberships, setMemberships] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [password, setPassword] = useState("");
  const [joining, setJoining] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchData = async () => {
    if (!user) return;

    try {
      // Fetch all clubs
      const { data: clubsData, error: clubsError } = await supabase
        .from("clubs_public")
        .select("id, name, description")
        .order("name");

      if (clubsError) throw clubsError;
      setClubs(clubsData || []);

      // Fetch user's memberships
      const { data: membershipData, error: membershipError } = await supabase
        .from("club_memberships")
        .select("club_id")
        .eq("user_id", user.id);

      if (membershipError) throw membershipError;
      setMemberships((membershipData || []).map((m) => m.club_id));
    } catch (error) {
      console.error("Error fetching clubs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleJoinClick = (club: Club) => {
    setSelectedClub(club);
    setPassword("");
    setDialogOpen(true);
  };

  const handleJoinClub = async () => {
    if (!selectedClub || !password.trim()) {
      toast({
        title: "Password Required",
        description: "Please enter the club password.",
        variant: "destructive",
      });
      return;
    }

    setJoining(true);

    try {
      const { data, error } = await supabase.rpc("join_club", {
        p_club_id: selectedClub.id,
        p_password: password.trim(),
      });

      if (error) throw error;

      if (data === true) {
        toast({
          title: "Success!",
          description: `You've joined ${selectedClub.name}!`,
        });
        setMemberships((prev) => [...prev, selectedClub.id]);
        onMembershipChanged?.();
        setDialogOpen(false);
      } else {
        toast({
          title: "Incorrect Password",
          description: "The password you entered is incorrect. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error joining club:", error);
      toast({
        title: "Error",
        description: "Failed to join club. Please try again.",
        variant: "destructive",
      });
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveClub = async (clubId: string) => {
    try {
      const { error } = await supabase
        .from("club_memberships")
        .delete()
        .eq("user_id", user?.id)
        .eq("club_id", clubId);

      if (error) throw error;

      setMemberships((prev) => prev.filter((id) => id !== clubId));
      onMembershipChanged?.();
      toast({
        title: "Left Club",
        description: "You have left the club.",
      });
    } catch (error) {
      console.error("Error leaving club:", error);
      toast({
        title: "Error",
        description: "Failed to leave club. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <Card className="border-[#E6E2D8] bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-card-foreground">
            <Users className="h-5 w-5" />
            My Clubs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-muted-foreground">Loading clubs...</div>
        </CardContent>
      </Card>
    );
  }

  if (clubs.length === 0) {
    return (
      <Card className="border-[#E6E2D8] bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-card-foreground">
            <Users className="h-5 w-5" />
            My Clubs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4 text-muted-foreground">
            No clubs available yet. Check back later!
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-[#E6E2D8] bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-card-foreground">
            <Users className="h-5 w-5" />
            My Clubs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {clubs.map((club) => {
              const isMember = memberships.includes(club.id);
              return (
                <div
                  key={club.id}
                  className={`flex min-h-44 flex-col justify-between rounded-xl border p-4 ${
                    isMember
                      ? "border-[#18452B]/20 bg-[#18452B]/[0.03]"
                      : "border-[#E6E2D8] bg-white hover:border-[#DFBE5B]"
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-semibold text-card-foreground">{club.name}</h3>
                    {isMember && (
                      <Badge variant="default" className="border border-[#18452B] bg-[#18452B] text-white">
                        <Check className="h-3 w-3 mr-1" />
                        Joined
                      </Badge>
                    )}
                  </div>
                  {club.description && (
                    <p className="text-sm text-muted-foreground mb-3">{club.description}</p>
                  )}
                  {isMember ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleLeaveClub(club.id)}
                      className="w-full border-[#E2C97E] bg-[#F9F1D8]/60 text-[#423613] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Leave Club
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleJoinClick(club)}
                      className="mt-auto w-full bg-[#18452B] text-white hover:bg-[#1E5636]"
                    >
                      <Lock className="h-4 w-4 mr-1" />
                      Join Club
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-card">
          <DialogHeader>
            <DialogTitle className="text-card-foreground">Join {selectedClub?.name}</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Enter the club password to join. Ask your club leader for the password.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Input
              type="password"
              placeholder="Enter club password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJoinClub()}
              className="bg-background"
            />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleJoinClub} disabled={joining}>
                {joining ? "Joining..." : "Join Club"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ClubsSection;
