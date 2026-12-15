-- Promote trusted group members to admins with scoped moderation privileges.
ALTER TABLE public.group_members
  DROP CONSTRAINT IF EXISTS group_members_role_check;

ALTER TABLE public.group_members
  ADD CONSTRAINT group_members_role_check
  CHECK (role IN ('owner', 'admin', 'member'));

CREATE OR REPLACE FUNCTION public.is_group_admin(_conversation uuid, _user uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_conversations gc
    WHERE gc.id = _conversation AND gc.created_by = _user
  ) OR EXISTS (
    SELECT 1 FROM public.group_members gm
    WHERE gm.conversation_id = _conversation
      AND gm.user_id = _user
      AND gm.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_group_admin(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_group_admin(uuid, uuid) TO authenticated;

GRANT UPDATE (role) ON public.group_members TO authenticated;

DROP POLICY IF EXISTS "Creator adds initial group members" ON public.group_members;
DROP POLICY IF EXISTS "Group admins add members" ON public.group_members;
CREATE POLICY "Group admins add members"
ON public.group_members
FOR INSERT TO authenticated
WITH CHECK (public.is_group_admin(conversation_id, auth.uid()));

DROP POLICY IF EXISTS "Members leave or creator removes members" ON public.group_members;
DROP POLICY IF EXISTS "Members leave or admins remove members" ON public.group_members;
CREATE POLICY "Members leave or admins remove members"
ON public.group_members
FOR DELETE TO authenticated
USING (
  user_id = auth.uid()
  OR (
    public.is_group_admin(conversation_id, auth.uid())
    AND user_id <> auth.uid()
    AND (
      EXISTS (
        SELECT 1 FROM public.group_conversations gc
        WHERE gc.id = group_members.conversation_id
          AND gc.created_by = auth.uid()
      )
      OR role = 'member'
    )
  )
);

DROP POLICY IF EXISTS "Group owners assign member roles" ON public.group_members;
CREATE POLICY "Group owners assign member roles"
ON public.group_members
FOR UPDATE TO authenticated
USING (
  user_id <> auth.uid()
  AND role <> 'owner'
  AND EXISTS (
    SELECT 1 FROM public.group_conversations gc
    WHERE gc.id = group_members.conversation_id
      AND gc.created_by = auth.uid()
  )
)
WITH CHECK (
  user_id <> auth.uid()
  AND role IN ('admin', 'member')
  AND EXISTS (
    SELECT 1 FROM public.group_conversations gc
    WHERE gc.id = group_members.conversation_id
      AND gc.created_by = auth.uid()
  )
);

DROP POLICY IF EXISTS "Senders and group creators delete group messages" ON public.group_messages;
CREATE POLICY "Senders and group admins delete group messages"
ON public.group_messages
FOR DELETE TO authenticated
USING (
  public.is_group_member(conversation_id, auth.uid())
  AND (
    sender_id = auth.uid()
    OR public.is_group_admin(conversation_id, auth.uid())
  )
);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'group_members'
     ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.group_members;
  END IF;
END $$;

-- Admins can also remove stored media when moderating a message.
DROP POLICY IF EXISTS "Group admins delete group attachment media" ON storage.objects;
CREATE POLICY "Group admins delete group attachment media"
ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'media'
  AND EXISTS (
    SELECT 1
    FROM public.group_conversations gc
    WHERE gc.id::text = (storage.foldername(name))[2]
      AND public.is_group_admin(gc.id, auth.uid())
  )
);
