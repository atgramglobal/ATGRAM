CREATE TABLE public.profile_featured_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  position smallint NOT NULL DEFAULT 0 CHECK (position BETWEEN 0 AND 2),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_featured_posts_user_post_unique UNIQUE (user_id, post_id)
);

CREATE INDEX profile_featured_posts_user_position_idx
  ON public.profile_featured_posts (user_id, position, created_at);

CREATE OR REPLACE FUNCTION public.enforce_profile_featured_post_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM public.profile_featured_posts WHERE user_id = NEW.user_id) >= 3 THEN
    RAISE EXCEPTION 'A profile can feature at most three posts.'
      USING ERRCODE = '23514';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.posts
    WHERE id = NEW.post_id AND user_id = NEW.user_id
  ) THEN
    RAISE EXCEPTION 'Only your own posts can be featured.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER profile_featured_posts_limit
BEFORE INSERT ON public.profile_featured_posts
FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_featured_post_limit();

GRANT SELECT, INSERT, DELETE ON public.profile_featured_posts TO authenticated;
ALTER TABLE public.profile_featured_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "featured posts visible to signed-in users"
ON public.profile_featured_posts
FOR SELECT TO authenticated
USING (true);

CREATE POLICY "profile owners feature their own posts"
ON public.profile_featured_posts
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "profile owners unfeature their own posts"
ON public.profile_featured_posts
FOR DELETE TO authenticated
USING (user_id = auth.uid());
