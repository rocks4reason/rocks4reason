
import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { HelpCircle } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

const HoursForm = ({ onHoursSubmitted }: { onHoursSubmitted: () => void }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    hours: '',
    customTitle: '',
    description: '',
    proofUrl: '',
    isSchoolHours: false
  });

  const normalizeUrl = (url: string) => {
    if (!url) return url;
    const trimmed = url.trim();
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      return `https://${trimmed}`;
    }
    return trimmed;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      const { error } = await supabase
        .from('hours')
        .insert({
          user_id: user.id,
          date: formData.date,
          hours: parseFloat(formData.hours),
          custom_title: formData.customTitle || null,
          description: formData.description || null,
          proof_url: normalizeUrl(formData.proofUrl),
          is_school_hours: formData.isSchoolHours,
          status: 'pending',
          submitted_at: new Date().toISOString()
        });

      if (error) throw error;

      toast({
        title: "Hours submitted!",
        description: "Your volunteer hours have been submitted for review.",
      });

      setFormData({
        date: new Date().toISOString().split('T')[0],
        hours: '',
        customTitle: '',
        description: '',
        proofUrl: '',
        isSchoolHours: false
      });

      onHoursSubmitted();
    } catch (error) {
      console.error('Error submitting hours:', error);
      toast({
        title: "Error",
        description: "Failed to submit hours. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <TooltipProvider>
      <Card className="border-[#E6E2D8] bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-slate-900">Log New Hours</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="date" className="block text-sm font-medium mb-2">
                Date
              </label>
              <Input
                id="date"
                type="date"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="hours" className="block text-sm font-medium mb-2">
                Hours
              </label>
              <Input
                id="hours"
                type="number"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                step="0.5"
                min="0"
                placeholder="2.5"
                value={formData.hours}
                onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="customTitle" className="block text-sm font-medium mb-2">
                Activity Title
              </label>
              <Input
                id="customTitle"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                placeholder="e.g., Beach cleanup, Food bank volunteer"
                value={formData.customTitle}
                onChange={(e) => setFormData({ ...formData, customTitle: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium mb-2">
                Description
              </label>
              <Input
                id="description"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                placeholder="Brief description of your volunteer work"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <label htmlFor="proofUrl" className="block text-sm font-medium">
                  Proof URL
                </label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Upload to Google Drive and make it available to all, then input that URL here</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Input
                id="proofUrl"
                type="text"
                className="border-[#E6E2D8] bg-white text-slate-900 focus:border-[#18452B] focus:ring-2 focus:ring-[#18452B]/20"
                placeholder="Link to photo or documentation (e.g., drive.google.com/file/...)"
                value={formData.proofUrl}
                onChange={(e) => setFormData({ ...formData, proofUrl: e.target.value })}
                required
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="isSchoolHours"
                checked={formData.isSchoolHours}
                onCheckedChange={(checked) => setFormData({ ...formData, isSchoolHours: checked === true })}
              />
              <label htmlFor="isSchoolHours" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                School Hours (Westfield Washington Schools events only)
              </label>
            </div>

            <Button type="submit" disabled={loading} className="h-10 w-full bg-[#18452B] text-white hover:bg-[#1E5636] disabled:bg-slate-200 disabled:text-slate-500">
              {loading ? "Submitting..." : "Submit Hours"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
};

export default HoursForm;
