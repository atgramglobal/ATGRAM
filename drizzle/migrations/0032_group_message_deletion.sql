-- Allow a sender to delete their own group message and the group creator to moderate.
GRANT DELETE ON public.group_messages TO authenticated;

CREATE POLICY "Senders and group creators delete group messages"
ON public.group_messages
FOR DELETE TO authenticated
USING (
  public.is_group_member(conversation_id, auth.uid())
  AND (
    sender_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.group_conversations gc
      WHERE gc.id = group_messages.conversation_id
        AND gc.created_by = auth.uid()
    )
  )
);
