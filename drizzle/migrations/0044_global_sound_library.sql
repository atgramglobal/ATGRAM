-- Global ATFUN sound catalogue and per-post sound attribution.
-- Uploaded audio stays in the existing private media bucket. New uploads remain
-- pending until a rights review approves the sound for its declared territories.

CREATE TABLE public.sounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  sound_type text NOT NULL CHECK (sound_type IN ('music', 'voice', 'nature', 'effect', 'other')),
  audio_path text NOT NULL CHECK (audio_path LIKE user_id::text || '/sounds/%'),
  duration_ms integer CHECK (duration_ms IS NULL OR duration_ms BETWEEN 1 AND 600000),
  is_original boolean NOT NULL DEFAULT false,
  rights_confirmed boolean NOT NULL DEFAULT false,
  rights_territories text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'disabled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sounds_rights_confirmation CHECK (rights_confirmed = true)
);

CREATE INDEX sounds_discovery_idx ON public.sounds (status, sound_type, created_at DESC);
CREATE INDEX sounds_owner_idx ON public.sounds (user_id, created_at DESC);

ALTER TABLE public.sounds ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sounds TO authenticated;

CREATE POLICY "approved sounds and own uploads are visible"
ON public.sounds FOR SELECT TO authenticated
USING (status = 'approved' OR user_id = auth.uid());

CREATE POLICY "users submit rights-confirmed sounds for review"
ON public.sounds FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND status = 'pending'
  AND rights_confirmed = true
  AND audio_path LIKE auth.uid()::text || '/sounds/%'
);

CREATE POLICY "owners can edit pending sound submissions"
ON public.sounds FOR UPDATE TO authenticated
USING (user_id = auth.uid() AND status = 'pending')
WITH CHECK (
  user_id = auth.uid()
  AND status = 'pending'
  AND rights_confirmed = true
  AND audio_path LIKE auth.uid()::text || '/sounds/%'
);

CREATE POLICY "owners can remove pending sound submissions"
ON public.sounds FOR DELETE TO authenticated
USING (user_id = auth.uid() AND status = 'pending');

CREATE TABLE public.post_sounds (
  post_id uuid PRIMARY KEY REFERENCES public.posts(id) ON DELETE CASCADE,
  sound_id uuid NOT NULL REFERENCES public.sounds(id) ON DELETE RESTRICT,
  clip_start_ms integer NOT NULL DEFAULT 0 CHECK (clip_start_ms >= 0),
  clip_end_ms integer CHECK (clip_end_ms IS NULL OR clip_end_ms > clip_start_ms),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX post_sounds_sound_idx ON public.post_sounds (sound_id);

ALTER TABLE public.post_sounds ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_sounds TO authenticated;

CREATE POLICY "post sounds follow post visibility"
ON public.post_sounds FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id));

CREATE POLICY "post owners attach approved or own sounds"
ON public.post_sounds FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.sounds s
    WHERE s.id = sound_id
      AND (s.status = 'approved' OR s.user_id = auth.uid())
  )
);

CREATE POLICY "post owners update their sound selection"
ON public.post_sounds FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid()))
WITH CHECK (
  EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.sounds s
    WHERE s.id = sound_id
      AND (s.status = 'approved' OR s.user_id = auth.uid())
  )
);

CREATE POLICY "post owners remove their sound selection"
ON public.post_sounds FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid()));
