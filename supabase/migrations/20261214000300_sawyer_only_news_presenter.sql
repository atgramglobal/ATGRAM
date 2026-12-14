-- ATFUN now uses Sawyer as its sole AI news presenter.
-- Remove legacy Cora bulletin rows and their private video objects.
DELETE FROM storage.objects
WHERE bucket_id = 'atfun-news-videos'
  AND name IN (
    SELECT storage_path
    FROM public.news_presenter_videos
    WHERE presenter = 'cora'
  );

DELETE FROM public.news_presenter_videos
WHERE presenter = 'cora';

ALTER TABLE public.news_presenter_videos
  DROP CONSTRAINT IF EXISTS news_presenter_videos_presenter_check;

ALTER TABLE public.news_presenter_videos
  ADD CONSTRAINT news_presenter_videos_presenter_check
  CHECK (presenter = 'sawyer');
