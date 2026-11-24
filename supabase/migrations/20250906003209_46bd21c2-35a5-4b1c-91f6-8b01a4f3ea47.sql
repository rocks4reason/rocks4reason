-- Add foreign key relationships for previous_hours table
ALTER TABLE public.previous_hours
ADD CONSTRAINT previous_hours_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

ALTER TABLE public.previous_hours
ADD CONSTRAINT previous_hours_approved_by_fkey 
FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL;