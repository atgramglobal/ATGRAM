-- Persistent comments for News Alerts cards.
CREATE TABLE IF NOT EXISTS public.news_alert_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  news_item_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS news_alert_comments_feed_idx
  ON public.news_alert_comments (news_item_id, created_at);

ALTER TABLE public.news_alert_comments ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.news_alert_comments TO authenticated;
GRANT ALL ON public.news_alert_comments TO service_role;

DROP POLICY IF EXISTS "News alert comments readable" ON public.news_alert_comments;
CREATE POLICY "News alert comments readable"
  ON public.news_alert_comments FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Users create own news alert comments" ON public.news_alert_comments;
CREATE POLICY "Users create own news alert comments"
  ON public.news_alert_comments FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND NOT public.is_suspended(auth.uid())
  );

DROP POLICY IF EXISTS "Users delete own news alert comments" ON public.news_alert_comments;
CREATE POLICY "Users delete own news alert comments"
  ON public.news_alert_comments FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Enable live updates for open News Alerts comment panels when Realtime is available.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'news_alert_comments'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.news_alert_comments;
  END IF;
END $$;
