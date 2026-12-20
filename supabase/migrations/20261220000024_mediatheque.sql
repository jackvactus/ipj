-- GNOSIS 024 : médiathèque de l'établissement (images, vidéos, sons, documents).
-- Tout le personnel consulte ; le droit media.manage dépose, range et supprime.

insert into public.capabilities (code, label, domain) values
  ('media.manage', 'Médiathèque : déposer, ranger et supprimer les fichiers', 'Communication')
on conflict (code) do nothing;

insert into public.role_capabilities (role, capability) values
  ('director', 'media.manage'), ('director_of_studies', 'media.manage'), ('secretary', 'media.manage')
on conflict do nothing;

insert into public.erp_modules (code, label, phase, position) values ('mediatheque', 'Médiathèque', 1, 26)
on conflict (code) do nothing;
insert into public.module_capabilities (module, capability, kind) values ('mediatheque', 'media.manage', 'base')
on conflict do nothing;
-- Les établissements existants reçoivent le module, activé.
insert into public.establishment_modules (establishment_id, module)
select e.id, 'mediatheque' from public.establishments e
on conflict do nothing;

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  folder text not null default 'Général' check (char_length(btrim(folder)) between 1 and 60),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  path text not null unique check (path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,250}$'),
  mime text not null check (char_length(mime) between 3 and 120),
  kind text generated always as (case
    when mime like 'image/%' then 'image' when mime like 'video/%' then 'video'
    when mime like 'audio/%' then 'audio' else 'document' end) stored,
  size bigint not null check (size between 0 and 52428800),
  tags text[] not null default '{}' check (cardinality(tags) <= 20),
  description text check (description is null or char_length(description) <= 1000),
  favorite boolean not null default false,
  uploaded_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Le fichier est rangé dans le dossier de son établissement.
  check (split_part(path, '/', 1) = establishment_id::text)
);
create index media_assets_folder_idx on public.media_assets (establishment_id, folder);
select app_private.secure('media_assets', '{staff}', '{media.manage}', null, false, true);

-- Stockage privé : un dossier par établissement, lu par signature.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mediatheque', 'mediatheque', false, 52428800, array[
  'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml',
  'video/mp4', 'video/webm', 'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm',
  'application/pdf', 'text/plain', 'text/csv',
  'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy mediatheque_lecture on storage.objects for select to authenticated
  using (bucket_id = 'mediatheque' and (storage.foldername(name))[1] in (select x::text from public.my_staff_establishments() x));
create policy mediatheque_ajout on storage.objects for insert to authenticated
  with check (bucket_id = 'mediatheque' and (storage.foldername(name))[1] in (select x::text from public.est_with(array['media.manage']) x));
create policy mediatheque_modification on storage.objects for update to authenticated
  using (bucket_id = 'mediatheque' and (storage.foldername(name))[1] in (select x::text from public.est_with(array['media.manage']) x))
  with check (bucket_id = 'mediatheque' and (storage.foldername(name))[1] in (select x::text from public.est_with(array['media.manage']) x));
create policy mediatheque_suppression on storage.objects for delete to authenticated
  using (bucket_id = 'mediatheque' and (storage.foldername(name))[1] in (select x::text from public.est_with(array['media.manage']) x));
