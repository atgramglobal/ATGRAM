-- ATFUN now uses Sawyer as its sole AI news presenter.
-- Legacy Cora rows/media must be removed through the Storage API before this
-- constraint is applied; SQL deletion from storage.objects is intentionally
-- avoided because Supabase protects Storage-managed rows.
ALTER TABLE public.news_presenter_videos
  DROP CONSTRAINT IF EXISTS news_presenter_videos_presenter_check;

ALTER TABLE public.news_presenter_videos
  ADD CONSTRAINT news_presenter_videos_presenter_check
  CHECK (presenter = 'sawyer');
