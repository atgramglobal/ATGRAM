ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION public.protect_profile_verification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_verified IS DISTINCT FROM OLD.is_verified
     AND auth.uid() IS NOT NULL AND NOT public.is_staff(auth.uid()) THEN
    NEW.is_verified := OLD.is_verified;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_profile_verification ON public.profiles;
CREATE TRIGGER protect_profile_verification BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_verification();
UPDATE public.profiles SET is_verified = true WHERE id IN ('616d6da3-b8d5-4a92-9ad9-766d9ed3999b','b0240f57-ed4c-461b-87aa-2f13304d9b01');