-- Delivery and read receipts for direct messages.
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS delivered_at timestamptz,
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

-- A recipient may update only receipt columns, never message content or participants.
GRANT UPDATE (delivered_at, read_at) ON public.messages TO authenticated;

DROP POLICY IF EXISTS "messages recipient updates receipts" ON public.messages;
CREATE POLICY "messages recipient updates receipts"
ON public.messages
FOR UPDATE TO authenticated
USING (auth.uid() = recipient_id)
WITH CHECK (auth.uid() = recipient_id);

-- The messages table is already in supabase_realtime; UPDATE events now carry receipt changes.
