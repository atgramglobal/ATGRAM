-- Keep message attachment objects private even though the shared media bucket
-- remains readable to authenticated users for ordinary social media.
ALTER TABLE public.direct_message_attachments
  ADD CONSTRAINT direct_message_attachments_sender_path_check
  CHECK (storage_path LIKE sender_id::text || '/dm/%');

ALTER TABLE public.group_message_attachments
  ADD CONSTRAINT group_message_attachments_sender_path_check
  CHECK (storage_path LIKE sender_id::text || '/' || conversation_id::text || '/%');

DROP POLICY IF EXISTS "media signed-in read" ON storage.objects;
CREATE POLICY "media signed-in read" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND NOT EXISTS (
    SELECT 1 FROM public.direct_message_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.group_message_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
  )
);

CREATE POLICY "Direct-message participants read attachment media"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND EXISTS (
    SELECT 1
    FROM public.direct_message_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
      AND (storage.foldername(storage.objects.name))[1] = attachment.sender_id::text
      AND auth.uid() IN (attachment.sender_id, attachment.recipient_id)
  )
);

CREATE POLICY "Group members read group attachment media"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND EXISTS (
    SELECT 1
    FROM public.group_message_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
      AND (storage.foldername(storage.objects.name))[1] = attachment.sender_id::text
      AND (storage.foldername(storage.objects.name))[2] = attachment.conversation_id::text
      AND public.is_group_member(attachment.conversation_id, auth.uid())
  )
);
