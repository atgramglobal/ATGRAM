ALTER TABLE public.posts ADD COLUMN post_type text NOT NULL DEFAULT 'media', ADD COLUMN bg_gradient text;
ALTER TABLE public.posts ADD CONSTRAINT posts_type_check CHECK (post_type IN ('media', 'text'));
ALTER TABLE public.posts ADD CONSTRAINT posts_text_content_check CHECK (post_type <> 'text' OR (image_url = '' AND caption IS NOT NULL AND length(btrim(caption)) > 0 AND char_length(caption) <= 2200));
ALTER TABLE public.posts ADD CONSTRAINT posts_gradient_check CHECK (bg_gradient IS NULL OR (post_type = 'text' AND bg_gradient IN ('purple', 'blue', 'emerald', 'sunset') AND char_length(caption) < 150));
COMMENT ON COLUMN public.posts.image_url IS 'Private media path; empty string for text-only posts.';