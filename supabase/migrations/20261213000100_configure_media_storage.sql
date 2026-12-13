-- ATFUN shared media storage for post and story uploads.
-- Safe to re-run; keeps existing objects and bucket settings except the
-- required private access, upload size and accepted media types.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media',
  'media',
  false,
  262144000,
  ARRAY[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
    'video/mp4', 'video/webm', 'video/quicktime'
  ]::text[]
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = GREATEST(COALESCE(storage.buckets.file_size_limit, 0), EXCLUDED.file_size_limit),
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Signed-in users can read private media through authenticated requests or
-- short-lived signed URLs. Uploads are restricted to the caller's own folder.
DROP POLICY IF EXISTS "media public read" ON storage.objects;
DROP POLICY IF EXISTS "media signed-in read" ON storage.objects;
CREATE POLICY "media signed-in read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'media');

DROP POLICY IF EXISTS "media own upload" ON storage.objects;
CREATE POLICY "media own upload"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "media own update" ON storage.objects;
CREATE POLICY "media own update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "media own delete" ON storage.objects;
CREATE POLICY "media own delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'media'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

NOTIFY pgrst, 'reload schema';
