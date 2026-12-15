-- Scheduled text messages for private and group chats.
CREATE TABLE public.scheduled_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  conversation_id uuid REFERENCES public.group_conversations(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  scheduled_for timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'cancelled', 'failed')),
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT scheduled_message_target_check CHECK (
    (recipient_id IS NOT NULL AND conversation_id IS NULL AND recipient_id <> sender_id)
    OR (recipient_id IS NULL AND conversation_id IS NOT NULL)
  ),
  CONSTRAINT scheduled_message_future_check CHECK (scheduled_for > created_at)
);
CREATE INDEX scheduled_messages_due_idx ON public.scheduled_messages(scheduled_for)
  WHERE status = 'pending';
CREATE INDEX scheduled_messages_sender_idx ON public.scheduled_messages(sender_id, scheduled_for DESC);
GRANT SELECT, INSERT, DELETE ON public.scheduled_messages TO authenticated;
GRANT ALL ON public.scheduled_messages TO service_role;
ALTER TABLE public.scheduled_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their scheduled messages" ON public.scheduled_messages
  FOR SELECT TO authenticated USING (sender_id = auth.uid());
CREATE POLICY "Users schedule their own messages" ON public.scheduled_messages
  FOR INSERT TO authenticated WITH CHECK (
    sender_id = auth.uid()
    AND NOT public.is_suspended(auth.uid())
    AND scheduled_for > now()
    AND scheduled_for <= now() + interval '30 days'
    AND (
      (recipient_id IS NOT NULL AND conversation_id IS NULL)
      OR (recipient_id IS NULL AND conversation_id IS NOT NULL
          AND public.is_group_member(conversation_id, auth.uid()))
    )
  );
CREATE POLICY "Users cancel their pending scheduled messages" ON public.scheduled_messages
  FOR DELETE TO authenticated USING (sender_id = auth.uid() AND status = 'pending');

CREATE OR REPLACE FUNCTION public.process_due_scheduled_messages()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE item public.scheduled_messages%ROWTYPE;
        processed integer := 0;
BEGIN
  FOR item IN
    SELECT * FROM public.scheduled_messages
    WHERE status = 'pending' AND scheduled_for <= now()
    ORDER BY scheduled_for
    FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      IF public.is_suspended(item.sender_id) THEN
        UPDATE public.scheduled_messages SET status = 'failed' WHERE id = item.id;
      ELSIF item.recipient_id IS NOT NULL THEN
        INSERT INTO public.messages (sender_id, recipient_id, body)
        VALUES (item.sender_id, item.recipient_id, item.body);
        UPDATE public.scheduled_messages
          SET status = 'sent', sent_at = now() WHERE id = item.id;
      ELSIF public.is_group_member(item.conversation_id, item.sender_id) THEN
        INSERT INTO public.group_messages (conversation_id, sender_id, body)
        VALUES (item.conversation_id, item.sender_id, item.body);
        UPDATE public.scheduled_messages
          SET status = 'sent', sent_at = now() WHERE id = item.id;
      ELSE
        UPDATE public.scheduled_messages SET status = 'failed' WHERE id = item.id;
      END IF;
      processed := processed + 1;
    EXCEPTION WHEN OTHERS THEN
      UPDATE public.scheduled_messages SET status = 'failed' WHERE id = item.id;
      processed := processed + 1;
    END;
  END LOOP;
  RETURN processed;
END;
$$;
REVOKE ALL ON FUNCTION public.process_due_scheduled_messages() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_due_scheduled_messages() TO service_role;

-- Run once per minute where Supabase pg_cron is available.
DO $$
DECLARE job_exists boolean;
BEGIN
  IF to_regclass('cron.job') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM cron.job WHERE jobname = $1)'
      INTO job_exists USING 'atfun-process-scheduled-messages';
    IF NOT job_exists THEN
      EXECUTE 'SELECT cron.schedule($1, $2, $3)'
        USING 'atfun-process-scheduled-messages', '* * * * *',
          'SELECT public.process_due_scheduled_messages();';
    END IF;
  END IF;
END $$;
