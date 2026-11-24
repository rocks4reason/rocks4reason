-- Enable RLS on all public tables to fix security issues
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hours ENABLE ROW LEVEL SECURITY;  
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.previous_hours ENABLE ROW LEVEL SECURITY;