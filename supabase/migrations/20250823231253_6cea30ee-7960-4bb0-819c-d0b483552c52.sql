-- Add opportunity_id column to previous_hours table to maintain the relationship
ALTER TABLE public.previous_hours 
ADD COLUMN opportunity_id uuid;