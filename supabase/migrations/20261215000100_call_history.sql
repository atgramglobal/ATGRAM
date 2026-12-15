-- Persistent call history for both participants.
create table if not exists public.call_history (
  id uuid primary key,
  caller_id uuid not null references auth.users(id) on delete cascade,
  receiver_id uuid not null references auth.users(id) on delete cascade,
  call_type text not null check (call_type in ('audio', 'video')),
  status text not null default 'ringing'
    check (status in ('ringing', 'answered', 'declined', 'missed', 'completed', 'failed')),
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  ended_at timestamptz,
  duration_seconds integer not null default 0 check (duration_seconds >= 0)
);

create index if not exists call_history_caller_created_idx
  on public.call_history (caller_id, created_at desc);
create index if not exists call_history_receiver_created_idx
  on public.call_history (receiver_id, created_at desc);

alter table public.call_history enable row level security;

drop policy if exists "Call participants can read their history" on public.call_history;
create policy "Call participants can read their history"
  on public.call_history for select to authenticated
  using (auth.uid() = caller_id or auth.uid() = receiver_id);

drop policy if exists "Caller can create call history" on public.call_history;
create policy "Caller can create call history"
  on public.call_history for insert to authenticated
  with check (auth.uid() = caller_id);

drop policy if exists "Call participants can update their history" on public.call_history;
create policy "Call participants can update their history"
  on public.call_history for update to authenticated
  using (auth.uid() = caller_id or auth.uid() = receiver_id)
  with check (auth.uid() = caller_id or auth.uid() = receiver_id);

grant select, insert, update on public.call_history to authenticated;
