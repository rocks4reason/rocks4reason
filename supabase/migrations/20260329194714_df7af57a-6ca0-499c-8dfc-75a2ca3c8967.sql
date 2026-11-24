
-- Add is_school_hours column to hours table
ALTER TABLE public.hours ADD COLUMN is_school_hours boolean NOT NULL DEFAULT false;

-- Add is_school_hours column to previous_hours table
ALTER TABLE public.previous_hours ADD COLUMN is_school_hours boolean NOT NULL DEFAULT false;

-- Update the trigger function to copy is_school_hours
CREATE OR REPLACE FUNCTION public.handle_approved_hours()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS NULL OR OLD.status != 'approved') THEN
    INSERT INTO public.previous_hours (
      original_hours_id, user_id, date, hours, custom_title, description,
      proof_url, opportunity_id, status, review_comment, submitted_at,
      approved_by, approved_at, admin_signature, is_school_hours
    ) VALUES (
      NEW.id, NEW.user_id, NEW.date, NEW.hours, NEW.custom_title, NEW.description,
      NEW.proof_url, NEW.opportunity_id, 'approved', NEW.review_comment, NEW.submitted_at,
      auth.uid(), now(), NEW.admin_signature, NEW.is_school_hours
    );
    DELETE FROM public.hours WHERE id = NEW.id;
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$function$;
