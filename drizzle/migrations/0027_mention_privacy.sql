-- Let each member control who can trigger @mention notifications.
ALTER TABLE public.profiles
  ADD COLUMN mention_privacy text NOT NULL DEFAULT 'everyone'
  CHECK (mention_privacy IN ('everyone', 'followers', 'nobody'));

-- Rebuild the notification activity function with the recipient's privacy choice.
-- The function remains SECURITY INVOKER so post/profile RLS continues to apply.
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
    SELECT
      'like:' || l.post_id::text || ':' || l.user_id::text AS event_id,
      'like'::text AS kind,
      l.user_id AS actor_id,
      l.post_id,
      l.created_at
    FROM public.likes l
    JOIN public.posts p ON p.id = l.post_id
    WHERE p.user_id = auth.uid()

    UNION ALL

    SELECT
      'comment:' || c.id::text,
      'comment'::text,
      c.user_id,
      c.post_id,
      c.created_at
    FROM public.comments c
    JOIN public.posts p ON p.id = c.post_id
    WHERE p.user_id = auth.uid()

    UNION ALL

    SELECT
      'follow:' || f.follower_id::text,
      'follow'::text,
      f.follower_id,
      NULL::uuid,
      f.created_at
    FROM public.follows f
    WHERE f.following_id = auth.uid()

    UNION ALL

    SELECT
      'request:' || r.requester_id::text,
      'request'::text,
      r.requester_id,
      NULL::uuid,
      r.created_at
    FROM public.follow_requests r
    WHERE r.target_id = auth.uid()

    UNION ALL

    SELECT DISTINCT
      'mention:' || p.id::text || ':' || mentioned.id::text,
      'mention'::text,
      p.user_id,
      p.id,
      p.created_at
    FROM public.posts p
    CROSS JOIN LATERAL regexp_matches(
      coalesce(p.caption, ''),
      '(^|[^a-zA-Z0-9_])@([a-zA-Z0-9_]{2,20})',
      'g'
    ) AS matches(parts)
    JOIN public.profiles mentioned
      ON lower(mentioned.username) = lower(matches.parts[2])
    WHERE mentioned.id = auth.uid()
      AND p.user_id <> auth.uid()
      AND (
        coalesce(mentioned.mention_privacy, 'everyone') = 'everyone'
        OR (
          mentioned.mention_privacy = 'followers'
          AND EXISTS (
            SELECT 1 FROM public.follows f
            WHERE f.follower_id = p.user_id
              AND f.following_id = mentioned.id
          )
        )
      )
  )
  SELECT
    e.event_id,
    e.kind,
    e.actor_id,
    e.post_id,
    e.created_at,
    jsonb_build_object(
      'id', actor.id,
      'username', actor.username,
      'display_name', actor.display_name,
      'avatar_url', actor.avatar_url
    ),
    EXISTS (
      SELECT 1
      FROM public.notification_reads nr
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
