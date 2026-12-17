-- View Once posts appear in the normal feed, but each eligible viewer gets one open.
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS view_once boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.post_view_once_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opened_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, viewer_id)
);

CREATE INDEX IF NOT EXISTS post_view_once_views_viewer_idx
  ON public.post_view_once_views (viewer_id, opened_at DESC);

ALTER TABLE public.post_view_once_views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.post_view_once_views FROM anon, authenticated;
GRANT SELECT, INSERT ON public.post_view_once_views TO authenticated;

CREATE POLICY "Viewers can see their own one-time receipts"
  ON public.post_view_once_views FOR SELECT TO authenticated
  USING (viewer_id = (SELECT auth.uid()));

CREATE POLICY "Eligible viewers can consume a View Once post"
  ON public.post_view_once_views FOR INSERT TO authenticated
  WITH CHECK (
    viewer_id = (SELECT auth.uid())
    AND NOT public.is_suspended((SELECT auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.view_once = true
        AND p.user_id <> (SELECT auth.uid())
        AND private.can_view_post(p.id)
    )
  );
