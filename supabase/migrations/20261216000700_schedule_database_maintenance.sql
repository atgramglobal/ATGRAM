-- Enable the database jobs already implemented by ATFUN.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'atfun-process-scheduled-messages'
  ) THEN
    PERFORM cron.schedule(
      'atfun-process-scheduled-messages',
      '* * * * *',
      'SELECT public.process_due_scheduled_messages();'
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'atfun-purge-expired-direct-messages'
  ) THEN
    PERFORM cron.schedule(
      'atfun-purge-expired-direct-messages',
      '*/10 * * * *',
      'SELECT public.purge_expired_direct_messages();'
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'atfun-purge-expired-comments'
  ) THEN
    PERFORM cron.schedule(
      'atfun-purge-expired-comments',
      '15 3 * * *',
      'SELECT public.purge_expired_comments();'
    );
  END IF;
END $$;
