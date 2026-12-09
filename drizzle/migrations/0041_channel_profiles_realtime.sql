-- Channel profile images and realtime broadcasts/comments/follower updates.
ALTER TABLE public.channels
  ADD COLUMN avatar_path text;

ALTER TABLE public.channels
  ADD CONSTRAINT channels_avatar_path_check
  CHECK (
    avatar_path IS NULL
    OR avatar_path LIKE owner_id::text || '/channels/' || id::text || '/avatar-%'
  );

CREATE INDEX channels_owner_idx ON public.channels (owner_id, created_at DESC);

DO $$
DECLARE
  table_name text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH table_name IN ARRAY ARRAY[
      'channels',
      'channel_follows',
      'channel_posts',
      'channel_post_comments'
    ]
    LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = table_name
      ) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', table_name);
      END IF;
    END LOOP;
  END IF;
END
$$;
