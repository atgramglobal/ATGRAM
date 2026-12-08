-- Reply-to support for group messages, constrained to the same conversation.
ALTER TABLE public.group_messages
  ADD COLUMN reply_to_message_id uuid REFERENCES public.group_messages(id) ON DELETE SET NULL;
CREATE INDEX group_messages_reply_to_idx ON public.group_messages(reply_to_message_id);

CREATE OR REPLACE FUNCTION public.validate_group_message_reply()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NEW.reply_to_message_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.group_messages parent
    WHERE parent.id = NEW.reply_to_message_id
      AND parent.conversation_id = NEW.conversation_id
  ) THEN
    RAISE EXCEPTION 'Reply target must belong to the same group conversation.';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER validate_group_message_reply_before_insert
BEFORE INSERT OR UPDATE OF reply_to_message_id, conversation_id
ON public.group_messages
FOR EACH ROW EXECUTE FUNCTION public.validate_group_message_reply();
