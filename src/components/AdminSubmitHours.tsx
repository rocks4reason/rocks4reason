import React, { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";

type Student = { id: string; full_name: string; email: string };

const AdminSubmitHours = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    studentId: '',
    date: new Date().toISOString().split('T')[0],
    hours: '',
    customTitle: '',
    description: '',
    isSchoolHours: false,
  });

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    const { data } = await supabase.from('users').select('id, full_name, email').order('full_name');
    setStudents(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !formData.studentId) return;

    setLoading(true);
    try {
      // Insert directly into previous_hours as approved since admin is submitting
      const { error } = await supabase.from('previous_hours').insert({
        original_hours_id: crypto.randomUUID(),
        user_id: formData.studentId,
        date: formData.date,
        hours: parseFloat(formData.hours),
        custom_title: formData.customTitle || null,
        description: formData.description || null,
        is_school_hours: formData.isSchoolHours,
        status: 'approved',
        approved_by: user.id,
        approved_at: new Date().toISOString(),
        admin_signature: 'Admin-submitted',
        submitted_at: new Date().toISOString(),
      });

      if (error) throw error;

      toast({ title: "Hours Added", description: "Hours submitted and auto-approved for the student." });
      setFormData({ studentId: '', date: new Date().toISOString().split('T')[0], hours: '', customTitle: '', description: '', isSchoolHours: false });
    } catch (error) {
      console.error('Error submitting hours for student:', error);
      toast({ title: "Error", description: "Failed to submit hours.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (!user?.isAdmin) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submit Hours for a Student</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Student</label>
            <Select value={formData.studentId} onValueChange={v => setFormData(p => ({ ...p, studentId: v }))}>
              <SelectTrigger><SelectValue placeholder="Select a student..." /></SelectTrigger>
              <SelectContent>
                {students.map(s => (
                  <SelectItem key={s.id} value={s.id}>{s.full_name} ({s.email})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Date</label>
              <Input type="date" value={formData.date} onChange={e => setFormData(p => ({ ...p, date: e.target.value }))} required />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Hours</label>
              <Input type="number" step="0.5" min="0" placeholder="2.5" value={formData.hours} onChange={e => setFormData(p => ({ ...p, hours: e.target.value }))} required />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Activity Title</label>
            <Input placeholder="e.g., Beach cleanup" value={formData.customTitle} onChange={e => setFormData(p => ({ ...p, customTitle: e.target.value }))} />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Input placeholder="Brief description" value={formData.description} onChange={e => setFormData(p => ({ ...p, description: e.target.value }))} />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox id="adminSchoolHours" checked={formData.isSchoolHours} onCheckedChange={c => setFormData(p => ({ ...p, isSchoolHours: c === true }))} />
            <label htmlFor="adminSchoolHours" className="text-sm font-medium">School Hours</label>
          </div>

          <Button type="submit" disabled={loading || !formData.studentId} className="w-full bg-[#18452B] text-white hover:bg-[#1E5636] disabled:bg-slate-200 disabled:text-slate-500">
            {loading ? "Submitting..." : "Submit & Auto-Approve Hours"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default AdminSubmitHours;
