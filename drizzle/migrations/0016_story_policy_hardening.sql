-- Tighten story creation timestamps and ensure restricted accounts cannot react.
DROP POLICY IF EXISTS "stories own insert" ON public.stories;
CREATE POLICY "stories own insert" ON public.stories
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT public.is_suspended(auth.uid())
    AND created_at <= now()
    AND expires_at > now()
    AND expires_at <= now() + interval '24 hours 5 minutes'
    AND media_path LIKE auth.uid()::text || '/stories/%'
  );

DROP POLICY IF EXISTS "story reactions own insert" ON public.story_reactions;
CREATE POLICY "story reactions own insert" ON public.story_reactions
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id
    AND NOT public.is_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.stories s
      WHERE s.id = story_id
        AND s.expires_at > now()
        AND public.can_view_posts_of(s.user_id)
    )
  );
