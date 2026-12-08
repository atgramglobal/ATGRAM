-- Community discussion feed.
CREATE TABLE public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX community_posts_feed_idx ON public.community_posts (community_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.community_posts TO authenticated;
GRANT ALL ON public.community_posts TO service_role;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_community_public(_community uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $public$
  SELECT EXISTS (SELECT 1 FROM public.communities c WHERE c.id = _community AND c.visibility = 'public');
$public$;
REVOKE ALL ON FUNCTION public.is_community_public(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_community_public(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_moderate_community(_community uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $moderate$
  SELECT EXISTS (
    SELECT 1 FROM public.community_members cm
    WHERE cm.community_id = _community AND cm.user_id = _user
      AND cm.status = 'active' AND cm.role IN ('owner','admin','moderator')
  );
$moderate$;
REVOKE ALL ON FUNCTION public.can_moderate_community(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_moderate_community(uuid, uuid) TO authenticated;

CREATE POLICY "Community discussions visible to public or members"
  ON public.community_posts FOR SELECT TO authenticated
  USING (public.is_community_public(community_id) OR public.is_community_member(community_id, auth.uid()));

CREATE POLICY "Active members create community discussions"
  ON public.community_posts FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND NOT public.is_suspended(auth.uid())
    AND public.is_community_member(community_id, auth.uid())
  );

CREATE POLICY "Authors and community owners remove discussion posts"
  ON public.community_posts FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.can_moderate_community(community_id, auth.uid())
  );
