CREATE TABLE public.post_reposts (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, post_id)
);
CREATE INDEX post_reposts_post_created_idx ON public.post_reposts (post_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.post_reposts TO authenticated;
ALTER TABLE public.post_reposts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Reposts visible with source post" ON public.post_reposts
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id));
CREATE POLICY "Users create their own reposts" ON public.post_reposts
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND NOT public.is_suspended(auth.uid())
    AND EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id <> auth.uid())
  );
CREATE POLICY "Users remove their own reposts" ON public.post_reposts
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());
