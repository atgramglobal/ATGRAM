-- Complete the server-side Stories and Highlights schema used by the app.
-- Ensure story/highlight objects use the same private, owner-folder media bucket.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'media', 'media', false, NULL,
  ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif',
        'video/mp4','video/webm','video/quicktime']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = NULL,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "media signed-in read" ON storage.objects;
CREATE POLICY "media signed-in read" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'media');
DROP POLICY IF EXISTS "media own upload" ON storage.objects;
CREATE POLICY "media own upload" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text
  );
DROP POLICY IF EXISTS "media own update" ON storage.objects;
CREATE POLICY "media own update" ON storage.objects
  FOR UPDATE TO authenticated USING (
    bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text
  ) WITH CHECK (
    bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text
  );
DROP POLICY IF EXISTS "media own delete" ON storage.objects;
CREATE POLICY "media own delete" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Idempotent: safe when some or all of the older Drizzle migrations were already applied.

CREATE TABLE IF NOT EXISTS public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_path text NOT NULL CHECK (char_length(media_path) BETWEEN 1 AND 500),
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  caption text CHECK (caption IS NULL OR char_length(caption) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  CHECK (expires_at > created_at AND expires_at <= created_at + interval '24 hours 5 minutes')
);
CREATE INDEX IF NOT EXISTS stories_user_expires_idx ON public.stories (user_id, expires_at DESC);
GRANT SELECT, INSERT, DELETE ON public.stories TO authenticated;
ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "stories visible by profile access" ON public.stories;
CREATE POLICY "stories visible by profile access" ON public.stories
  FOR SELECT TO authenticated USING (expires_at > now() AND public.can_view_posts_of(user_id));
DROP POLICY IF EXISTS "stories own insert" ON public.stories;
CREATE POLICY "stories own insert" ON public.stories
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id AND NOT public.is_suspended(auth.uid())
    AND created_at <= now() AND expires_at > now()
    AND expires_at <= now() + interval '24 hours 5 minutes'
    AND media_path LIKE auth.uid()::text || '/stories/%'
  );
DROP POLICY IF EXISTS "stories own delete" ON public.stories;
CREATE POLICY "stories own delete" ON public.stories
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.story_views (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, viewer_id)
);
CREATE INDEX IF NOT EXISTS story_views_viewer_idx ON public.story_views (viewer_id, viewed_at DESC);
GRANT SELECT, INSERT ON public.story_views TO authenticated;
ALTER TABLE public.story_views ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "story views visible to viewer or owner" ON public.story_views;
CREATE POLICY "story views visible to viewer or owner" ON public.story_views FOR SELECT TO authenticated
  USING (auth.uid() = viewer_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid()));
DROP POLICY IF EXISTS "story views own insert" ON public.story_views;
CREATE POLICY "story views own insert" ON public.story_views FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = viewer_id AND EXISTS (
    SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.expires_at > now() AND public.can_view_posts_of(s.user_id)
  ));

CREATE TABLE IF NOT EXISTS public.story_reactions (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (emoji IN ('❤️', '😂', '🔥', '👏', '😮', '😢')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, user_id)
);
-- Keep the reaction constraint aligned with the complete emoji picker in StoryViewer.
ALTER TABLE public.story_reactions DROP CONSTRAINT IF EXISTS story_reactions_emoji_check;
ALTER TABLE public.story_reactions ADD CONSTRAINT story_reactions_emoji_check
  CHECK (emoji IN ('❤️', '😂', '🔥', '👏', '😮', '😢', '👍'));
GRANT SELECT, INSERT, DELETE ON public.story_reactions TO authenticated;
ALTER TABLE public.story_reactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "story reactions visible to viewer or owner" ON public.story_reactions;
CREATE POLICY "story reactions visible to viewer or owner" ON public.story_reactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid()));
DROP POLICY IF EXISTS "story reactions own insert" ON public.story_reactions;
CREATE POLICY "story reactions own insert" ON public.story_reactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_suspended(auth.uid()) AND EXISTS (
    SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.expires_at > now() AND public.can_view_posts_of(s.user_id)
  ));
DROP POLICY IF EXISTS "story reactions own delete" ON public.story_reactions;
CREATE POLICY "story reactions own delete" ON public.story_reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.story_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS story_replies_story_created_idx ON public.story_replies (story_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.story_replies TO authenticated;
ALTER TABLE public.story_replies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "story replies private to sender and owner" ON public.story_replies;
CREATE POLICY "story replies private to sender and owner" ON public.story_replies FOR SELECT TO authenticated
  USING (auth.uid() = sender_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid()));
DROP POLICY IF EXISTS "story replies own insert" ON public.story_replies;
CREATE POLICY "story replies own insert" ON public.story_replies FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = sender_id AND NOT public.is_suspended(auth.uid()) AND EXISTS (
    SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.expires_at > now()
      AND s.user_id <> auth.uid() AND public.can_view_posts_of(s.user_id)
  ));
DROP POLICY IF EXISTS "story replies sender delete" ON public.story_replies;
CREATE POLICY "story replies sender delete" ON public.story_replies FOR DELETE TO authenticated
  USING (auth.uid() = sender_id OR EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid()));

CREATE TABLE IF NOT EXISTS public.story_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 30),
  media_path text NOT NULL CHECK (media_path LIKE user_id::text || '/highlights/%'),
  media_type text NOT NULL CHECK (media_type IN ('image','video')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS story_highlights_profile_idx ON public.story_highlights (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.story_highlights TO authenticated;
ALTER TABLE public.story_highlights ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Highlights follow profile visibility" ON public.story_highlights;
CREATE POLICY "Highlights follow profile visibility" ON public.story_highlights FOR SELECT TO authenticated
  USING (public.can_view_posts_of(user_id));
DROP POLICY IF EXISTS "Users create their own highlights" ON public.story_highlights;
CREATE POLICY "Users create their own highlights" ON public.story_highlights FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND NOT public.is_suspended(auth.uid())
    AND media_path LIKE auth.uid()::text || '/highlights/%');
DROP POLICY IF EXISTS "Users delete their own highlights" ON public.story_highlights;
CREATE POLICY "Users delete their own highlights" ON public.story_highlights FOR DELETE TO authenticated
  USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.story_stickers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('poll','quiz','question')),
  prompt text NOT NULL CHECK (char_length(btrim(prompt)) BETWEEN 1 AND 180),
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_option integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (kind = 'question' AND jsonb_typeof(options) = 'array' AND jsonb_array_length(options) = 0 AND correct_option IS NULL)
    OR (kind IN ('poll','quiz') AND jsonb_typeof(options) = 'array' AND jsonb_array_length(options) BETWEEN 2 AND 4
      AND ((kind = 'poll' AND correct_option IS NULL) OR (kind = 'quiz' AND correct_option >= 0 AND correct_option < jsonb_array_length(options))))
  )
);
CREATE INDEX IF NOT EXISTS story_stickers_story_idx ON public.story_stickers (story_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.story_stickers TO authenticated;
ALTER TABLE public.story_stickers ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.story_sticker_responses (
  sticker_id uuid NOT NULL REFERENCES public.story_stickers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  choice_index integer,
  answer text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (sticker_id, user_id),
  CHECK ((choice_index IS NOT NULL AND answer IS NULL) OR (choice_index IS NULL AND answer IS NOT NULL AND char_length(btrim(answer)) BETWEEN 1 AND 500))
);
GRANT SELECT, INSERT, UPDATE ON public.story_sticker_responses TO authenticated;
ALTER TABLE public.story_sticker_responses ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_view_story_sticker(_story uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.stories s WHERE s.id = _story AND s.expires_at > now()
      AND public.can_view_posts_of(s.user_id) AND (s.user_id = _user OR NOT public.is_suspended(_user))
  );
$function$;
REVOKE ALL ON FUNCTION public.can_view_story_sticker(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_story_sticker(uuid, uuid) TO authenticated;

DROP POLICY IF EXISTS "Story stickers visible with their story" ON public.story_stickers;
CREATE POLICY "Story stickers visible with their story" ON public.story_stickers FOR SELECT TO authenticated
  USING (public.can_view_story_sticker(story_id, auth.uid()));
DROP POLICY IF EXISTS "Story owners create stickers" ON public.story_stickers;
CREATE POLICY "Story owners create stickers" ON public.story_stickers FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND NOT public.is_suspended(auth.uid()) AND EXISTS (
    SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid() AND s.expires_at > now()
  ));
DROP POLICY IF EXISTS "Story owners remove stickers" ON public.story_stickers;
CREATE POLICY "Story owners remove stickers" ON public.story_stickers FOR DELETE TO authenticated USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "Sticker responses visible to responder or story owner" ON public.story_sticker_responses;
CREATE POLICY "Sticker responses visible to responder or story owner" ON public.story_sticker_responses FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.story_stickers st WHERE st.id = sticker_id AND st.owner_id = auth.uid()));
DROP POLICY IF EXISTS "Viewers respond to active story stickers" ON public.story_sticker_responses;
CREATE POLICY "Viewers respond to active story stickers" ON public.story_sticker_responses FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND NOT public.is_suspended(auth.uid()) AND EXISTS (
    SELECT 1 FROM public.story_stickers st WHERE st.id = sticker_id AND st.owner_id <> auth.uid()
      AND public.can_view_story_sticker(st.story_id, auth.uid())
      AND ((st.kind = 'question' AND choice_index IS NULL AND answer IS NOT NULL)
        OR (st.kind IN ('poll','quiz') AND choice_index >= 0 AND choice_index < jsonb_array_length(st.options) AND answer IS NULL))
  ));
DROP POLICY IF EXISTS "Viewers update their own sticker response" ON public.story_sticker_responses;
CREATE POLICY "Viewers update their own sticker response" ON public.story_sticker_responses FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid() AND NOT public.is_suspended(auth.uid()) AND EXISTS (
    SELECT 1 FROM public.story_stickers st WHERE st.id = sticker_id AND st.owner_id <> auth.uid()
      AND public.can_view_story_sticker(st.story_id, auth.uid())
      AND ((st.kind = 'question' AND choice_index IS NULL AND answer IS NOT NULL)
        OR (st.kind IN ('poll','quiz') AND choice_index >= 0 AND choice_index < jsonb_array_length(st.options) AND answer IS NULL))
  ));

NOTIFY pgrst, 'reload schema';
