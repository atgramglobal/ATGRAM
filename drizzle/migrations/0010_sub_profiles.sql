CREATE TABLE public.sub_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_.]{3,30}$'),
  display_name text CHECK (char_length(display_name) <= 60),
  bio text CHECK (char_length(bio) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sub_profiles TO authenticated;
GRANT ALL ON public.sub_profiles TO service_role;
ALTER TABLE public.sub_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sub profiles readable" ON public.sub_profiles FOR SELECT TO authenticated USING (public.can_view_posts_of(owner_id));
CREATE POLICY "sub profiles own insert" ON public.sub_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "sub profiles own update" ON public.sub_profiles FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "sub profiles own delete" ON public.sub_profiles FOR DELETE TO authenticated USING (auth.uid() = owner_id);

CREATE OR REPLACE FUNCTION public.limit_sub_profiles() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM public.sub_profiles WHERE owner_id = NEW.owner_id) >= 4 THEN
    RAISE EXCEPTION 'You can have up to 4 extra profiles';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = NEW.username) THEN
    RAISE EXCEPTION 'That username is taken';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER sub_profiles_limit BEFORE INSERT ON public.sub_profiles FOR EACH ROW EXECUTE FUNCTION public.limit_sub_profiles();

ALTER TABLE public.posts ADD COLUMN sub_profile_id uuid REFERENCES public.sub_profiles(id) ON DELETE SET NULL;
CREATE OR REPLACE FUNCTION public.check_post_sub_profile() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.sub_profile_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.sub_profiles WHERE id = NEW.sub_profile_id AND owner_id = NEW.user_id) THEN
    RAISE EXCEPTION 'That profile is not yours';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER posts_sub_profile_check BEFORE INSERT OR UPDATE OF sub_profile_id ON public.posts FOR EACH ROW EXECUTE FUNCTION public.check_post_sub_profile();