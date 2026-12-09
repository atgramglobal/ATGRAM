-- Group-chat attachments are visible only to members of their conversation.
ALTER TABLE public.group_messages
  ADD CONSTRAINT group_messages_id_conversation_unique UNIQUE (id, conversation_id);

CREATE TABLE public.group_message_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.group_conversations(id) ON DELETE CASCADE,
  message_id uuid NOT NULL REFERENCES public.group_messages(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 180),
  mime_type text NOT NULL CHECK (mime_type IN (
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/wav', 'audio/ogg', 'application/pdf'
  )),
  file_size bigint NOT NULL CHECK (file_size BETWEEN 1 AND 20971520),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT group_message_attachments_message_conversation_fk
    FOREIGN KEY (message_id, conversation_id)
    REFERENCES public.group_messages(id, conversation_id)
    ON DELETE CASCADE
);
CREATE INDEX group_message_attachments_conversation_idx
  ON public.group_message_attachments(conversation_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.group_message_attachments TO authenticated;
ALTER TABLE public.group_message_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Group members view message attachments"
ON public.group_message_attachments
FOR SELECT TO authenticated
USING (public.is_group_member(conversation_id, auth.uid()));

CREATE POLICY "Members attach files to their own messages"
ON public.group_message_attachments
FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND public.is_group_member(conversation_id, auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.group_messages gm
    WHERE gm.id = message_id
      AND gm.conversation_id = group_message_attachments.conversation_id
      AND gm.sender_id = auth.uid()
  )
);

CREATE POLICY "Senders and group owners remove attachments"
ON public.group_message_attachments
FOR DELETE TO authenticated
USING (
  public.is_group_member(conversation_id, auth.uid())
  AND (
    sender_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.group_conversations gc
      WHERE gc.id = group_message_attachments.conversation_id
        AND gc.created_by = auth.uid()
    )
  )
);

-- Keep attachment metadata in sync for active group-chat clients.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'group_message_attachments'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_message_attachments;
  END IF;
END $$;

-- Let a group owner clean up media objects attached by members when moderating messages.
CREATE POLICY "Group owners delete group attachment media"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'media'
  AND (storage.foldername(name))[2] IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.group_conversations gc
    WHERE gc.id = CASE
        WHEN (storage.foldername(name))[2] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
  )
);

        THEN ((storage.foldername(name))[2])::uuid
        ELSE NULL
      END
      AND gc.created_by = auth.uid()
  )
);
