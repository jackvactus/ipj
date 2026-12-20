-- Le site vitrine se gère depuis le tableau de bord de l'ERP. Jusqu'ici seul le
-- profil « admin » de l'ancienne plateforme pouvait l'écrire (is_admin) : un
-- administrateur de la plateforme GNOSIS (platform_admins) voyait l'écran mais
-- chaque enregistrement était refusé. Une seule règle, partout : can_edit_site().
-- Les directions d'établissement n'y ont pas accès : le site est commun à tous.

create or replace function public.can_edit_site() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or public.is_platform_admin();
$$;

revoke execute on function public.can_edit_site() from public, anon;
grant execute on function public.can_edit_site() to authenticated;

-- Réglages et contenu du site.
drop policy if exists site_settings_update on public.site_settings;
create policy site_settings_update on public.site_settings for update to authenticated
  using (public.can_edit_site()) with check (public.can_edit_site());

-- Logo et médiathèque.
drop policy if exists site_branding_admin_insert on storage.objects;
drop policy if exists site_branding_admin_update on storage.objects;
drop policy if exists site_branding_admin_delete on storage.objects;

create policy site_branding_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'site-branding' and name like 'site/%' and public.can_edit_site());

create policy site_branding_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'site-branding' and public.can_edit_site())
  with check (bucket_id = 'site-branding' and name like 'site/%' and public.can_edit_site());

create policy site_branding_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'site-branding' and public.can_edit_site());

-- Messages du formulaire de contact.
drop policy if exists contact_select on public.contact_messages;
drop policy if exists contact_update on public.contact_messages;
drop policy if exists contact_delete on public.contact_messages;

create policy contact_select on public.contact_messages for select to authenticated
  using (public.has_permission('messages.manage') or public.can_edit_site());
create policy contact_update on public.contact_messages for update to authenticated
  using (public.has_permission('messages.manage') or public.can_edit_site())
  with check (public.has_permission('messages.manage') or public.can_edit_site());
create policy contact_delete on public.contact_messages for delete to authenticated
  using (public.has_permission('messages.manage') or public.can_edit_site());

-- Historique des modifications du site et des sauvegardes complètes.
drop policy if exists audit_site on public.audit_logs;
create policy audit_site on public.audit_logs for select to authenticated
  using (entity in ('site_settings', 'backup') and public.can_edit_site());
