ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS reel_speed numeric(3,2) NOT NULL DEFAULT 1;

ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_reel_speed_check;

ALTER TABLE public.posts
  ADD CONSTRAINT posts_reel_speed_check
  CHECK (reel_speed IN (0.5, 0.75, 1, 1.25, 1.5, 2, 3));
