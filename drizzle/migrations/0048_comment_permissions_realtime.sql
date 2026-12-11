-- Repair comment permissions and realtime delivery for the comments UI.
-- Safe to re-run on projects where the earlier comment migration was applied.

GRANT SELECT, INSERT, UPDATE, DELETE ON public.comments TO authenticated;

-- The composer supports up to 5,000 characters; align the database constraint.
ALTER TABLE public.comments DROP CONSTRAINT IF EXISTS comments_body_check;
ALTER TABLE public.comments
  ADD CONSTRAINT comments_body_check CHECK (char_length(body) BETWEEN 1 AND 5000);

-- Ensure the update policy exists for editing and soft deletion.
DROP POLICY IF EXISTS "Authors and post owners soft-delete comments" ON public.comments;
CREATE POLICY "Authors and post owners soft-delete comments"
  ON public.comments FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid())
  )
  WITH CHECK (
    user_id = (SELECT c.user_id FROM public.comments c WHERE c.id = comments.id)
  );

-- Realtime is used to refresh open comment panels on new comments and likes.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'comments'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'comment_likes'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.comment_likes;
    END IF;
  END IF;
END $$;
