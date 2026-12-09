-- Browser-recorded voice notes are stored as WebM/Opus or MP4 audio.
ALTER TABLE public.group_message_attachments
  DROP CONSTRAINT IF EXISTS group_message_attachments_mime_type_check;

ALTER TABLE public.group_message_attachments
  ADD CONSTRAINT group_message_attachments_mime_type_check
  CHECK (mime_type IN (
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4',
    'application/pdf'
  ));
