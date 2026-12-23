-- 026 : site de l'Institut Polytechnique Jameson (IPJ).
-- 1. Emplacements photo du site vitrine, garnis depuis la plateforme (ERP → Site public → Photos).
-- 2. Cours en ligne de l'IPJ, publiés sur le site et proposés dans les tableaux de bord.
-- 3. Coordonnées de l'IPJ par défaut, sans écraser ce qui a déjà été saisi.
-- Une seule règle d'écriture, comme pour le reste du site : public.can_edit_site().

-- ─── 1. Photos du site ────────────────────────────────────────────────
-- Chaque photo occupe un emplacement (« accueil », « atelier », « galerie »…).
-- Un emplacement simple affiche sa première photo ; la galerie les affiche toutes.
-- Tant qu'un emplacement est vide, le site garde son visuel d'origine.
create table public.site_photos (
  id uuid primary key default gen_random_uuid(),
  slot text not null check (slot ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slot) <= 60),
  path text not null check (path ~ '^site/[A-Za-z0-9._-]{1,250}$'),
  alt text not null check (char_length(btrim(alt)) between 3 and 200),
  caption text not null default '' check (char_length(caption) <= 200),
  sort integer not null default 0 check (sort between 0 and 9999),
  active boolean not null default true,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index site_photos_slot_idx on public.site_photos (slot, sort);

alter table public.site_photos enable row level security;
-- Le visiteur ne voit que les photos actives ; l'administrateur du site voit tout.
-- (Deux règles : anon n'a pas le droit d'appeler can_edit_site.)
create policy site_photos_select_anon on public.site_photos for select to anon using (active);
create policy site_photos_select on public.site_photos for select to authenticated
  using (active or public.can_edit_site());
create policy site_photos_insert on public.site_photos for insert to authenticated
  with check (public.can_edit_site());
create policy site_photos_update on public.site_photos for update to authenticated
  using (public.can_edit_site()) with check (public.can_edit_site());
create policy site_photos_delete on public.site_photos for delete to authenticated
  using (public.can_edit_site());
revoke all on public.site_photos from anon;
grant select on public.site_photos to anon;
grant select, insert, update, delete on public.site_photos to authenticated;

-- ─── 2. Cours en ligne ────────────────────────────────────────────────
create table public.online_courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  code text not null default '' check (char_length(code) <= 20),
  title text not null check (char_length(btrim(title)) between 3 and 140),
  url text not null check (char_length(url) <= 300 and url ~ '^https://[^[:space:]]+$'),
  summary text not null default '' check (char_length(summary) <= 600),
  level text not null default '' check (char_length(level) <= 80),
  audience text not null default '' check (char_length(audience) <= 160),
  lessons integer not null default 0 check (lessons between 0 and 2000),
  modules integer not null default 0 check (modules between 0 and 200),
  topics text[] not null default '{}' check (cardinality(topics) <= 40),
  published boolean not null default true,
  sort integer not null default 0 check (sort between 0 and 9999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.online_courses enable row level security;
create policy online_courses_select_anon on public.online_courses for select to anon using (published);
create policy online_courses_select on public.online_courses for select to authenticated
  using (published or public.can_edit_site());
create policy online_courses_insert on public.online_courses for insert to authenticated
  with check (public.can_edit_site());
create policy online_courses_update on public.online_courses for update to authenticated
  using (public.can_edit_site()) with check (public.can_edit_site());
create policy online_courses_delete on public.online_courses for delete to authenticated
  using (public.can_edit_site());
revoke all on public.online_courses from anon;
grant select on public.online_courses to anon;
grant select, insert, update, delete on public.online_courses to authenticated;

insert into public.online_courses (slug, code, title, url, summary, level, audience, lessons, modules, topics, sort) values
  ('algorithme-structures-donnees', 'INF', 'Algorithme et structure de données',
   'https://algorithme-tau.vercel.app/',
   'De l''algorithme au programme C, puis des données aux bases relationnelles et au SQL : 64 leçons progressives, des exercices corrigés et une attestation vérifiable.',
   'Licence 1', 'Tronc commun des licences professionnelles (GM, GI, GE, EM, MI)', 64, 16,
   array['Histoire de l''informatique', 'L''ordinateur : notions préliminaires', 'Écrire un algorithme', 'Du pseudo-code au langage C',
         'Données, opérateurs et instructions de base', 'Structures conditionnelles', 'Boucles', 'Tableaux et chaînes de caractères',
         'Types personnalisés', 'Bases de données et modèle relationnel', 'Du langage courant au SQL', 'SQL : SELECT',
         'Jointures', 'Ensembles, agrégats et regroupements', 'Concevoir une base de données', 'Exercices de révision'], 10),
  ('initiation-informatique', 'INF1120', 'Initiation à l''informatique',
   'https://ic3-ivory.vercel.app/',
   'Prendre en main l''ordinateur pas à pas : Windows, fichiers et dossiers, Internet, recherche, messagerie et traitement de texte. 50 leçons pour débuter sereinement.',
   'Débutant', 'Tronc commun · tous les étudiants de première année', 50, 11,
   array['Découvrir l''ordinateur', 'La souris et le clavier', 'Windows : le bureau et les fenêtres', 'Dossiers, fichiers et logiciels',
         'Internet et le navigateur', 'Rechercher avec Google', 'La messagerie électronique', 'Arborescence et téléchargements',
         'Le traitement de texte', 'Organiser ses fichiers et utiliser une clé USB', 'Exercices pratiques et révision'], 20)
on conflict (slug) do nothing;

-- ─── Journal : chaque modification du site est tracée ─────────────────
create or replace function public.audit_site_content() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb;
begin
  if tg_op = 'DELETE' then r := to_jsonb(old); else r := to_jsonb(new); end if;
  perform public.write_audit('site.' || lower(tg_op), tg_table_name, r ->> 'id', jsonb_build_object(
    'title', case tg_table_name when 'site_photos' then 'Photo du site : ' || (r ->> 'slot') else 'Cours en ligne : ' || (r ->> 'title') end));
  return null;
end $$;
revoke execute on function public.audit_site_content() from public, anon, authenticated;

create trigger audit_site_photos after insert or update or delete on public.site_photos
  for each row execute function public.audit_site_content();
create trigger audit_online_courses after insert or update or delete on public.online_courses
  for each row execute function public.audit_site_content();

create trigger site_photos_updated before update on public.site_photos
  for each row execute function public.set_updated_at();
create trigger online_courses_updated before update on public.online_courses
  for each row execute function public.set_updated_at();

drop policy if exists audit_site on public.audit_logs;
create policy audit_site on public.audit_logs for select to authenticated
  using (entity in ('site_settings', 'backup', 'site_photos', 'online_courses') and public.can_edit_site());

-- ─── 3. Coordonnées de l'IPJ ──────────────────────────────────────────
-- Seuls les champs encore vides sont remplis : rien de ce qui a été saisi n'est remplacé.
update public.site_settings set
  address = case when address = '' then 'Angle rue 177 HDN et rue 126 HDN, Hédzranawoé (face à l''OTR), 14 BP 79 Lomé, Togo' else address end,
  contact_email = case when contact_email = '' then 'ipj.industrie@gmail.com' else contact_email end,
  phone = case when phone = '' then '+228 90 07 01 01 · +228 98 93 27 27' else phone end,
  social_facebook = case when social_facebook = '' then 'https://www.facebook.com/p/Institut-Polytechnique-Jameson-IPJ-61591609125081/' else social_facebook end,
  social_linkedin = case when social_linkedin = '' then 'https://tg.linkedin.com/in/institut-polytechnique-jameson-51278a244' else social_linkedin end,
  social_whatsapp = case when social_whatsapp = '' then '+228 90 07 01 01' else social_whatsapp end;
