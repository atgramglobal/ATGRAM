-- Allow members to report an individual comment without consuming their
-- one-report-per-post entry in public.reports.

CREATE TABLE public.comment_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  comment_id uuid NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'other'
    CHECK (category IN ('harassment','impersonation','spam','scam','abuse','copyright','privacy','inappropriate','other')),
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 500),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open','dismissed','actioned')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_by uuid REFERENCES public.profiles(id),
  resolved_at timestamptz,
  UNIQUE (reporter_id, comment_id)
);

GRANT SELECT, INSERT ON public.comment_reports TO authenticated;
GRANT ALL ON public.comment_reports TO service_role;
ALTER TABLE public.comment_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "comment reports own read"
  ON public.comment_reports FOR SELECT TO authenticated
  USING (auth.uid() = reporter_id);

CREATE POLICY "comment reports own insert"
  ON public.comment_reports FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "comment reports staff read"
  ON public.comment_reports FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));

CREATE POLICY "comment reports staff update"
  ON public.comment_reports FOR UPDATE TO authenticated
  USING (public.is_staff(auth.uid()))
  WITH CHECK (public.is_staff(auth.uid()));
