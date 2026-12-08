-- Saved posts / bookmarks. Rows are private to their owner and can only
-- reference posts the owner is currently allowed to view.
CREATE TABLE public.saved_posts (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX saved_posts_owner_created_idx ON public.saved_posts (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.saved_posts TO authenticated;
GRANT ALL ON public.saved_posts TO service_role;
ALTER TABLE public.saved_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read their saved posts"
  ON public.saved_posts FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users save viewable posts"
  ON public.saved_posts FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND NOT public.is_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND public.can_view_posts_of(p.user_id)
    )
  );

CREATE POLICY "Users unsave their posts"
  ON public.saved_posts FOR DELETE TO authenticated
  USING (user_id = auth.uid());
