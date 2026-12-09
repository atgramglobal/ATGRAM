-- Native public channels with owner-controlled broadcasts and follower-only comments.
CREATE TABLE public.channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  handle text NOT NULL CHECK (handle ~ '^[a-z0-9_.]{3,20}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 40),
  about text NOT NULL DEFAULT '' CHECK (char_length(about) <= 160),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX channels_handle_lower_uidx ON public.channels (lower(handle));
CREATE INDEX channels_created_idx ON public.channels (created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.channels TO authenticated;
GRANT ALL ON public.channels TO service_role;
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.channel_follows (
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (channel_id, follower_id)
);
CREATE INDEX channel_follows_follower_idx ON public.channel_follows (follower_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.channel_follows TO authenticated;
GRANT ALL ON public.channel_follows TO service_role;
ALTER TABLE public.channel_follows ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.channel_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, channel_id)
);
CREATE INDEX channel_posts_feed_idx ON public.channel_posts (channel_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.channel_posts TO authenticated;
GRANT ALL ON public.channel_posts TO service_role;
ALTER TABLE public.channel_posts ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.channel_post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  channel_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT channel_post_comments_post_channel_fkey
    FOREIGN KEY (post_id, channel_id)
    REFERENCES public.channel_posts(id, channel_id) ON DELETE CASCADE
);
CREATE INDEX channel_post_comments_feed_idx ON public.channel_post_comments (post_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.channel_post_comments TO authenticated;
GRANT ALL ON public.channel_post_comments TO service_role;
ALTER TABLE public.channel_post_comments ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_channel_owner(_channel uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.channels c WHERE c.id = _channel AND c.owner_id = _user
  );
$function$;
REVOKE ALL ON FUNCTION public.is_channel_owner(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_channel_owner(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_channel_follower(_channel uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.channel_follows f WHERE f.channel_id = _channel AND f.follower_id = _user
  );
$function$;
REVOKE ALL ON FUNCTION public.is_channel_follower(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_channel_follower(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.is_public_channel(_channel uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $function$
  SELECT EXISTS (SELECT 1 FROM public.channels c WHERE c.id = _channel);
$function$;
REVOKE ALL ON FUNCTION public.is_public_channel(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_public_channel(uuid) TO authenticated;

CREATE POLICY "Public channels are discoverable"
  ON public.channels FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users create their own public channels"
  ON public.channels FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Channel owners update their channels"
  ON public.channels FOR UPDATE TO authenticated
  USING (owner_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() AND NOT public.is_suspended(auth.uid()));
CREATE POLICY "Channel owners delete their channels"
  ON public.channels FOR DELETE TO authenticated USING (owner_id = auth.uid());

CREATE POLICY "Channel follows are visible to signed-in users"
  ON public.channel_follows FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users follow public channels"
  ON public.channel_follows FOR INSERT TO authenticated
  WITH CHECK (
    follower_id = auth.uid()
    AND NOT public.is_suspended(auth.uid())
    AND NOT public.is_channel_owner(channel_id, auth.uid())
  );
CREATE POLICY "Users unfollow channels"
  ON public.channel_follows FOR DELETE TO authenticated USING (follower_id = auth.uid());

CREATE POLICY "Public channel broadcasts are readable"
  ON public.channel_posts FOR SELECT TO authenticated USING (public.is_public_channel(channel_id));
CREATE POLICY "Channel owners publish broadcasts"
  ON public.channel_posts FOR INSERT TO authenticated
  WITH CHECK (
    author_id = auth.uid()
    AND public.is_channel_owner(channel_id, auth.uid())
    AND NOT public.is_suspended(auth.uid())
  );
CREATE POLICY "Channel owners remove broadcasts"
  ON public.channel_posts FOR DELETE TO authenticated
  USING (author_id = auth.uid() AND public.is_channel_owner(channel_id, auth.uid()));

CREATE POLICY "Public channel comments are readable"
  ON public.channel_post_comments FOR SELECT TO authenticated
  USING (public.is_public_channel(channel_id));
CREATE POLICY "Followers and owners comment on broadcasts"
  ON public.channel_post_comments FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND NOT public.is_suspended(auth.uid())
    AND (
      public.is_channel_owner(channel_id, auth.uid())
      OR public.is_channel_follower(channel_id, auth.uid())
    )
  );
CREATE POLICY "Authors and channel owners remove comments"
  ON public.channel_post_comments FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_channel_owner(channel_id, auth.uid())
  );
