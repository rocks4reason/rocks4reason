-- Create a function to automatically move approved hours to previous_hours table
CREATE OR REPLACE FUNCTION public.handle_approved_hours()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only process if status changed to 'approved'
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    -- Insert into previous_hours table
    INSERT INTO public.previous_hours (
      original_hours_id,
      user_id,
      date,
      hours,
      custom_title,
      description,
      proof_url,
      opportunity_id,
      status,
      review_comment,
      submitted_at,
      approved_by,
      approved_at,
      admin_signature
    ) VALUES (
      NEW.id,
      NEW.user_id,
      NEW.date,
      NEW.hours,
      NEW.custom_title,
      NEW.description,
      NEW.proof_url,
      NEW.opportunity_id,
      'approved',
      NEW.review_comment,
      NEW.submitted_at,
      auth.uid(),
      now(),
      NEW.admin_signature
    );
    
    -- Delete from hours table
    DELETE FROM public.hours WHERE id = NEW.id;
    
    -- Return NULL to prevent the original update
    RETURN NULL;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for hours table
DROP TRIGGER IF EXISTS trigger_handle_approved_hours ON public.hours;
CREATE TRIGGER trigger_handle_approved_hours
  BEFORE UPDATE ON public.hours
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_approved_hours();

-- Add admin_signature column to hours table if it doesn't exist
ALTER TABLE public.hours ADD COLUMN IF NOT EXISTS admin_signature text;