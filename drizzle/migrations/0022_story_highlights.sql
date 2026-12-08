-- Persistent profile Story Highlights survive the original 24-hour Story expiry.
CREATE TABLE public.story_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 30),
  media_path text NOT NULL CHECK (media_path LIKE user_id::text || '/highlights/%'),
  media_type text NOT NULL CHECK (media_type IN ('image','video')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX story_highlights_profile_idx ON public.story_highlights (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.story_highlights TO authenticated;
GRANT ALL ON public.story_highlights TO service_role;
ALTER TABLE public.story_highlights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Highlights follow profile visibility"
  ON public.story_highlights FOR SELECT TO authenticated
  USING (public.can_view_posts_of(user_id));
CREATE POLICY "Users create their own highlights"
  ON public.story_highlights FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Users delete their own highlights"
  ON public.story_highlights FOR DELETE TO authenticated
  USING (user_id = auth.uid());
