-- Group owners can rename their conversations; membership changes remain creator-controlled.
GRANT UPDATE ON public.group_conversations TO authenticated;

CREATE POLICY "Group creators update conversation details"
ON public.group_conversations
FOR UPDATE TO authenticated
USING (created_by = auth.uid())
WITH CHECK (created_by = auth.uid() AND char_length(btrim(title)) BETWEEN 1 AND 80);

-- Keep group membership inserts restricted to the creator/owner.
-- The existing self-leave and creator-removal policy remains in force.
