-- Allow authors to edit their own group messages and pin messages privately.
GRANT UPDATE ON public.group_messages TO authenticated;
CREATE POLICY "Senders edit their own group messages"
ON public.group_messages
FOR UPDATE TO authenticated
USING (sender_id = auth.uid() AND public.is_group_member(conversation_id, auth.uid()))
WITH CHECK (sender_id = auth.uid() AND public.is_group_member(conversation_id, auth.uid()));

CREATE TABLE public.group_message_pins (
  message_id uuid NOT NULL REFERENCES public.group_messages(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.group_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id),
);

CREATE INDEX group_message_pins_conversation_user_idx
  ON public.group_message_pins (conversation_id, user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.group_message_pins TO authenticated;
ALTER TABLE public.group_message_pins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view their own group message pins"
ON public.group_message_pins
FOR SELECT TO authenticated
USING (user_id = auth.uid() AND public.is_group_member(conversation_id, auth.uid()));

CREATE POLICY "Members pin messages in their groups"
ON public.group_message_pins
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND public.is_group_member(conversation_id, auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.group_messages gm
    WHERE gm.id = message_id AND gm.conversation_id = group_message_pins.conversation_id
  )
);

CREATE POLICY "Members unpin their own group messages"
ON public.group_message_pins
FOR DELETE TO authenticated
USING (user_id = auth.uid() AND public.is_group_member(conversation_id, auth.uid()));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'group_message_pins'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_message_pins;
  END IF;
END $$;
