CREATE TABLE public.notification_reads (
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 event_id text NOT NULL,
 read_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (user_id,event_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_reads TO authenticated;
GRANT ALL ON public.notification_reads TO service_role;
ALTER TABLE public.notification_reads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read markers belong to recipient" ON public.notification_reads FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE OR REPLACE FUNCTION public.notification_activity()
RETURNS TABLE (event_id text, kind text, actor_id uuid, post_id uuid, created_at timestamptz, profile jsonb, is_read boolean)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
 WITH events AS (
 SELECT 'like:' || l.post_id::text || ':' || l.user_id::text AS event_id, 'like'::text AS kind, l.user_id AS actor_id, l.post_id, l.created_at FROM public.likes l JOIN public.posts p ON p.id=l.post_id WHERE p.user_id=auth.uid()
 UNION ALL
 SELECT 'comment:' || c.id::text, 'comment', c.user_id, c.post_id, c.created_at FROM public.comments c JOIN public.posts p ON p.id=c.post_id WHERE p.user_id=auth.uid()
 UNION ALL
 SELECT 'follow:' || f.follower_id::text, 'follow', f.follower_id, NULL::uuid, f.created_at FROM public.follows f WHERE f.following_id=auth.uid()
 UNION ALL
 SELECT 'request:' || r.requester_id::text, 'request', r.requester_id, NULL::uuid, r.created_at FROM public.follow_requests r WHERE r.target_id=auth.uid()
 )
 SELECT e.event_id,e.kind,e.actor_id,e.post_id,e.created_at,
 jsonb_build_object('id',p.id,'username',p.username,'display_name',p.display_name,'avatar_url',p.avatar_url),
 EXISTS (SELECT 1 FROM public.notification_reads nr WHERE nr.user_id=auth.uid() AND nr.event_id=e.event_id AND nr.read_at>=e.created_at)
 FROM events e JOIN public.profiles p ON p.id=e.actor_id
 WHERE auth.uid() IS NOT NULL AND e.actor_id<>auth.uid() AND NOT public.is_blocked_between(auth.uid(),e.actor_id)
 ORDER BY e.created_at DESC LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.notification_activity() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notification_activity() TO authenticated;
