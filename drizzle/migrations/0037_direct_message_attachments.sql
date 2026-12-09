-- Private attachments for one-to-one conversations.
CREATE TABLE public.direct_message_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 180),
  mime_type text NOT NULL CHECK (mime_type IN (
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4',
    'application/pdf'
  )),
  file_size bigint NOT NULL CHECK (file_size BETWEEN 1 AND 20971520),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT direct_message_attachments_distinct_participants
    CHECK (sender_id <> recipient_id)
);
CREATE INDEX direct_message_attachments_message_idx
  ON public.direct_message_attachments(message_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.direct_message_attachments TO authenticated;
ALTER TABLE public.direct_message_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Conversation participants view attachments"
ON public.direct_message_attachments
FOR SELECT TO authenticated
USING (
  auth.uid() IN (sender_id, recipient_id)
  AND EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_id
      AND m.sender_id = direct_message_attachments.sender_id
      AND m.recipient_id = direct_message_attachments.recipient_id
  )
);

CREATE POLICY "Senders attach files to their own messages"
ON public.direct_message_attachments
FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND sender_id <> recipient_id
  AND EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_id
      AND m.sender_id = auth.uid()
      AND m.recipient_id = direct_message_attachments.recipient_id
  )
);

CREATE POLICY "Senders remove their own attachments"
ON public.direct_message_attachments
FOR DELETE TO authenticated
USING (sender_id = auth.uid());

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'direct_message_attachments'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_message_attachments;
  END IF;
END $$;
