-- ATFUN Stories: private media references, 24-hour expiry, and profile visibility enforcement.
CREATE TABLE public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_path text NOT NULL CHECK (char_length(media_path) BETWEEN 1 AND 500),
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  caption text CHECK (caption IS NULL OR char_length(caption) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  CHECK (expires_at > created_at AND expires_at <= created_at + interval '24 hours 5 minutes')
);
CREATE INDEX stories_active_user_created_idx ON public.stories (user_id, created_at DESC) WHERE expires_at > now();
GRANT SELECT, INSERT, DELETE ON public.stories TO authenticated;
GRANT ALL ON public.stories TO service_role;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "stories visible by profile access" ON public.stories
  FOR SELECT TO authenticated
  USING (expires_at > now() AND public.can_view_posts_of(user_id));
CREATE POLICY "stories own insert" ON public.stories
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_suspended(auth.uid())
    AND media_path LIKE auth.uid()::text || '/stories/%');
CREATE POLICY "stories own delete" ON public.stories
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
