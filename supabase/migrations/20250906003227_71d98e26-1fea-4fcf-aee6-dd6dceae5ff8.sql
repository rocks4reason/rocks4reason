-- Add missing foreign key relationship for user_id only
ALTER TABLE public.previous_hours
ADD CONSTRAINT previous_hours_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;