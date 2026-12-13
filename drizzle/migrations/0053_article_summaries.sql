-- Allow uploaders to add a short reader-facing summary to an article.
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS summary text;

ALTER TABLE public.articles
  ADD CONSTRAINT articles_summary_length_check
  CHECK (summary IS NULL OR char_length(summary) <= 1200);
