-- Story engagement: private view receipts and one reaction per viewer/story.
CREATE TABLE public.story_views (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, viewer_id)
);
CREATE INDEX story_views_viewer_idx ON public.story_views (viewer_id, viewed_at DESC);
GRANT SELECT, INSERT ON public.story_views TO authenticated;
GRANT ALL ON public.story_views TO service_role;
ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "story views visible to viewer or owner" ON public.story_views
  FOR SELECT TO authenticated USING (
    auth.uid() = viewer_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid())
  );
CREATE POLICY "story views own insert" ON public.story_views
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = viewer_id AND EXISTS (
      SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.expires_at > now()
        AND public.can_view_posts_of(s.user_id)
    )
  );

CREATE TABLE public.story_reactions (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (emoji IN ('❤️', '😂', '🔥', '👏', '😮', '😢')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.story_reactions TO authenticated;
GRANT ALL ON public.story_reactions TO service_role;
ALTER TABLE public.story_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "story reactions visible to viewer or owner" ON public.story_reactions
  FOR SELECT TO authenticated USING (
    auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid())
  );
CREATE POLICY "story reactions own insert" ON public.story_reactions
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id AND EXISTS (
      SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.expires_at > now()
        AND public.can_view_posts_of(s.user_id)
    )
  );
CREATE POLICY "story reactions own delete" ON public.story_reactions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
