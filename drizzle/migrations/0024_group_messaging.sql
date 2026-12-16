-- Native group messaging, separate from existing one-to-one messages.
CREATE TABLE public.group_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.group_members (
  conversation_id uuid NOT NULL REFERENCES public.group_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);
CREATE TABLE public.group_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.group_conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX group_messages_conversation_created_idx ON public.group_messages(conversation_id, created_at);
CREATE INDEX group_members_user_idx ON public.group_members(user_id, joined_at DESC);
GRANT SELECT, INSERT, DELETE ON public.group_conversations TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.group_members TO authenticated;
GRANT SELECT, INSERT ON public.group_messages TO authenticated;
GRANT ALL ON public.group_conversations, public.group_members, public.group_messages TO service_role;
ALTER TABLE public.group_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_group_member(_conversation uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.conversation_id = _conversation AND gm.user_id = _user
  );
$$;
REVOKE ALL ON FUNCTION public.is_group_member(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_group_member(uuid, uuid) TO authenticated;

CREATE POLICY "Members view their group conversations" ON public.group_conversations
  FOR SELECT TO authenticated USING (
    (created_by = auth.uid() OR public.is_group_member(id, auth.uid()))
  );
CREATE POLICY "Signed in users create group conversations" ON public.group_conversations
  FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Group owners delete conversations" ON public.group_conversations
  FOR DELETE TO authenticated USING (created_by = auth.uid());

CREATE POLICY "Members view group membership" ON public.group_members
  FOR SELECT TO authenticated USING (
    public.is_group_member(conversation_id, auth.uid())
  );
CREATE POLICY "Creator adds initial group members" ON public.group_members
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.group_conversations gc WHERE gc.id = conversation_id AND gc.created_by = auth.uid())
  );
CREATE POLICY "Members leave or creator removes members" ON public.group_members
  FOR DELETE TO authenticated USING (
    user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.group_conversations gc WHERE gc.id = conversation_id AND gc.created_by = auth.uid())
  );

CREATE POLICY "Members read group messages" ON public.group_messages
  FOR SELECT TO authenticated USING (
    public.is_group_member(conversation_id, auth.uid())
  );
CREATE POLICY "Members send group messages" ON public.group_messages
  FOR INSERT TO authenticated WITH CHECK (
    sender_id = auth.uid() AND NOT public.is_suspended(auth.uid())
    AND EXISTS (SELECT 1 FROM public.group_members gm WHERE gm.conversation_id = conversation_id AND gm.user_id = auth.uid())
  );

-- Ensure group messages are published for the existing Supabase realtime client.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'group_messages'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_messages;
  END IF;
END $$;
