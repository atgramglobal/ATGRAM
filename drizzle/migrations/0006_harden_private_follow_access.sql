CREATE OR REPLACE FUNCTION public.can_view_posts_of(_owner uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND (
    _owner = auth.uid() OR public.is_staff(auth.uid()) OR (
      NOT public.is_blocked_between(auth.uid(), _owner)
      AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _owner AND (
        NOT p.is_private OR EXISTS (SELECT 1 FROM public.follows f WHERE f.follower_id = auth.uid() AND f.following_id = _owner)
      ))
    )
  );
$$;
REVOKE ALL ON FUNCTION public.can_view_posts_of(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_posts_of(uuid) TO authenticated;

DROP POLICY IF EXISTS "requests send own" ON public.follow_requests;
CREATE POLICY "requests send own" ON public.follow_requests FOR INSERT TO authenticated
WITH CHECK (auth.uid() = requester_id AND requester_id <> target_id
  AND NOT public.is_suspended(auth.uid())
  AND NOT public.is_blocked_between(requester_id, target_id)
  AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = target_id AND p.is_private)
  AND NOT EXISTS (SELECT 1 FROM public.follows f WHERE f.follower_id = requester_id AND f.following_id = target_id));

CREATE OR REPLACE FUNCTION public.accept_follow_request(_requester uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF public.is_suspended(auth.uid()) OR public.is_suspended(_requester) THEN RAISE EXCEPTION 'Account is restricted'; END IF;
  IF public.is_blocked_between(_requester, auth.uid()) THEN RAISE EXCEPTION 'Account is blocked'; END IF;
  DELETE FROM public.follow_requests WHERE requester_id = _requester AND target_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'No such follow request'; END IF;
  INSERT INTO public.follows (follower_id, following_id) VALUES (_requester, auth.uid()) ON CONFLICT DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.accept_follow_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_follow_request(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.remove_blocked_social_connections()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.follows
  WHERE (follower_id = NEW.blocker_id AND following_id = NEW.blocked_id)
     OR (follower_id = NEW.blocked_id AND following_id = NEW.blocker_id);
  DELETE FROM public.follow_requests
  WHERE (requester_id = NEW.blocker_id AND target_id = NEW.blocked_id)
     OR (requester_id = NEW.blocked_id AND target_id = NEW.blocker_id);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.remove_blocked_social_connections() FROM PUBLIC;
CREATE TRIGGER remove_blocked_social_connections AFTER INSERT ON public.blocks
FOR EACH ROW EXECUTE FUNCTION public.remove_blocked_social_connections();