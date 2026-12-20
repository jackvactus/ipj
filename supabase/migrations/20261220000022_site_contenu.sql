-- Contenu du site public, modifiable depuis le tableau de bord (ERP → Site public).
-- Une valeur vide garde le texte d'origine du site : rien ne casse tant que rien n'est saisi.
-- (Les longueurs se vérifient à part : PostgreSQL limite les répétitions d'une expression régulière à 255.)
alter table public.site_settings
  add column if not exists hero_eyebrow text not null default '' check (char_length(hero_eyebrow) <= 80),
  add column if not exists hero_title text not null default '' check (char_length(hero_title) <= 140),
  add column if not exists hero_text text not null default '' check (char_length(hero_text) <= 400),
  add column if not exists hero_cta text not null default '' check (char_length(hero_cta) <= 40),
  add column if not exists banner_active boolean not null default false,
  add column if not exists banner_text text not null default '' check (char_length(banner_text) <= 200),
  add column if not exists banner_link text not null default '' check (char_length(banner_link) <= 300 and (banner_link = '' or banner_link ~ '^(/|https://)[^[:space:]]*$')),
  add column if not exists banner_tone text not null default 'info' check (banner_tone in ('info', 'success', 'warning', 'highlight')),
  add column if not exists seo_description text not null default '' check (char_length(seo_description) <= 200),
  add column if not exists social_facebook text not null default '' check (char_length(social_facebook) <= 300 and (social_facebook = '' or social_facebook ~ '^https://[^[:space:]]+$')),
  add column if not exists social_linkedin text not null default '' check (char_length(social_linkedin) <= 300 and (social_linkedin = '' or social_linkedin ~ '^https://[^[:space:]]+$')),
  add column if not exists social_whatsapp text not null default '' check (social_whatsapp = '' or social_whatsapp ~ '^\+?[0-9 ]{6,20}$');

-- Le journal garde la trace de chaque publication du contenu.
create or replace function public.audit_settings_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.write_audit('settings.update', 'site_settings', 'site', jsonb_build_object(
    'title', 'Réglages du site', 'registrations_open', new.registrations_open,
    'hero_changed', new.hero_title is distinct from old.hero_title or new.hero_text is distinct from old.hero_text,
    'banner_active', new.banner_active));
  return null;
end $$;

-- ─── Sauvegardes : chaque téléchargement est inscrit au journal ──────────
-- Établissement : droit « establishment.manage ». Base complète : administrateur
-- de la plateforme uniquement. La fonction vérifie elle-même les droits.
create or replace function public.log_backup(p_est uuid, p_kind text, p_format text, p_rows integer default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_kind not in ('etablissement', 'complete', 'comptes') or p_format not in ('sql', 'dump') then raise exception 'Sauvegarde inconnue' using errcode = '22023'; end if;
  if p_kind in ('complete', 'comptes') then
    if not (public.is_admin() or exists (select 1 from platform_admins where profile_id = auth.uid() and is_active)) then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  elsif not can(p_est, 'establishment.manage') then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  insert into audit_logs (actor_id, action, entity, entity_id, details, establishment_id)
  values (auth.uid(), 'sauvegarde', 'backup', p_kind, jsonb_build_object('title', 'Sauvegarde ' || p_kind || ' (.' || p_format || ')', 'format', p_format, 'rows', p_rows), case when p_kind = 'etablissement' then p_est end);
end $$;
revoke execute on function public.log_backup(uuid, text, text, integer) from public, anon;
grant execute on function public.log_backup(uuid, text, text, integer) to authenticated;
