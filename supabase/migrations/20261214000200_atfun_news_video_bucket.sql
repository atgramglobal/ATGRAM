-- Dedicated private storage for ATFUN AI presenter MP4s.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'atfun-news-videos',
  'atfun-news-videos',
  false,
  104857600,
  ARRAY['video/mp4']::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = 104857600,
  allowed_mime_types = ARRAY['video/mp4']::text[];

DROP POLICY IF EXISTS "ATFUN presenter videos staff upload" ON storage.objects;
CREATE POLICY "ATFUN presenter videos staff upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'atfun-news-videos'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND public.is_staff(auth.uid())
  );

DROP POLICY IF EXISTS "ATFUN presenter videos authenticated read" ON storage.objects;
CREATE POLICY "ATFUN presenter videos authenticated read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'atfun-news-videos');

DROP POLICY IF EXISTS "ATFUN presenter videos staff update" ON storage.objects;
CREATE POLICY "ATFUN presenter videos staff update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'atfun-news-videos' AND public.is_staff(auth.uid()))
  WITH CHECK (bucket_id = 'atfun-news-videos' AND public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "ATFUN presenter videos staff delete" ON storage.objects;
CREATE POLICY "ATFUN presenter videos staff delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'atfun-news-videos' AND public.is_staff(auth.uid()));
