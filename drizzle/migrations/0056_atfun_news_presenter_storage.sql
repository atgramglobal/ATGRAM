-- Permanent public playback bucket for ATFUN AI news presenter videos.
-- Public access is read-only; only staff can upload, update, or delete objects.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'atfun-news-videos',
  'atfun-news-videos',
  true,
  52428800,
  array['video/mp4']::text[]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view ATFUN news presenter videos" on storage.objects;
create policy "Public can view ATFUN news presenter videos"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'atfun-news-videos');

drop policy if exists "Staff can upload ATFUN news presenter videos" on storage.objects;
create policy "Staff can upload ATFUN news presenter videos"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'atfun-news-videos'
  and public.is_staff(auth.uid())
);

drop policy if exists "Staff can update ATFUN news presenter videos" on storage.objects;
create policy "Staff can update ATFUN news presenter videos"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'atfun-news-videos'
  and public.is_staff(auth.uid())
)
with check (
  bucket_id = 'atfun-news-videos'
  and public.is_staff(auth.uid())
);

drop policy if exists "Staff can delete ATFUN news presenter videos" on storage.objects;
create policy "Staff can delete ATFUN news presenter videos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'atfun-news-videos'
  and public.is_staff(auth.uid())
);
