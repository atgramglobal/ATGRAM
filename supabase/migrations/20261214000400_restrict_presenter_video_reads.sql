-- Restrict presenter-video storage reads to published bulletins and ATFUN staff.
-- This replaces the earlier broad authenticated-read policy.
DROP POLICY IF EXISTS "ATFUN presenter videos authenticated read" ON storage.objects;

CREATE POLICY "ATFUN presenter videos published or staff read"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'atfun-news-videos'
    AND (
      public.is_staff(auth.uid())
      OR EXISTS (
        SELECT 1
        FROM public.news_presenter_videos AS bulletin
        WHERE bulletin.storage_path = storage.objects.name
          AND bulletin.is_published = true
      )
    )
  );
