-- Persist post audience and interaction permissions, and add native post tags,
-- close-friends lists, and collaboration invitations.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS audience text NOT NULL DEFAULT 'everyone',
  ADD COLUMN IF NOT EXISTS allow_comments boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS allow_remix boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS allow_sharing boolean NOT NULL DEFAULT true;

ALTER TABLE public.posts DROP CONSTRAINT IF EXISTS posts_audience_check;
ALTER TABLE public.posts ADD CONSTRAINT posts_audience_check
  CHECK (audience IN ('everyone', 'followers', 'close_friends', 'only_me'));

CREATE TABLE IF NOT EXISTS public.close_friends (
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  friend_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, friend_id),
  CHECK (owner_id <> friend_id)
);
ALTER TABLE public.close_friends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.close_friends FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.close_friends TO authenticated;
CREATE POLICY "Owners manage close friends"
  ON public.close_friends FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()));
CREATE POLICY "Owners add close friends"
  ON public.close_friends FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND friend_id <> (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.follows f
      WHERE f.follower_id = friend_id AND f.following_id = owner_id
    )
    AND NOT public.is_blocked_between(owner_id, friend_id)
  );
CREATE POLICY "Owners remove close friends"
  ON public.close_friends FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.post_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  tagged_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, tagged_user_id)
);
CREATE INDEX IF NOT EXISTS post_tags_recipient_created_idx
  ON public.post_tags (tagged_user_id, created_at DESC);
ALTER TABLE public.post_tags ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.post_tags FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.post_tags TO authenticated;
CREATE TABLE IF NOT EXISTS public.post_collaborators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invited_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  UNIQUE (post_id, invited_user_id),
  CHECK (owner_id <> invited_user_id)
);
CREATE INDEX IF NOT EXISTS post_collaborators_invitee_created_idx
  ON public.post_collaborators (invited_user_id, created_at DESC);
ALTER TABLE public.post_collaborators ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.post_collaborators FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.post_collaborators TO authenticated;
CREATE POLICY "Collaboration invitations visible to participants"
  ON public.post_collaborators FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR invited_user_id = (SELECT auth.uid()));
CREATE POLICY "Post owners invite collaborators"
  ON public.post_collaborators FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND status = 'pending'
    AND NOT public.is_suspended((SELECT auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.user_id = (SELECT auth.uid())
        AND p.audience <> 'only_me'
    )
    AND NOT public.is_blocked_between(owner_id, invited_user_id)
  );
CREATE POLICY "Post owners cancel pending invitations"
  ON public.post_collaborators FOR DELETE TO authenticated
  USING (owner_id = (SELECT auth.uid()) AND status = 'pending');

CREATE OR REPLACE FUNCTION private.can_view_post(_post uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.posts p
    WHERE p.id = _post
      AND (
        p.user_id = auth.uid()
        OR public.is_staff(auth.uid())
        OR (
          NOT public.is_blocked_between(auth.uid(), p.user_id)
          AND (
            public.can_view_posts_of(p.user_id)
            OR (
              p.audience <> 'only_me'
              AND EXISTS (
                SELECT 1 FROM public.post_collaborators pc
                WHERE pc.post_id = p.id
                  AND pc.invited_user_id = auth.uid()
                  AND pc.status = 'accepted'
              )
            )
          )
          AND (
            p.audience = 'everyone'
            OR (p.audience = 'followers' AND EXISTS (
              SELECT 1 FROM public.follows f
              WHERE f.follower_id = auth.uid() AND f.following_id = p.user_id
            ))
            OR (p.audience = 'close_friends' AND EXISTS (
              SELECT 1 FROM public.close_friends cf
              WHERE cf.owner_id = p.user_id AND cf.friend_id = auth.uid()
            ))
            OR (
              p.audience <> 'only_me'
              AND EXISTS (
                SELECT 1 FROM public.post_collaborators pc
                WHERE pc.post_id = p.id
                  AND pc.invited_user_id = auth.uid()
                  AND pc.status = 'accepted'
              )
            )
          )
        )
      )
  );
$$;
REVOKE ALL ON FUNCTION private.can_view_post(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_view_post(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION private.can_comment_on_post(_post uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.can_view_post(_post)
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = _post AND p.allow_comments
    )
    AND NOT public.is_suspended(auth.uid());
$$;
REVOKE ALL ON FUNCTION private.can_comment_on_post(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_comment_on_post(uuid) TO authenticated;

CREATE POLICY "Tags visible to tagged users and post viewers"
  ON public.post_tags FOR SELECT TO authenticated
  USING (tagged_user_id = (SELECT auth.uid()) OR created_by = (SELECT auth.uid()) OR private.can_view_post(post_id));
CREATE POLICY "Post owners tag eligible users"
  ON public.post_tags FOR INSERT TO authenticated
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND tagged_user_id <> (SELECT auth.uid())
    AND private.can_view_post(post_id)
    AND EXISTS (
      SELECT 1
      FROM public.posts p
      JOIN public.profiles owner ON owner.id = p.user_id
      WHERE p.id = post_id
        AND p.user_id = (SELECT auth.uid())
        AND p.audience <> 'only_me'
        AND (
          p.audience = 'everyone'
          OR (
            p.audience = 'followers'
            AND EXISTS (
              SELECT 1 FROM public.follows f
              WHERE f.follower_id = tagged_user_id AND f.following_id = p.user_id
            )
          )
          OR (
            p.audience = 'close_friends'
            AND EXISTS (
              SELECT 1 FROM public.close_friends cf
              WHERE cf.owner_id = p.user_id AND cf.friend_id = tagged_user_id
            )
          )
        )
        AND (
          NOT owner.is_private
          OR EXISTS (
            SELECT 1 FROM public.follows f
            WHERE f.follower_id = tagged_user_id AND f.following_id = p.user_id
          )
        )
    )
    AND EXISTS (
      SELECT 1 FROM public.profiles recipient
      WHERE recipient.id = tagged_user_id
        AND (
          COALESCE(recipient.mention_privacy, 'everyone') = 'everyone'
          OR (
            recipient.mention_privacy = 'followers'
            AND EXISTS (
              SELECT 1 FROM public.follows f
              WHERE f.follower_id = (SELECT auth.uid())
                AND f.following_id = recipient.id
            )
          )
        )
    )
    AND NOT public.is_suspended((SELECT auth.uid()))
    AND NOT public.is_blocked_between((SELECT auth.uid()), tagged_user_id)
  );
CREATE POLICY "Post owners remove tags"
  ON public.post_tags FOR DELETE TO authenticated
  USING (created_by = (SELECT auth.uid()));


DROP POLICY IF EXISTS "posts readable" ON public.posts;
CREATE POLICY "posts readable by audience"
  ON public.posts FOR SELECT TO authenticated
  USING (private.can_view_post(id));

DROP POLICY IF EXISTS "comments readable" ON public.comments;
CREATE POLICY "comments readable only with visible post"
  ON public.comments FOR SELECT TO authenticated
  USING (private.can_view_post(post_id));

DROP POLICY IF EXISTS "comments own insert" ON public.comments;
CREATE POLICY "comments allowed by post owner"
  ON public.comments FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND private.can_comment_on_post(post_id)
  );

DROP POLICY IF EXISTS "Reposts visible with source post" ON public.post_reposts;
CREATE POLICY "Reposts visible with source post"
  ON public.post_reposts FOR SELECT TO authenticated
  USING (private.can_view_post(post_id));

DROP POLICY IF EXISTS "Users create their own reposts" ON public.post_reposts;
CREATE POLICY "Users create permitted reposts"
  ON public.post_reposts FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND NOT public.is_suspended((SELECT auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_id
        AND p.user_id <> (SELECT auth.uid())
        AND p.allow_remix
        AND private.can_view_post(p.id)
    )
  );

CREATE OR REPLACE FUNCTION public.save_close_friends(p_friend_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF public.is_suspended(v_user) THEN RAISE EXCEPTION 'Your account is restricted'; END IF;
  IF cardinality(COALESCE(p_friend_ids, ARRAY[]::uuid[])) > 200 THEN
    RAISE EXCEPTION 'You can add up to 200 close friends';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM unnest(COALESCE(p_friend_ids, ARRAY[]::uuid[])) AS requested(friend_id)
    WHERE requested.friend_id = v_user
      OR NOT EXISTS (
        SELECT 1 FROM public.follows f
        WHERE f.follower_id = requested.friend_id AND f.following_id = v_user
      )
      OR public.is_blocked_between(v_user, requested.friend_id)
  ) THEN
    RAISE EXCEPTION 'Close friends must be followers who are not blocked';
  END IF;
  DELETE FROM public.close_friends WHERE owner_id = v_user;
  INSERT INTO public.close_friends (owner_id, friend_id)
  SELECT v_user, requested.friend_id
  FROM unnest(COALESCE(p_friend_ids, ARRAY[]::uuid[])) AS requested(friend_id)
  ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION public.save_close_friends(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_close_friends(uuid[]) TO authenticated;

CREATE OR REPLACE FUNCTION public.respond_post_collaboration(_invite uuid, _accept boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner uuid;
  v_invitee uuid := auth.uid();
BEGIN
  IF v_invitee IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF public.is_suspended(v_invitee) THEN RAISE EXCEPTION 'Your account is restricted'; END IF;
  SELECT owner_id INTO v_owner
  FROM public.post_collaborators
  WHERE id = _invite AND invited_user_id = v_invitee AND status = 'pending'
  FOR UPDATE;
  IF v_owner IS NULL THEN RAISE EXCEPTION 'Invitation not found or already answered'; END IF;
  IF public.is_suspended(v_owner) THEN RAISE EXCEPTION 'This invitation is no longer available'; END IF;
  IF public.is_blocked_between(v_invitee, v_owner) THEN
    RAISE EXCEPTION 'This invitation is no longer available';
  END IF;
  UPDATE public.post_collaborators
  SET status = CASE WHEN _accept THEN 'accepted' ELSE 'declined' END,
      responded_at = now()
  WHERE id = _invite AND invited_user_id = v_invitee AND status = 'pending';
END;
$$;
REVOKE ALL ON FUNCTION public.respond_post_collaboration(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_post_collaboration(uuid, boolean) TO authenticated;

-- Extend the existing activity feed with explicit tag and collaboration events.
CREATE OR REPLACE FUNCTION public.notification_activity()
RETURNS TABLE (
  event_id text,
  kind text,
  actor_id uuid,
  post_id uuid,
  created_at timestamptz,
  profile jsonb,
  is_read boolean
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH events AS (
    SELECT 'like:' || l.post_id::text || ':' || l.user_id::text AS event_id,
      'like'::text AS kind, l.user_id AS actor_id, l.post_id, l.created_at
    FROM public.likes l JOIN public.posts p ON p.id = l.post_id
    WHERE p.user_id = auth.uid()

    UNION ALL
    SELECT 'comment:' || c.id::text, 'comment'::text, c.user_id, c.post_id, c.created_at
    FROM public.comments c JOIN public.posts p ON p.id = c.post_id
    WHERE p.user_id = auth.uid()

    UNION ALL
    SELECT 'follow:' || f.follower_id::text, 'follow'::text, f.follower_id, NULL::uuid, f.created_at
    FROM public.follows f WHERE f.following_id = auth.uid()

    UNION ALL
    SELECT 'request:' || r.requester_id::text, 'request'::text, r.requester_id, NULL::uuid, r.created_at
    FROM public.follow_requests r WHERE r.target_id = auth.uid()

    UNION ALL
    SELECT DISTINCT 'mention:' || p.id::text || ':' || mentioned.id::text,
      'mention'::text, p.user_id, p.id, p.created_at
    FROM public.posts p
    CROSS JOIN LATERAL regexp_matches(
      coalesce(p.caption, ''),
      '(^|[^a-zA-Z0-9_])@([a-zA-Z0-9_]{2,20})',
      'g'
    ) AS matches(parts)
    JOIN public.profiles mentioned ON lower(mentioned.username) = lower(matches.parts[2])
    WHERE mentioned.id = auth.uid()
      AND p.user_id <> auth.uid()
      AND (
        coalesce(mentioned.mention_privacy, 'everyone') = 'everyone'
        OR (
          mentioned.mention_privacy = 'followers'
          AND EXISTS (
            SELECT 1 FROM public.follows f
            WHERE f.follower_id = p.user_id AND f.following_id = mentioned.id
          )
        )
      )

    UNION ALL
    SELECT 'tag:' || t.post_id::text || ':' || t.tagged_user_id::text,
      'tag'::text, p.user_id, p.id, t.created_at
    FROM public.post_tags t JOIN public.posts p ON p.id = t.post_id
    WHERE t.tagged_user_id = auth.uid()
      AND p.user_id <> auth.uid()

    UNION ALL
    SELECT 'collaboration:' || c.id::text,
      'collaboration'::text, c.owner_id, c.post_id, c.created_at
    FROM public.post_collaborators c
    WHERE c.invited_user_id = auth.uid() AND c.status = 'pending'
  )
  SELECT e.event_id, e.kind, e.actor_id, e.post_id, e.created_at,
    jsonb_build_object(
      'id', actor.id,
      'username', actor.username,
      'display_name', actor.display_name,
      'avatar_url', actor.avatar_url
    ),
    EXISTS (
      SELECT 1 FROM public.notification_reads nr
      WHERE nr.user_id = auth.uid()
        AND nr.event_id = e.event_id
        AND nr.read_at >= e.created_at
    )
  FROM events e
  JOIN public.profiles actor ON actor.id = e.actor_id
  WHERE auth.uid() IS NOT NULL
    AND e.actor_id <> auth.uid()
    AND NOT public.is_blocked_between(auth.uid(), e.actor_id)
  ORDER BY e.created_at DESC
  LIMIT 100;
$$;
REVOKE ALL ON FUNCTION public.notification_activity() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notification_activity() TO authenticated;
