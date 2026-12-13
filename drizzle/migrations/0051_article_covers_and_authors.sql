-- Add optional cover artwork and author attribution to uploaded articles.
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS cover_image_path text,
  ADD COLUMN IF NOT EXISTS author_name text;

ALTER TABLE public.articles
  ADD CONSTRAINT articles_author_name_length_check
  CHECK (author_name IS NULL OR char_length(author_name) <= 120);
