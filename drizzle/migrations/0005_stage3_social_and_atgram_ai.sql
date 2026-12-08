ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_private boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS theme_preference text NOT NULL DEFAULT 'dark' CHECK (theme_preference IN ('dark','light','system')),
  ADD COLUMN IF NOT EXISTS cover_url text,
  ADD COLUMN IF NOT EXISTS location text CHECK (char_length(location) <= 80),
  ADD COLUMN IF NOT EXISTS website text CHECK (char_length(website) <= 200),
  ADD COLUMN IF NOT EXISTS interests text[] NOT NULL DEFAULT '{}';

CREATE OR REPLACE FUNCTION public.can_view_posts_of(_owner uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _owner = auth.uid()
    OR NOT COALESCE((SELECT is_private FROM public.profiles WHERE id = _owner), false)
    OR EXISTS (SELECT 1 FROM public.follows WHERE follower_id = auth.uid() AND following_id = _owner)
    OR public.is_staff(auth.uid());
$$;
GRANT EXECUTE ON FUNCTION public.can_view_posts_of(uuid) TO authenticated;

DROP POLICY "posts readable" ON public.posts;
CREATE POLICY "posts readable" ON public.posts FOR SELECT TO authenticated USING (public.can_view_posts_of(user_id));

-- Following a private account goes through a request
DROP POLICY "follows own insert" ON public.follows;
CREATE POLICY "follows own insert" ON public.follows FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = follower_id AND follower_id <> following_id AND NOT public.is_suspended(auth.uid()) AND NOT public.is_blocked_between(follower_id, following_id)
    AND NOT COALESCE((SELECT is_private FROM public.profiles WHERE id = following_id), false));
CREATE POLICY "follows remove follower" ON public.follows FOR DELETE TO authenticated USING (auth.uid() = following_id);

CREATE TABLE public.follow_requests (
  requester_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (requester_id, target_id),
  CHECK (requester_id <> target_id)
);
GRANT SELECT, INSERT, DELETE ON public.follow_requests TO authenticated;
GRANT ALL ON public.follow_requests TO service_role;
ALTER TABLE public.follow_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "requests visible to both" ON public.follow_requests FOR SELECT TO authenticated USING (auth.uid() IN (requester_id, target_id));
CREATE POLICY "requests send own" ON public.follow_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = requester_id AND NOT public.is_suspended(auth.uid()) AND NOT public.is_blocked_between(requester_id, target_id));
CREATE POLICY "requests cancel or decline" ON public.follow_requests FOR DELETE TO authenticated USING (auth.uid() IN (requester_id, target_id));

CREATE OR REPLACE FUNCTION public.accept_follow_request(_requester uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.follow_requests WHERE requester_id = _requester AND target_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'No such follow request'; END IF;
  IF public.is_blocked_between(_requester, auth.uid()) THEN RETURN; END IF;
  INSERT INTO public.follows (follower_id, following_id) VALUES (_requester, auth.uid()) ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.accept_follow_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_follow_request(uuid) TO authenticated;

-- ATGRAM AI saved conversations
CREATE TABLE public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New chat' CHECK (char_length(title) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
GRANT ALL ON public.ai_conversations TO service_role;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ai conversations" ON public.ai_conversations FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user','assistant')),
  content text NOT NULL CHECK (char_length(content) <= 20000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_messages_conv_idx ON public.ai_messages (conversation_id, created_at);
GRANT SELECT, INSERT ON public.ai_messages TO authenticated;
GRANT ALL ON public.ai_messages TO service_role;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own ai messages read" ON public.ai_messages FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own ai messages insert" ON public.ai_messages FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.ai_conversations c WHERE c.id = conversation_id AND c.user_id = auth.uid()));