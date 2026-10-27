DROP POLICY IF EXISTS "media public read" ON storage.objects;
CREATE POLICY "media signed-in read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media');