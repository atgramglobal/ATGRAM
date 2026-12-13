-- Persist metadata for user-uploaded articles stored in the private media bucket.
CREATE TABLE IF NOT EXISTS public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  original_filename text NOT NULL,
  storage_path text NOT NULL UNIQUE,
  content_type text NOT NULL DEFAULT 'application/octet-stream',
  file_size bigint NOT NULL CHECK (file_size > 0 AND file_size <= 52428800),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS articles_user_created_idx
  ON public.articles (user_id, created_at DESC);

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own articles" ON public.articles;
CREATE POLICY "Users can view their own articles"
  ON public.articles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can upload their own articles" ON public.articles;
CREATE POLICY "Users can upload their own articles"
  ON public.articles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own articles" ON public.articles;
CREATE POLICY "Users can delete their own articles"
  ON public.articles FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
