ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS reel_effect text NOT NULL DEFAULT 'none';

ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_reel_effect_check;

ALTER TABLE public.posts
  ADD CONSTRAINT posts_reel_effect_check
  CHECK (reel_effect IN ('none', 'vivid', 'warm', 'cool', 'mono', 'soft', 'dramatic', 'fade'));
