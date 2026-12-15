-- Secure media attachments for public and private community discussions.
CREATE TABLE public.community_post_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id uuid NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  storage_path text NOT NULL UNIQUE,
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 180),
  mime_type text NOT NULL CHECK (mime_type IN (
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm', 'video/quicktime',
    'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4',
    'application/pdf'
  )),
  file_size bigint NOT NULL CHECK (file_size BETWEEN 1 AND 20971520),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT community_post_attachments_author_path_check
    CHECK (storage_path LIKE user_id::text || '/' || community_id::text || '/%')
);
CREATE INDEX community_post_attachments_post_idx
  ON public.community_post_attachments(post_id, created_at);
CREATE INDEX community_post_attachments_community_idx
  ON public.community_post_attachments(community_id, created_at);
GRANT SELECT, INSERT, DELETE ON public.community_post_attachments TO authenticated;
ALTER TABLE public.community_post_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Community members and public viewers read discussion attachments"
ON public.community_post_attachments
FOR SELECT TO authenticated
USING (
  public.is_community_public(community_id)
  OR public.is_community_member(community_id, auth.uid())
);

CREATE POLICY "Active community members attach files to their own posts"
ON public.community_post_attachments
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND NOT public.is_suspended(auth.uid())
  AND public.is_community_member(community_id, auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.community_posts p
    WHERE p.id = post_id
      AND p.community_id = community_post_attachments.community_id
      AND p.user_id = auth.uid()
  )
);

CREATE POLICY "Authors remove their own community attachments"
ON public.community_post_attachments
FOR DELETE TO authenticated
USING (user_id = auth.uid());

-- Exclude private community attachment objects from the generic signed-in media read.
DROP POLICY IF EXISTS "media signed-in read" ON storage.objects;
CREATE POLICY "media signed-in read"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND NOT EXISTS (
    SELECT 1 FROM public.direct_message_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.group_message_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.community_post_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
  )
);

CREATE POLICY "Community discussion participants read attachment media"
ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'media'
  AND EXISTS (
    SELECT 1
    FROM public.community_post_attachments attachment
    WHERE attachment.storage_path = storage.objects.name
      AND (storage.foldername(storage.objects.name))[1] = attachment.user_id::text
      AND (storage.foldername(storage.objects.name))[2] = attachment.community_id::text
      AND (
        public.is_community_public(attachment.community_id)
        OR public.is_community_member(attachment.community_id, auth.uid())
      )
  )
);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'community_post_attachments'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.community_post_attachments;
  END IF;
END $$;
