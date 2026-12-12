-- Persist profile links, connected social accounts and optional gender.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS profile_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS social_accounts jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS gender text;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_profile_links_is_array
    CHECK (jsonb_typeof(profile_links) = 'array'),
  ADD CONSTRAINT profiles_social_accounts_is_array
    CHECK (jsonb_typeof(social_accounts) = 'array');
