-- Direct-message replies, reactions, editing and sender deletion.
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS reply_to_id uuid REFERENCES public.messages(id) ON DELETE SET NULL;

GRANT UPDATE (body, reply_to_id) ON public.messages TO authenticated;
GRANT DELETE ON public.messages TO authenticated;

DROP POLICY IF EXISTS "messages sender edits own" ON public.messages;
CREATE POLICY "messages sender edits own"
ON public.messages
FOR UPDATE TO authenticated
USING (auth.uid() = sender_id)
WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "messages sender deletes own" ON public.messages;
CREATE POLICY "messages sender deletes own"
ON public.messages
FOR DELETE TO authenticated
USING (auth.uid() = sender_id);

CREATE TABLE IF NOT EXISTS public.message_reactions (
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (emoji IN ('❤️', '😂', '😮', '😢', '👍', '🙏')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id)
);

GRANT SELECT, INSERT, DELETE ON public.message_reactions TO authenticated;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "message participants view reactions" ON public.message_reactions;
CREATE POLICY "message participants view reactions"
ON public.message_reactions
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_id
      AND auth.uid() IN (m.sender_id, m.recipient_id)
  )
);

DROP POLICY IF EXISTS "users react to messages in their chats" ON public.message_reactions;
CREATE POLICY "users react to messages in their chats"
ON public.message_reactions
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_id
      AND auth.uid() IN (m.sender_id, m.recipient_id)
  )
);

DROP POLICY IF EXISTS "users remove their own message reactions" ON public.message_reactions;
CREATE POLICY "users remove their own message reactions"
ON public.message_reactions
FOR DELETE TO authenticated
USING (user_id = auth.uid());

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'message_reactions'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.message_reactions;
  END IF;
END $$;
