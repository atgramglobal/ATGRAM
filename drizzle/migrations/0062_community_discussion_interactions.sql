-- Add author editing, threaded replies and per-user reactions to community discussions.
ALTER TABLE public.community_posts
  ADD COLUMN edited_at timestamptz,
  ADD COLUMN reply_to_post_id uuid REFERENCES public.community_posts(id) ON DELETE SET NULL;
CREATE INDEX community_posts_reply_to_idx ON public.community_posts(reply_to_post_id);
GRANT UPDATE ON public.community_posts TO authenticated;
CREATE POLICY "Authors edit their own community discussions"
ON public.community_posts
FOR UPDATE TO authenticated
USING (user_id = auth.uid() AND public.is_community_member(community_id, auth.uid()))
WITH CHECK (user_id = auth.uid() AND public.is_community_member(community_id, auth.uid()));

CREATE TABLE public.community_post_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (char_length(emoji) BETWEEN 1 AND 16),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, user_id, emoji)
);
CREATE INDEX community_post_reactions_post_idx ON public.community_post_reactions(post_id);
GRANT SELECT, INSERT, DELETE ON public.community_post_reactions TO authenticated;
ALTER TABLE public.community_post_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Community members and public viewers read reactions"
ON public.community_post_reactions
FOR SELECT TO authenticated
USING (public.is_community_public(community_id) OR public.is_community_member(community_id, auth.uid()));

CREATE POLICY "Active members react to community discussions"
ON public.community_post_reactions
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND NOT public.is_suspended(auth.uid())
  AND public.is_community_member(community_id, auth.uid())
  AND EXISTS (SELECT 1 FROM public.community_posts p WHERE p.id = post_id AND p.community_id = community_id)
);

CREATE POLICY "Users remove their own discussion reactions"
ON public.community_post_reactions
FOR DELETE TO authenticated
USING (user_id = auth.uid());

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'community_post_reactions'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.community_post_reactions;
  END IF;
END $$;
