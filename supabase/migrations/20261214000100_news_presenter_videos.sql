-- Staff-managed ATFUN AI presenter bulletins. Video bytes stay in the private media bucket.
CREATE TABLE IF NOT EXISTS public.news_presenter_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  headline text NOT NULL CHECK (char_length(headline) BETWEEN 5 AND 220),
  presenter text NOT NULL CHECK (presenter IN ('cora', 'sawyer')),
  storage_path text NOT NULL UNIQUE,
  source_url text,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.news_presenter_videos ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_presenter_videos TO authenticated;
GRANT ALL ON public.news_presenter_videos TO service_role;

DROP POLICY IF EXISTS "published presenter videos read" ON public.news_presenter_videos;
CREATE POLICY "published presenter videos read"
  ON public.news_presenter_videos FOR SELECT TO authenticated
  USING (is_published OR public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "staff publish presenter videos" ON public.news_presenter_videos;
CREATE POLICY "staff publish presenter videos"
  ON public.news_presenter_videos FOR INSERT TO authenticated
  WITH CHECK (public.is_staff(auth.uid()) AND created_by = auth.uid());

DROP POLICY IF EXISTS "staff update presenter videos" ON public.news_presenter_videos;
CREATE POLICY "staff update presenter videos"
  ON public.news_presenter_videos FOR UPDATE TO authenticated
  USING (public.is_staff(auth.uid()))
  WITH CHECK (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "staff delete presenter videos" ON public.news_presenter_videos;
CREATE POLICY "staff delete presenter videos"
  ON public.news_presenter_videos FOR DELETE TO authenticated
  USING (public.is_staff(auth.uid()));

GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated;
