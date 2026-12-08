-- Interactive Story stickers: polls, quizzes and question prompts.
CREATE TABLE public.story_stickers (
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
    OR
    (kind IN ('poll','quiz') AND jsonb_typeof(options) = 'array' AND jsonb_array_length(options) BETWEEN 2 AND 4
      AND (SELECT true) AND (kind = 'poll' AND correct_option IS NULL OR kind = 'quiz' AND correct_option >= 0 AND correct_option < jsonb_array_length(options)))
  )
);
CREATE INDEX story_stickers_story_idx ON public.story_stickers (story_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.story_stickers TO authenticated;
GRANT ALL ON public.story_stickers TO service_role;
ALTER TABLE public.story_stickers ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.story_sticker_responses (
  sticker_id uuid NOT NULL REFERENCES public.story_stickers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  choice_index integer,
  answer text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (sticker_id, user_id),
  CHECK ((choice_index IS NOT NULL AND answer IS NULL) OR (choice_index IS NULL AND answer IS NOT NULL AND char_length(btrim(answer)) BETWEEN 1 AND 500))
);
GRANT SELECT, INSERT, UPDATE ON public.story_sticker_responses TO authenticated;
GRANT ALL ON public.story_sticker_responses TO service_role;
ALTER TABLE public.story_sticker_responses ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_view_story_sticker(_story uuid, _user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $sticker$
  SELECT EXISTS (
    SELECT 1 FROM public.stories s
    WHERE s.id = _story AND s.expires_at > now()
      AND public.can_view_posts_of(s.user_id)
      AND (s.user_id = _user OR NOT public.is_suspended(_user))
  );
$sticker$;
REVOKE ALL ON FUNCTION public.can_view_story_sticker(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_view_story_sticker(uuid, uuid) TO authenticated;

CREATE POLICY "Story stickers visible with their story"
  ON public.story_stickers FOR SELECT TO authenticated
  USING (public.can_view_story_sticker(story_id, auth.uid()));
CREATE POLICY "Story owners create stickers"
  ON public.story_stickers FOR INSERT TO authenticated
  WITH CHECK (
    owner_id = auth.uid() AND NOT public.is_suspended(auth.uid())
    AND EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id AND s.user_id = auth.uid() AND s.expires_at > now())
  );
CREATE POLICY "Story owners remove stickers"
  ON public.story_stickers FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

CREATE POLICY "Sticker responses visible to responder or story owner"
  ON public.story_sticker_responses FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.story_stickers st WHERE st.id = sticker_id AND st.owner_id = auth.uid())
  );
CREATE POLICY "Viewers respond to active story stickers"
  ON public.story_sticker_responses FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid() AND NOT public.is_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.story_stickers st
      WHERE st.id = sticker_id AND st.owner_id <> auth.uid()
        AND public.can_view_story_sticker(st.story_id, auth.uid())
        AND (
          (st.kind = 'question' AND choice_index IS NULL AND answer IS NOT NULL)
          OR (st.kind IN ('poll','quiz') AND choice_index >= 0 AND choice_index < jsonb_array_length(st.options) AND answer IS NULL)
        )
    )
  );
CREATE POLICY "Viewers update their own sticker response"
  ON public.story_sticker_responses FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (
    user_id = auth.uid() AND NOT public.is_suspended(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.story_stickers st
      WHERE st.id = sticker_id AND st.owner_id <> auth.uid()
        AND public.can_view_story_sticker(st.story_id, auth.uid())
        AND (
          (st.kind = 'question' AND choice_index IS NULL AND answer IS NOT NULL)
          OR (st.kind IN ('poll','quiz') AND choice_index >= 0 AND choice_index < jsonb_array_length(st.options) AND answer IS NULL)
        )
    )
  );
