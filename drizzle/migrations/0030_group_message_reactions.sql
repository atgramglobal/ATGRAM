-- Emoji reactions on group messages.
CREATE TABLE public.group_message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.group_messages(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.group_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (emoji IN ('👍','❤️','😂','😮','😢','🎉')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id, emoji)
);
CREATE INDEX group_message_reactions_conversation_idx
  ON public.group_message_reactions(conversation_id, message_id);
GRANT SELECT, INSERT, DELETE ON public.group_message_reactions TO authenticated;
GRANT ALL ON public.group_message_reactions TO service_role;
ALTER TABLE public.group_message_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Group members view message reactions"
ON public.group_message_reactions
FOR SELECT TO authenticated
USING (public.is_group_member(conversation_id, auth.uid()));

CREATE POLICY "Members react to messages"
ON public.group_message_reactions
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND NOT public.is_suspended(auth.uid())
  AND public.is_group_member(conversation_id, auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.group_messages gm
    WHERE gm.id = message_id AND gm.conversation_id = group_message_reactions.conversation_id
  )
);

CREATE POLICY "Members remove their own reactions"
ON public.group_message_reactions
FOR DELETE TO authenticated
USING (user_id = auth.uid() AND public.is_group_member(conversation_id, auth.uid()));

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'group_message_reactions'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_message_reactions;
  END IF;
END $$;
