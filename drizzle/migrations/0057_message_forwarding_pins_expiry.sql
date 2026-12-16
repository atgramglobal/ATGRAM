-- Forwarding, personal message pins and expiring direct messages.
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;

CREATE INDEX IF NOT EXISTS messages_expires_at_idx
  ON public.messages (expires_at)
  WHERE expires_at IS NOT NULL;

-- Restrictive policy combines with the existing participant-read policy.
DROP POLICY IF EXISTS "hide expired direct messages" ON public.messages;
CREATE POLICY "hide expired direct messages"
ON public.messages
AS RESTRICTIVE
FOR SELECT TO authenticated
USING (expires_at IS NULL OR expires_at > now());

CREATE TABLE IF NOT EXISTS public.message_pins (
  message_id uuid NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id)
);

GRANT SELECT, INSERT, DELETE ON public.message_pins TO authenticated;
ALTER TABLE public.message_pins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "chat participants read message pins" ON public.message_pins;
CREATE POLICY "chat participants read message pins"
ON public.message_pins
FOR SELECT TO authenticated
USING (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_id
      AND auth.uid() IN (m.sender_id, m.recipient_id)
  )
);

DROP POLICY IF EXISTS "users pin messages in their chats" ON public.message_pins;
CREATE POLICY "users pin messages in their chats"
ON public.message_pins
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM public.messages m
    WHERE m.id = message_id
      AND auth.uid() IN (m.sender_id, m.recipient_id)
      AND (m.expires_at IS NULL OR m.expires_at > now())
  )
);

DROP POLICY IF EXISTS "users unpin their own messages" ON public.message_pins;
CREATE POLICY "users unpin their own messages"
ON public.message_pins
FOR DELETE TO authenticated
USING (user_id = auth.uid());

-- Scheduled cleanup is enabled automatically where pg_cron is installed.
CREATE OR REPLACE FUNCTION public.purge_expired_direct_messages()
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count bigint;
BEGIN
  DELETE FROM public.messages
  WHERE expires_at IS NOT NULL AND expires_at <= now();
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

REVOKE ALL ON FUNCTION public.purge_expired_direct_messages() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_expired_direct_messages() TO service_role;

DO $$
DECLARE
  job_exists boolean;
BEGIN
  IF to_regclass('cron.job') IS NOT NULL THEN
    EXECUTE 'SELECT EXISTS (SELECT 1 FROM cron.job WHERE jobname = $1)'
      INTO job_exists
      USING 'atfun-purge-expired-direct-messages';
    IF NOT job_exists THEN
      EXECUTE 'SELECT cron.schedule($1, $2, $3)'
        USING
          'atfun-purge-expired-direct-messages',
          '*/10 * * * *',
          'SELECT public.purge_expired_direct_messages();';
    END IF;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'message_pins'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.message_pins;
    END IF;
  END IF;
END $$;
