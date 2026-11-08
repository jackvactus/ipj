-- ═══════════════════════════════════════════════════════════════════════════
-- Administration étendue : réglages du site, permissions supplémentaires,
-- annonces, messagerie interne, notes internes, historique des leçons,
-- révocation des attestations, tentatives supplémentaires et gestion complète
-- des comptes sans clé secrète. Migration uniquement additive.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Réglages du site (une seule ligne) ──────────────────────────────────
create table public.site_settings (
  id boolean primary key default true check (id),
  organization text not null default 'Institut Polytechnique Jameson' check (char_length(organization) <= 160),
  address text not null default '' check (char_length(address) <= 300),
  contact_email text not null default '' check (char_length(contact_email) <= 200),
  director text not null default '' check (char_length(director) <= 160),
  registrations_open boolean not null default true,
  notice text not null default '' check (char_length(notice) <= 300),
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (true);

alter table public.site_settings enable row level security;
create policy site_settings_select on public.site_settings for select to anon, authenticated using (true);
create policy site_settings_update on public.site_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.site_settings from anon;
grant select on public.site_settings to anon;

create function public.audit_settings_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.write_audit('settings.update', 'site_settings', 'site', jsonb_build_object(
    'title', 'Réglages du site', 'registrations_open', new.registrations_open));
  return null;
end $$;

create trigger audit_site_settings after update on public.site_settings
  for each row execute function public.audit_settings_change();

-- Inscriptions fermées : refusées par la base, même en appelant directement
-- l'API d'authentification avec la clé publique.
create function public.enforce_registrations() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('app.admin_create_user', true), '') = 'on' then
    return new;
  end if;
  if coalesce((select s.registrations_open from public.site_settings s limit 1), true) then
    return new;
  end if;
  raise exception 'Les inscriptions sont fermées' using errcode = '42501';
end $$;

create trigger enforce_registrations before insert on auth.users
  for each row execute function public.enforce_registrations();

-- ─── Permissions supplémentaires ─────────────────────────────────────────
insert into public.permissions (code, label, description) values
  ('messages.manage', 'Traiter les messages', 'Lire, annoter et clôturer les messages reçus par le formulaire de contact.'),
  ('announcements.manage', 'Publier des annonces', 'Créer, planifier et retirer les annonces affichées sur la plateforme.'),
  ('certificates.manage', 'Gérer les attestations', 'Consulter toutes les attestations, les révoquer et les rétablir.');

-- ─── Messages de contact : note interne et accès par permission ──────────
alter table public.contact_messages add column note text check (char_length(note) <= 2000);

drop policy contact_insert on public.contact_messages;
drop policy contact_select on public.contact_messages;
drop policy contact_update on public.contact_messages;
drop policy contact_delete on public.contact_messages;
create policy contact_insert on public.contact_messages for insert to anon, authenticated
  with check (handled = false and note is null);
create policy contact_select on public.contact_messages for select to authenticated
  using (public.has_permission('messages.manage'));
create policy contact_update on public.contact_messages for update to authenticated
  using (public.has_permission('messages.manage')) with check (public.has_permission('messages.manage'));
create policy contact_delete on public.contact_messages for delete to authenticated
  using (public.has_permission('messages.manage'));

-- ─── Annonces ────────────────────────────────────────────────────────────
create type public.announcement_audience as enum ('all', 'students', 'staff');

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 140),
  body text not null check (char_length(body) between 3 and 2000),
  audience public.announcement_audience not null default 'all',
  pinned boolean not null default false,
  is_published boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint announcements_window check (starts_at is null or ends_at is null or starts_at < ends_at)
);
create index announcements_published_idx on public.announcements (is_published, starts_at, ends_at);

alter table public.announcements enable row level security;
create policy announcements_select on public.announcements for select to authenticated using (
  public.has_permission('announcements.manage')
  or (
    is_published and public.is_active_user()
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
    and (audience = 'all'
         or (audience = 'students' and not public.is_staff())
         or (audience = 'staff' and public.is_staff()))
  )
);
create policy announcements_insert on public.announcements for insert to authenticated
  with check (public.has_permission('announcements.manage'));
create policy announcements_update on public.announcements for update to authenticated
  using (public.has_permission('announcements.manage')) with check (public.has_permission('announcements.manage'));
create policy announcements_delete on public.announcements for delete to authenticated
  using (public.has_permission('announcements.manage'));
revoke all on public.announcements from anon;

create trigger audit_announcements after insert or update or delete on public.announcements
  for each row execute function public.audit_content_change();

-- ─── Messagerie interne ──────────────────────────────────────────────────
create table public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint direct_messages_distinct check (sender_id <> recipient_id)
);
create index direct_messages_recipient_idx on public.direct_messages (recipient_id, read_at, created_at desc);
create index direct_messages_sender_idx on public.direct_messages (sender_id, created_at desc);

-- L'administrateur écrit à tous ; l'enseignant à ses étudiants et à l'équipe ;
-- l'étudiant à l'administration, à son enseignant et à qui lui a écrit.
create function public.can_message(p_recipient uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_active_user() and p_recipient is distinct from auth.uid() and exists (
    select 1 from public.profiles r
    where r.id = p_recipient and r.is_active and (
      public.is_admin()
      or r.role = 'admin'
      or (public.is_staff() and (r.role = 'teacher' or public.is_teacher_of(r.id)))
      or (r.role = 'teacher' and exists (
        select 1 from public.teacher_students ts where ts.teacher_id = r.id and ts.student_id = auth.uid()))
      or exists (
        select 1 from public.direct_messages m where m.sender_id = r.id and m.recipient_id = auth.uid())
    )
  );
$$;

alter table public.direct_messages enable row level security;
create policy direct_messages_select on public.direct_messages for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid());
create policy direct_messages_insert on public.direct_messages for insert to authenticated
  with check (sender_id = auth.uid() and read_at is null and public.can_message(recipient_id));
revoke all on public.direct_messages from anon;

create function public.message_contacts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.id,
    'name', coalesce(nullif(p.full_name, ''), case when public.is_staff() then p.email else 'Équipe pédagogique' end),
    'role', p.role) order by p.role, p.full_name), '[]'::jsonb)
  from public.profiles p
  where public.can_message(p.id);
$$;

create function public.message_threads() returns jsonb
language sql stable security definer set search_path = '' as $$
  with mine as (
    select case when m.sender_id = auth.uid() then m.recipient_id else m.sender_id end as other_id,
           m.sender_id, m.recipient_id, m.body, m.read_at, m.created_at
    from public.direct_messages m
    where m.sender_id = auth.uid() or m.recipient_id = auth.uid()
  ), latest as (
    select distinct on (other_id) other_id, sender_id, body, created_at
    from mine order by other_id, created_at desc
  ), unread as (
    select other_id, count(*) as total from mine
    where recipient_id = auth.uid() and read_at is null group by other_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'other_id', l.other_id,
    'name', coalesce(nullif(p.full_name, ''), case when public.is_staff() then p.email else 'Équipe pédagogique' end),
    'role', p.role,
    'last_body', left(l.body, 140),
    'last_at', l.created_at,
    'mine', l.sender_id = auth.uid(),
    'unread', coalesce(u.total, 0)) order by l.created_at desc), '[]'::jsonb)
  from latest l
  join public.profiles p on p.id = l.other_id
  left join unread u on u.other_id = l.other_id;
$$;

-- Ouvrir une conversation marque ses messages comme lus.
create function public.message_thread(p_other uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  other public.profiles;
begin
  if uid is null or not public.is_active_user() then
    raise exception 'Authentification requise' using errcode = '42501';
  end if;
  select * into other from public.profiles where id = p_other;
  if not found or not (public.can_message(p_other) or exists (
    select 1 from public.direct_messages m
    where (m.sender_id = uid and m.recipient_id = p_other) or (m.sender_id = p_other and m.recipient_id = uid)
  )) then
    raise exception 'Conversation introuvable' using errcode = 'P0002';
  end if;

  update public.direct_messages set read_at = now()
  where recipient_id = uid and sender_id = p_other and read_at is null;

  return jsonb_build_object(
    'other', jsonb_build_object(
      'id', other.id, 'role', other.role,
      'name', coalesce(nullif(other.full_name, ''), case when public.is_staff() then other.email else 'Équipe pédagogique' end)),
    'can_reply', public.can_message(p_other),
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'body', x.body, 'mine', x.sender_id = uid, 'created_at', x.created_at, 'read_at', x.read_at)
        order by x.created_at)
      from (
        select m.* from public.direct_messages m
        where (m.sender_id = uid and m.recipient_id = p_other) or (m.sender_id = p_other and m.recipient_id = uid)
        order by m.created_at desc limit 200
      ) x), '[]'::jsonb)
  );
end $$;

-- ─── Notes internes sur les utilisateurs ─────────────────────────────────
create table public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index user_notes_user_idx on public.user_notes (user_id, created_at desc);

alter table public.user_notes enable row level security;
create policy user_notes_select on public.user_notes for select to authenticated
  using (public.is_admin() or public.is_teacher_of(user_id));
create policy user_notes_insert on public.user_notes for insert to authenticated
  with check (author_id = auth.uid() and (public.is_admin() or public.is_teacher_of(user_id)));
create policy user_notes_delete on public.user_notes for delete to authenticated
  using (public.is_admin() or (author_id = auth.uid() and public.is_teacher_of(user_id)));
revoke all on public.user_notes from anon;

-- ─── Historique des leçons ───────────────────────────────────────────────
create table public.lesson_versions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  title text not null,
  summary text,
  body text not null,
  recap text,
  saved_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index lesson_versions_lesson_idx on public.lesson_versions (lesson_id, created_at desc);

create function public.keep_lesson_version() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.title is not distinct from old.title and new.summary is not distinct from old.summary
     and new.body is not distinct from old.body and new.recap is not distinct from old.recap then
    return new;
  end if;
  insert into public.lesson_versions (lesson_id, title, summary, body, recap, saved_by)
  values (old.id, old.title, old.summary, old.body, old.recap,
          (select p.id from public.profiles p where p.id = auth.uid()));
  -- Les 20 dernières versions suffisent, et la table ne grossit pas sans fin.
  delete from public.lesson_versions v
  where v.lesson_id = old.id and v.id not in (
    select k.id from public.lesson_versions k where k.lesson_id = old.id order by k.created_at desc limit 20);
  return new;
end $$;

create trigger keep_lesson_version before update on public.lessons
  for each row execute function public.keep_lesson_version();

alter table public.lesson_versions enable row level security;
create policy lesson_versions_select on public.lesson_versions for select to authenticated
  using (public.can_manage_content());
revoke all on public.lesson_versions from anon;

-- ─── Attestations : révocation ───────────────────────────────────────────
alter table public.certificates
  add column revoked_at timestamptz,
  add column revoked_reason text check (char_length(revoked_reason) <= 300);

create or replace function public.verify_certificate(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'code', c.code, 'full_name', p.full_name, 'formation', f.title,
    'score', c.score, 'issued_at', c.issued_at, 'revoked', c.revoked_at is not null)
  from public.certificates c
  join public.profiles p on p.id = c.user_id
  join public.formations f on f.id = c.formation_id
  where c.code = upper(trim(p_code));
$$;

create function public.list_certificates() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.has_permission('certificates.manage') then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'code', c.code, 'score', c.score, 'issued_at', c.issued_at,
      'revoked_at', c.revoked_at, 'revoked_reason', c.revoked_reason,
      'user_id', c.user_id, 'full_name', p.full_name, 'email', p.email, 'formation', f.title)
      order by c.issued_at desc)
    from public.certificates c
    join public.profiles p on p.id = c.user_id
    join public.formations f on f.id = c.formation_id
  ), '[]'::jsonb);
end $$;

create function public.set_certificate_revoked(p_id uuid, p_revoked boolean, p_reason text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  cert public.certificates;
begin
  if not public.has_permission('certificates.manage') then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;
  update public.certificates
  set revoked_at = case when p_revoked then now() end,
      revoked_reason = case when p_revoked then left(p_reason, 300) end
  where id = p_id
  returning * into cert;
  if not found then
    raise exception 'Attestation introuvable' using errcode = 'P0002';
  end if;
  perform public.write_audit(
    case when p_revoked then 'certificate.revoke' else 'certificate.restore' end,
    'certificates', p_id::text, jsonb_build_object('title', cert.code));
end $$;

-- ─── Tentatives supplémentaires ──────────────────────────────────────────
create table public.attempt_grants (
  user_id uuid not null references public.profiles (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  extra integer not null check (extra between 1 and 20),
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, assessment_id)
);
create index attempt_grants_assessment_idx on public.attempt_grants (assessment_id);

alter table public.attempt_grants enable row level security;
create policy attempt_grants_select on public.attempt_grants for select to authenticated
  using (user_id = auth.uid() or public.can_manage_assessments() or public.is_teacher_of(user_id));
revoke all on public.attempt_grants from anon;

create function public.grant_extra_attempts(p_user uuid, p_assessment uuid, p_extra integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_title text;
begin
  if not public.can_manage_assessments() then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;
  if p_extra is null or p_extra < 0 or p_extra > 20 then
    raise exception 'Nombre de tentatives invalide' using errcode = 'P0001';
  end if;
  select a.title into v_title from public.assessments a where a.id = p_assessment;
  if not found then
    raise exception 'Évaluation introuvable' using errcode = 'P0002';
  end if;
  if p_extra = 0 then
    delete from public.attempt_grants where user_id = p_user and assessment_id = p_assessment;
  else
    insert into public.attempt_grants (user_id, assessment_id, extra, granted_by)
    values (p_user, p_assessment, p_extra, auth.uid())
    on conflict (user_id, assessment_id) do update
      set extra = excluded.extra, granted_by = excluded.granted_by, created_at = now();
  end if;
  perform public.write_audit('attempt.grant', 'attempt_grants', p_user::text, jsonb_build_object(
    'title', v_title, 'extra', p_extra,
    'email', (select p.email from public.profiles p where p.id = p_user)));
end $$;

-- Seule différence avec la version précédente : les tentatives accordées s'ajoutent à la limite.
create or replace function public.start_attempt(p_assessment uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  manager boolean := public.can_manage_assessments();
  asmt public.assessments;
  existing public.attempts;
  used integer;
  new_id uuid;
  n integer;
begin
  if uid is null or not public.is_active_user() then
    raise exception 'Authentification requise' using errcode = '42501';
  end if;

  select * into asmt from public.assessments where id = p_assessment;
  if not found or (not asmt.is_published and not manager) then
    raise exception 'Évaluation introuvable' using errcode = 'P0002';
  end if;

  select * into existing from public.attempts
  where user_id = uid and assessment_id = p_assessment and status = 'in_progress'
  for update;
  if found then
    if existing.expires_at is not null and now() > existing.expires_at + interval '15 seconds' then
      perform public.finalize_attempt(existing.id);
    else
      return existing.id;
    end if;
  end if;

  if not manager then
    if asmt.opens_at is not null and now() < asmt.opens_at then
      raise exception 'Cette évaluation n''est pas encore ouverte' using errcode = 'P0001', hint = 'NOT_OPEN';
    end if;
    if asmt.closes_at is not null and now() > asmt.closes_at then
      raise exception 'Cette évaluation est fermée' using errcode = 'P0001', hint = 'CLOSED';
    end if;
  end if;

  select count(*) into used from public.attempts
  where user_id = uid and assessment_id = p_assessment and status = 'submitted';
  if asmt.max_attempts is not null and used >= asmt.max_attempts + coalesce((
    select g.extra from public.attempt_grants g where g.user_id = uid and g.assessment_id = p_assessment
  ), 0) then
    raise exception 'Nombre maximal de tentatives atteint' using errcode = 'P0001', hint = 'MAX_ATTEMPTS';
  end if;

  insert into public.attempts (user_id, assessment_id, expires_at)
  values (uid, p_assessment,
          case when asmt.duration_minutes is null then asmt.closes_at
               else least(now() + make_interval(mins => asmt.duration_minutes),
                          coalesce(asmt.closes_at, 'infinity'::timestamptz)) end)
  returning id into new_id;

  -- Tirage équilibré : un tour par module avant de reprendre une deuxième question.
  with pool as (
    select q.id, q.type, q.position,
           row_number() over (
             partition by q.module_id
             order by case when asmt.shuffle_questions then random() else q.position::double precision end
           ) as turn
    from public.questions q
    where q.assessment_id = p_assessment
      and (asmt.difficulty is null or q.difficulty = asmt.difficulty)
      and (not exists (select 1 from public.assessment_modules am where am.assessment_id = p_assessment)
           or q.module_id in (select am.module_id from public.assessment_modules am
                              where am.assessment_id = p_assessment))
  ), picked as (
    select * from pool
    order by turn, case when asmt.shuffle_questions then random() else position::double precision end
    limit asmt.question_count
  )
  insert into public.attempt_questions (attempt_id, question_id, position, option_order)
  select new_id, p.id,
         row_number() over (order by case when asmt.shuffle_questions then random() else p.position::double precision end, p.id),
         case when asmt.shuffle_options and p.type <> 'true_false' then (
           select array_agg(o.id order by random()) from public.question_options o where o.question_id = p.id
         ) end
  from picked p;

  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'Cette évaluation ne contient encore aucune question' using errcode = 'P0001';
  end if;

  return new_id;
end $$;

-- ─── Comptes : création et gestion sans clé secrète ──────────────────────
create function public.admin_create_user(p_email text, p_full_name text, p_role public.user_role, p_password text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid := gen_random_uuid();
begin
  if not public.is_admin() then
    raise exception 'Accès réservé aux administrateurs' using errcode = '42501';
  end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Adresse email invalide' using errcode = 'P0001', hint = 'BAD_EMAIL';
  end if;
  if char_length(p_password) not between 8 and 72 then
    raise exception 'Mot de passe invalide' using errcode = 'P0001', hint = 'BAD_PASSWORD';
  end if;
  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    raise exception 'Un compte existe déjà' using errcode = 'P0001', hint = 'EMAIL_TAKEN';
  end if;

  perform set_config('app.admin_create_user', 'on', true);
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', left(trim(coalesce(p_full_name, '')), 120)), now(), now(),
    '', '', '', ''
  );
  perform set_config('app.admin_create_user', 'off', true);

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
          'email', now(), now(), now());

  if p_role <> 'student' then
    update public.profiles set role = p_role where id = v_id;
  end if;
  perform public.write_audit('user.create', 'profiles', v_id::text, jsonb_build_object('email', v_email, 'role', p_role));
  return v_id;
end $$;

create function public.admin_set_password(p_user uuid, p_password text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
begin
  if not public.is_admin() then
    raise exception 'Accès réservé aux administrateurs' using errcode = '42501';
  end if;
  if char_length(p_password) not between 8 and 72 then
    raise exception 'Mot de passe invalide' using errcode = 'P0001', hint = 'BAD_PASSWORD';
  end if;
  update auth.users
  set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
  where id = p_user
  returning email into v_email;
  if not found then
    raise exception 'Utilisateur introuvable' using errcode = 'P0002';
  end if;
  perform public.write_audit('user.password', 'profiles', p_user::text, jsonb_build_object('email', v_email));
end $$;

-- La suppression efface aussi ses données d'apprentissage : droit à l'effacement.
create function public.admin_delete_user(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  target public.profiles;
begin
  if not public.is_admin() then
    raise exception 'Accès réservé aux administrateurs' using errcode = '42501';
  end if;
  if p_user = auth.uid() then
    raise exception 'Vous ne pouvez pas supprimer votre propre compte' using errcode = 'P0001', hint = 'SELF';
  end if;
  select * into target from public.profiles where id = p_user;
  if not found then
    raise exception 'Utilisateur introuvable' using errcode = 'P0002';
  end if;
  if target.role = 'admin' and target.is_active and not exists (
    select 1 from public.profiles p where p.role = 'admin' and p.is_active and p.id <> p_user
  ) then
    raise exception 'Il doit rester un administrateur actif' using errcode = 'P0001', hint = 'LAST_ADMIN';
  end if;
  perform public.write_audit('user.delete', 'profiles', p_user::text, jsonb_build_object('email', target.email, 'role', target.role));
  delete from auth.users where id = p_user;
end $$;

-- ─── Statistiques détaillées ─────────────────────────────────────────────
create function public.admin_module_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', x.id, 'title', x.title, 'formation', x.formation, 'lessons', x.lessons,
      'started', x.started, 'finished', x.finished, 'minutes', x.minutes,
      'attempts', x.attempts, 'average_score', x.average_score, 'pass_rate', x.pass_rate)
      order by x.formation_position, x.position)
    from (
      select m.id, m.title, m.position, f.title as formation, f.position as formation_position,
             (select count(*) from public.lessons l join public.chapters c on c.id = l.chapter_id where c.module_id = m.id) as lessons,
             (select count(distinct lp.user_id) from public.lesson_progress lp
              join public.lessons l on l.id = lp.lesson_id join public.chapters c on c.id = l.chapter_id
              where c.module_id = m.id) as started,
             (select count(*) from (
                select lp.user_id from public.lesson_progress lp
                join public.lessons l on l.id = lp.lesson_id join public.chapters c on c.id = l.chapter_id
                where c.module_id = m.id and lp.status = 'completed'
                group by lp.user_id
                having count(*) >= (select count(*) from public.lessons l2 join public.chapters c2 on c2.id = l2.chapter_id
                                    where c2.module_id = m.id)
              ) done) as finished,
             (select round(coalesce(sum(lp.time_spent_seconds), 0) / 60.0) from public.lesson_progress lp
              join public.lessons l on l.id = lp.lesson_id join public.chapters c on c.id = l.chapter_id
              where c.module_id = m.id) as minutes,
             s.attempts, s.average_score, s.pass_rate
      from public.modules m
      join public.formations f on f.id = m.formation_id
      left join lateral (
        select count(*) as attempts, round(avg(t.score), 1) as average_score,
               round(100.0 * avg(case when t.passed then 1 else 0 end), 1) as pass_rate
        from public.attempts t join public.assessments a on a.id = t.assessment_id
        where a.module_id = m.id and a.kind = 'module_exam' and t.status = 'submitted'
      ) s on true
    ) x
  ), '[]'::jsonb);
end $$;

create function public.question_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.can_manage_assessments() then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_object_agg(x.question_id, jsonb_build_object('answers', x.answers, 'success_rate', x.success_rate))
    from (
      select aa.question_id, count(*) as answers,
             round(100.0 * avg(case when aa.is_correct then 1 else 0 end), 1) as success_rate
      from public.attempt_answers aa
      join public.attempts t on t.id = aa.attempt_id
      where t.status = 'submitted'
      group by aa.question_id
    ) x
  ), '{}'::jsonb);
end $$;

-- ─── Droits d'exécution ──────────────────────────────────────────────────
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'can_message(uuid)', 'message_contacts()', 'message_threads()', 'message_thread(uuid)',
    'list_certificates()', 'set_certificate_revoked(uuid, boolean, text)',
    'grant_extra_attempts(uuid, uuid, integer)',
    'admin_create_user(text, text, public.user_role, text)', 'admin_set_password(uuid, text)',
    'admin_delete_user(uuid)', 'admin_module_stats()', 'question_stats()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
end $$;

revoke execute on function public.audit_settings_change() from public, anon, authenticated;
revoke execute on function public.enforce_registrations() from public, anon, authenticated;
revoke execute on function public.keep_lesson_version() from public, anon, authenticated;
