-- Identité visuelle du site public : logo réglable depuis Administration → Paramètres.
alter table public.site_settings
  add column if not exists logo_path text
  check (logo_path is null or logo_path ~ '^site/[A-Za-z0-9._-]{1,250}$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-branding', 'site-branding', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

create policy site_branding_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'site-branding');

create policy site_branding_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-branding' and name like 'site/%' and public.is_admin());

create policy site_branding_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'site-branding' and public.is_admin())
  with check (bucket_id = 'site-branding' and name like 'site/%' and public.is_admin());

create policy site_branding_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-branding' and public.is_admin());
