import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

type Opportunity = {
  id: string;
  title: string;
  description: string;
  category: string | null;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string | null;
};

const AdminOpportunityForm = () => {
  const [formData, setFormData] = useState({
    title: "", description: "", category: "", location: "", signup_link: "",
    start_date: "", end_date: "", people_needed: "", volunteer_type: "", tags: "",
  });
  const [loading, setLoading] = useState(false);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetchOpportunities();
  }, []);

  const fetchOpportunities = async () => {
    try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('id, title, description, category, location, start_date, end_date, created_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setOpportunities(data || []);
    } catch (error) {
      console.error("Error loading opportunities:", error);
      toast.error(error instanceof Error ? `Failed to load opportunities: ${error.message}` : "Failed to load opportunities.");
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.description) {
      toast.error("Title and description are required");
      return;
    }
    setLoading(true);
    try {
      const tagsArray = formData.tags ? formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0) : [];
      const { error } = await supabase.from('opportunities').insert({
        title: formData.title, description: formData.description,
        category: formData.category || null, location: formData.location || null,
        signup_link: formData.signup_link || null, start_date: formData.start_date || null,
        end_date: formData.end_date || null, people_needed: formData.people_needed ? parseInt(formData.people_needed) : null,
        volunteer_type: formData.volunteer_type || null, tags: tagsArray.length > 0 ? tagsArray : null,
      });
      if (error) { toast.error("Failed to create opportunity: " + error.message); }
      else {
        toast.success("Opportunity created successfully!");
        setFormData({ title: "", description: "", category: "", location: "", signup_link: "", start_date: "", end_date: "", people_needed: "", volunteer_type: "", tags: "" });
        fetchOpportunities();
      }
    } catch (error) {
      console.error("Error creating opportunity:", error);
      toast.error(error instanceof Error ? `Failed to create opportunity: ${error.message}` : "Failed to create opportunity.");
    }
    finally { setLoading(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this opportunity?')) return;
    setDeleting(id);
    try {
      const { error } = await supabase.from('opportunities').delete().eq('id', id);
      if (error) throw error;
      toast.success("Opportunity deleted.");
      fetchOpportunities();
    } catch (error) {
      console.error("Error deleting opportunity:", error);
      toast.error(error instanceof Error ? `Failed to delete opportunity: ${error.message}` : "Failed to delete opportunity.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-[#E6E2D8] bg-white shadow-sm">
        <CardHeader>
          <CardTitle>Create New Opportunity</CardTitle>
          <CardDescription>
            Add an opportunity shared with students and admins across all clubs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="title">Title *</Label>
                <Input id="title" value={formData.title} onChange={(e) => handleChange("title", e.target.value)} placeholder="Opportunity title" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={formData.category} onValueChange={(value) => handleChange("category", value)}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="community-service">Community Service</SelectItem>
                    <SelectItem value="education">Education</SelectItem>
                    <SelectItem value="environment">Environment</SelectItem>
                    <SelectItem value="healthcare">Healthcare</SelectItem>
                    <SelectItem value="animals">Animals</SelectItem>
                    <SelectItem value="arts-culture">Arts & Culture</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea id="description" value={formData.description} onChange={(e) => handleChange("description", e.target.value)} placeholder="Describe the volunteer opportunity" rows={4} required />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" value={formData.location} onChange={(e) => handleChange("location", e.target.value)} placeholder="Location" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="volunteer_type">Volunteer Type</Label>
                <Select value={formData.volunteer_type} onValueChange={(value) => handleChange("volunteer_type", value)}>
                  <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="one-time">One-time</SelectItem>
                    <SelectItem value="recurring">Recurring</SelectItem>
                    <SelectItem value="ongoing">Ongoing</SelectItem>
                    <SelectItem value="event">Event</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="start_date">Start Date</Label>
                <Input id="start_date" type="date" value={formData.start_date} onChange={(e) => handleChange("start_date", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_date">End Date</Label>
                <Input id="end_date" type="date" value={formData.end_date} onChange={(e) => handleChange("end_date", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="people_needed">People Needed</Label>
                <Input id="people_needed" type="number" value={formData.people_needed} onChange={(e) => handleChange("people_needed", e.target.value)} placeholder="Number of volunteers" min="1" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup_link">Signup Link</Label>
              <Input id="signup_link" type="url" value={formData.signup_link} onChange={(e) => handleChange("signup_link", e.target.value)} placeholder="https://example.com/signup" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input id="tags" value={formData.tags} onChange={(e) => handleChange("tags", e.target.value)} placeholder="education, community, youth" />
            </div>
            <Button type="submit" disabled={loading} className="w-full bg-[#18452B] text-white hover:bg-[#1E5636] disabled:bg-slate-200 disabled:text-slate-500">
              {loading ? "Creating..." : "Create Opportunity"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Existing Opportunities ({opportunities.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {opportunities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No opportunities yet.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {opportunities.map(opp => (
                  <TableRow key={opp.id}>
                    <TableCell className="font-medium">{opp.title}</TableCell>
                    <TableCell>{opp.category || '-'}</TableCell>
                    <TableCell>{opp.location || '-'}</TableCell>
                    <TableCell className="text-sm">
                      {opp.start_date ? new Date(opp.start_date).toLocaleDateString() : '-'}
                      {opp.end_date ? ` – ${new Date(opp.end_date).toLocaleDateString()}` : ''}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(opp.id)}
                        disabled={deleting === opp.id}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        {deleting === opp.id ? "Deleting..." : "Delete"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminOpportunityForm;
