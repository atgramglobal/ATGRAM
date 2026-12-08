-- Native Groups / Communities foundation.
CREATE TABLE public.communities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 60),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX communities_created_idx ON public.communities (created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.communities TO authenticated;
GRANT ALL ON public.communities TO service_role;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.community_members (
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','moderator','member')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','pending')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (community_id, user_id)
);
CREATE INDEX community_members_user_idx ON public.community_members (user_id, status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.community_members TO authenticated;
GRANT ALL ON public.community_members TO service_role;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_community_member(_community uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.community_members cm
    WHERE cm.community_id = _community AND cm.user_id = _user AND cm.status = 'active'
  );
$function$;
REVOKE ALL ON FUNCTION public.is_community_member(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_community_member(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_community_participant(_community uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $participant$
  SELECT EXISTS (
    SELECT 1 FROM public.community_members cm
    WHERE cm.community_id = _community AND cm.user_id = _user
  );
$participant$;
REVOKE ALL ON FUNCTION public.is_community_participant(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_community_participant(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.can_request_community(_community uuid, _status text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $request$
  SELECT EXISTS (
    SELECT 1 FROM public.communities c
    WHERE c.id = _community
      AND ((c.visibility = 'public' AND _status = 'active') OR (c.visibility = 'private' AND _status = 'pending'))
  );
$request$;
REVOKE ALL ON FUNCTION public.can_request_community(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_request_community(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_community_owner(_community uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.communities c
    WHERE c.id = _community AND c.owner_id = _user
  );
$function$;
REVOKE ALL ON FUNCTION public.is_community_owner(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_community_owner(uuid, uuid) TO authenticated;

CREATE POLICY "Communities visible to public or members"
  ON public.communities FOR SELECT TO authenticated
  USING (
    visibility = 'public' OR owner_id = auth.uid()
    OR public.is_community_participant(id, auth.uid())
  );
CREATE POLICY "Users create communities"
  ON public.communities FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Owners update communities"
  ON public.communities FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Owners delete communities"
  ON public.communities FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "Community members visible to active members"
  ON public.community_members FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_community_owner(community_id, auth.uid())
    OR public.is_community_member(community_id, auth.uid())
    OR EXISTS (SELECT 1 FROM public.communities c WHERE c.id = community_id AND c.visibility = 'public')
  );
CREATE POLICY "Users join or request community access"
  ON public.community_members FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND role = 'member'
    AND NOT public.is_suspended(auth.uid())
    AND public.can_request_community(community_id, status)
  );
CREATE POLICY "Members leave and owners remove members"
  ON public.community_members FOR DELETE TO authenticated
  USING (
    (user_id = auth.uid() AND role <> 'owner')
    OR (public.is_community_owner(community_id, auth.uid()) AND user_id <> auth.uid())
  );
CREATE POLICY "Owners approve community requests"
  ON public.community_members FOR UPDATE TO authenticated
  USING (public.is_community_owner(community_id, auth.uid()))
  WITH CHECK (user_id <> auth.uid() AND role IN ('admin','moderator','member') AND status = 'active');

CREATE OR REPLACE FUNCTION public.add_community_owner()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.community_members (community_id, user_id, role, status)
  VALUES (NEW.id, NEW.owner_id, 'owner', 'active')
  ON CONFLICT (community_id, user_id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.add_community_owner() FROM PUBLIC;
CREATE TRIGGER add_community_owner_after_create
  AFTER INSERT ON public.communities
  FOR EACH ROW EXECUTE FUNCTION public.add_community_owner();
