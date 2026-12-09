CREATE TABLE public.post_music (
  post_id uuid PRIMARY KEY REFERENCES public.posts(id) ON DELETE CASCADE,
  track_title text NOT NULL CHECK (char_length(track_title) BETWEEN 1 AND 120),
  artist_name text NOT NULL CHECK (char_length(artist_name) BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.post_music TO authenticated;
ALTER TABLE public.post_music ENABLE ROW LEVEL SECURITY;

CREATE POLICY "post music visible with post" ON public.post_music
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id));

CREATE POLICY "post owner manages music" ON public.post_music
FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.user_id = auth.uid()));
