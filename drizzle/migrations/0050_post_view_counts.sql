-- Count authenticated views for every post type, including photos, text posts and videos.
create table if not exists public.post_views (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  constraint post_views_post_viewer_unique unique (post_id, viewer_id)
);

create index if not exists post_views_post_id_idx on public.post_views(post_id);

alter table public.post_views enable row level security;

-- Viewers may register only their own view. Counts are exposed through the RPCs below.
drop policy if exists "Users can record their own post views" on public.post_views;
create policy "Users can record their own post views"
  on public.post_views for insert to authenticated
  with check (viewer_id = auth.uid());

create or replace function public.get_post_view_counts(p_post_ids uuid[])
returns table(post_id uuid, view_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, count(pv.id)::bigint
  from public.posts p
  left join public.post_views pv on pv.post_id = p.id
  where p.id = any(coalesce(p_post_ids, '{}'::uuid[]))
  group by p.id;
$$;

create or replace function public.record_post_view(p_post_id uuid)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_viewer uuid := auth.uid();
  v_owner uuid;
  v_count bigint;
begin
  if v_viewer is null then
    raise exception 'Authentication required';
  end if;

  select user_id into v_owner
  from public.posts
  where id = p_post_id;

  if v_owner is null then
    raise exception 'Post not found';
  end if;

  -- A creator's own visit does not inflate their public view count.
  if v_owner <> v_viewer then
    insert into public.post_views(post_id, viewer_id)
    values (p_post_id, v_viewer)
    on conflict (post_id, viewer_id) do nothing;
  end if;

  select count(*) into v_count
  from public.post_views
  where post_id = p_post_id;

  return v_count;
end;
$$;

revoke all on function public.get_post_view_counts(uuid[]) from public;
revoke all on function public.record_post_view(uuid) from public;
grant execute on function public.get_post_view_counts(uuid[]) to authenticated;
grant execute on function public.record_post_view(uuid) to authenticated;
