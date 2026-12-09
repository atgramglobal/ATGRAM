-- Allow public channel broadcasts to include one photo or voice recording.
ALTER TABLE public.channel_posts
  ADD COLUMN media_path text,
  ADD COLUMN media_type text;

ALTER TABLE public.channel_posts
  ALTER COLUMN body SET DEFAULT '';

ALTER TABLE public.channel_posts
  DROP CONSTRAINT IF EXISTS channel_posts_body_check;

ALTER TABLE public.channel_posts
  ADD CONSTRAINT channel_posts_body_length_check
    CHECK (char_length(body) <= 2000),
  ADD CONSTRAINT channel_posts_media_type_check
    CHECK (media_type IS NULL OR media_type IN ('image', 'audio')),
  ADD CONSTRAINT channel_posts_media_pair_check
    CHECK ((media_path IS NULL AND media_type IS NULL) OR (media_path IS NOT NULL AND media_type IS NOT NULL)),
  ADD CONSTRAINT channel_posts_body_or_media_check
    CHECK (char_length(btrim(body)) > 0 OR media_path IS NOT NULL),
  ADD CONSTRAINT channel_posts_media_path_check
    CHECK (media_path IS NULL OR media_path LIKE author_id::text || '/channels/' || channel_id::text || '/%');

CREATE INDEX channel_posts_media_idx ON public.channel_posts (channel_id, created_at DESC)
  WHERE media_path IS NOT NULL;
