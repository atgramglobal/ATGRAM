-- Per-member read receipts for group messages.
CREATE TABLE public.group_message_reads (
  message_id uuid NOT NULL REFERENCES public.group_messages(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.group_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id)
);
CREATE INDEX group_message_reads_conversation_idx
  ON public.group_message_reads(conversation_id, message_id);
GRANT SELECT, INSERT ON public.group_message_reads TO authenticated;
GRANT ALL ON public.group_message_reads TO service_role;
ALTER TABLE public.group_message_reads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Group members view message read receipts"
ON public.group_message_reads
FOR SELECT TO authenticated
USING (public.is_group_member(conversation_id, auth.uid()));

CREATE POLICY "Members record their own group message reads"
ON public.group_message_reads
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND public.is_group_member(conversation_id, auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.group_messages gm
    WHERE gm.id = message_id
      AND gm.conversation_id = group_message_reads.conversation_id
  )
);

-- Publish receipts so other group members see read-state changes in realtime.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'group_message_reads'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_message_reads;
  END IF;
END $$;
