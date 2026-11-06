ALTER TABLE public.posts ADD COLUMN location text;
ALTER TABLE public.posts ADD CONSTRAINT posts_location_length CHECK (location IS NULL OR (char_length(btrim(location)) BETWEEN 1 AND 120));
CREATE INDEX posts_location_idx ON public.posts(location) WHERE location IS NOT NULL;