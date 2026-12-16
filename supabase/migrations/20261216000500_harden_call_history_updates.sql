-- Call participants may update call outcomes, but never rewrite participants or call identity.
REVOKE UPDATE ON public.call_history FROM authenticated;
GRANT UPDATE (status, answered_at, ended_at, duration_seconds)
  ON public.call_history TO authenticated;
