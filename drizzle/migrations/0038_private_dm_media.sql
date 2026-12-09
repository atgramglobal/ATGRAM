-- Direct-message media must remain private to the two conversation participants.
-- The general authenticated-media policy intentionally excludes the dm folder.
DROP POLICY IF EXISTS "media signed-in read" ON storage.objects;
CREATE POLICY "media signed-in read" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND COALESCE((storage.foldername(name))[2], '') <> 'dm'
);

CREATE POLICY "Direct-message participants read attachment media"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND (storage.foldername(name))[2] = 'dm'
  AND EXISTS (
    SELECT 1
    FROM public.direct_message_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
      AND auth.uid() IN (attachment.sender_id, attachment.recipient_id)
  )
);
