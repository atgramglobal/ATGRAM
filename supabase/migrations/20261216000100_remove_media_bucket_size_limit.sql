-- Remove the bucket-specific size cap for user-uploaded photos and videos.
-- Supabase project-wide upload limits and available storage quotas still apply.
UPDATE storage.buckets
SET file_size_limit = NULL
WHERE id = 'media';
