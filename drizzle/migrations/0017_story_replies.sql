-- Text replies attached to an active story, visible only to the sender and story owner.
CREATE TABLE public.story_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX story_replies_story_created_idx ON public.story_replies (story_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.story_replies TO authenticated;
GRANT ALL ON public.story_replies TO service_role;
ALTER TABLE public.story_replies ENABLE ROW LEVEL SECURITY;
CREATE POLICY "story replies private to sender and owner" ON public.story_replies
  FOR SELECT TO authenticated USING (
    auth.uid() = sender_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid())
  );
CREATE POLICY "story replies own insert" ON public.story_replies
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = sender_id
    AND NOT public.is_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_id AND s.expires_at > now()
        AND s.user_id <> auth.uid()
        AND public.can_view_posts_of(s.user_id)
    )
  );
CREATE POLICY "story replies sender delete" ON public.story_replies
  FOR DELETE TO authenticated USING (
    auth.uid() = sender_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid())
  );
