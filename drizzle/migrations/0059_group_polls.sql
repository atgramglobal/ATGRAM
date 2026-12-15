-- Group chat polls with one current vote per member.
CREATE TABLE public.group_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.group_conversations(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question text NOT NULL CHECK (char_length(btrim(question)) BETWEEN 1 AND 300),
  options text[] NOT NULL CHECK (cardinality(options) BETWEEN 2 AND 6),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.group_poll_votes (
  poll_id uuid NOT NULL REFERENCES public.group_polls(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  option_index integer NOT NULL CHECK (option_index >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, user_id)
);
GRANT SELECT, INSERT ON public.group_polls TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.group_poll_votes TO authenticated;
GRANT ALL ON public.group_polls, public.group_poll_votes TO service_role;
ALTER TABLE public.group_polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Group members read polls" ON public.group_polls
  FOR SELECT TO authenticated USING (public.is_group_member(conversation_id, auth.uid()));
CREATE POLICY "Group members create polls" ON public.group_polls
  FOR INSERT TO authenticated WITH CHECK (
    created_by = auth.uid()
    AND NOT public.is_suspended(auth.uid())
    AND public.is_group_member(conversation_id, auth.uid())
  );
CREATE POLICY "Group members read poll votes" ON public.group_poll_votes
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.group_polls p
      WHERE p.id = poll_id AND public.is_group_member(p.conversation_id, auth.uid()))
  );
CREATE POLICY "Members vote in group polls" ON public.group_poll_votes
  FOR INSERT TO authenticated WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.group_polls p
      WHERE p.id = poll_id
        AND public.is_group_member(p.conversation_id, auth.uid())
        AND option_index < cardinality(p.options))
  );
CREATE POLICY "Members change their poll vote" ON public.group_poll_votes
  FOR UPDATE TO authenticated USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.group_polls p
      WHERE p.id = poll_id
        AND public.is_group_member(p.conversation_id, auth.uid())
        AND option_index < cardinality(p.options))
  );
CREATE POLICY "Members remove their poll vote" ON public.group_poll_votes
  FOR DELETE TO authenticated USING (user_id = auth.uid());
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'group_polls') THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.group_polls;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'group_poll_votes') THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.group_poll_votes;
    END IF;
  END IF;
END $$;
