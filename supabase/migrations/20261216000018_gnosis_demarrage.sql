-- GNOSIS 018 : démarrage du compte, invitations, rôles personnalisés et droits par action.

-- ─── Rôles personnalisés et limites par action ─────────────────────────────
alter table public.staff_roles add column establishment_id uuid references public.establishments (id) on delete cascade;
alter table public.tenants add column owner_id uuid references public.profiles (id) on delete set null;
create unique index tenants_owner_unique on public.tenants (owner_id) where owner_id is not null;

-- Ce qu'ouvre chaque module : « base » pour voir et saisir, « valider » pour les décisions.
create table public.module_capabilities (
  module text not null,
  capability text not null references public.capabilities (code),
  kind text not null default 'base' check (kind in ('base', 'valider')),
  primary key (module, capability)
);
insert into public.module_capabilities (module, capability, kind) values
  ('admissions', 'admissions.manage', 'base'), ('scolarite', 'students.manage', 'base'), ('scolarite', 'academic.structure', 'valider'),
  ('pedagogie', 'pedagogy.manage', 'base'), ('emplois-du-temps', 'timetable.manage', 'base'),
  ('presences', 'attendance.take', 'base'), ('presences', 'attendance.correct', 'valider'),
  ('notes', 'grades.enter', 'base'), ('notes', 'grades.validate', 'valider'), ('notes', 'grades.publish', 'valider'),
  ('finances', 'finance.collect', 'base'), ('finances', 'finance.invoice', 'base'), ('finances', 'finance.refund', 'valider'),
  ('finances', 'finance.configure', 'valider'), ('finances', 'finance.accounting', 'valider'),
  ('rh', 'hr.manage', 'base'), ('paie', 'payroll.manage', 'base'), ('vie-scolaire', 'discipline.manage', 'base'), ('sante', 'health.access', 'base'),
  ('bibliotheque', 'library.manage', 'base'), ('transport', 'transport.manage', 'base'), ('internat', 'boarding.manage', 'base'), ('cantine', 'canteen.manage', 'base'),
  ('patrimoine', 'inventory.manage', 'base'), ('communication', 'communications.send', 'base'), ('documents', 'documents.issue', 'base'),
  ('evenements', 'events.manage', 'base'), ('anciens', 'alumni.manage', 'base'), ('securite', 'access.manage', 'base'),
  ('analytique', 'analytics.view', 'base'), ('integrations', 'integrations.manage', 'base'),
  ('parametres', 'settings.manage', 'base'), ('parametres', 'establishment.manage', 'valider'), ('parametres', 'audit.view', 'valider');
alter table public.module_capabilities enable row level security;
revoke all on public.module_capabilities from anon, authenticated;
grant select on public.module_capabilities to authenticated;
create policy module_capabilities_lecture on public.module_capabilities for select to authenticated using (true);

-- Une ligne retire une action à un rôle, dans un module. L'administrateur n'est jamais limité.
create table public.role_limits (
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  role text not null references public.staff_roles (code) on delete cascade check (role <> 'admin'),
  module text not null,
  action text not null check (action in ('ajouter', 'modifier', 'archiver', 'exporter')),
  primary key (establishment_id, role, module, action)
);
alter table public.role_limits enable row level security;
revoke all on public.role_limits from anon, authenticated;
grant select on public.role_limits to authenticated;
create policy role_limits_lecture on public.role_limits for select to authenticated
  using (establishment_id in (select public.my_staff_establishments()));

-- Bloquée si tous les rôles qui ouvrent ce module à la personne ont perdu cette action.
create function app_private.is_blocked(p_est uuid, p_module text, p_action text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from role_limits where establishment_id = p_est and module = p_module and action = p_action)
    and coalesce((
      select bool_and(exists (select 1 from role_limits l where l.establishment_id = p_est and l.role = m.role and l.module = p_module and l.action = p_action))
      from memberships m
      where m.profile_id = auth.uid() and m.establishment_id = p_est and m.status = 'active'
        and role_caps(p_est, m.role) && (select array_agg(capability) from module_capabilities where module = p_module)
    ), false);
$$;

create function app_private.my_limits(p_est uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(distinct l.module || ':' || l.action), '[]')
  from role_limits l where l.establishment_id = p_est and app_private.is_blocked(p_est, l.module, l.action);
$$;

-- Droits de l'appelant (pas de security definer) : current_user vaut « authenticated » pour une
-- écriture directe, et le propriétaire des fonctions à l'intérieur d'une fonction métier.
create function app_private.check_action() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare v_action text;
begin
  if auth.uid() is null then return new; end if;
  -- Les fonctions métier tiennent à jour des lignes liées : seules leurs créations comptent,
  -- sauf pour la saisie directe (appel, notes), marquée « strict ».
  if tg_op = 'UPDATE' and current_user <> 'authenticated' and coalesce(tg_argv[1], '') <> 'strict' then return new; end if;
  v_action := case when tg_op = 'INSERT' then 'ajouter'
                   when old.archived_at is null and new.archived_at is not null then 'archiver' else 'modifier' end;
  if app_private.is_blocked(new.establishment_id, tg_argv[0], v_action) then
    raise exception 'Votre rôle ne permet pas cette action dans ce module' using errcode = '42501';
  end if;
  return new;
end $$;

do $$
declare r record;
begin
  for r in select * from (values
    ('campuses', 'scolarite', ''), ('academic_years', 'scolarite', ''), ('cycles', 'scolarite', ''), ('levels', 'scolarite', ''),
    ('terms', 'scolarite', ''), ('departments', 'scolarite', ''), ('programs', 'scolarite', ''), ('program_subjects', 'scolarite', ''),
    ('rooms', 'scolarite', ''), ('subjects', 'scolarite', ''), ('classes', 'scolarite', ''), ('teaching_assignments', 'scolarite', ''),
    ('calendar_days', 'scolarite', ''), ('student_records', 'scolarite', ''), ('enrollments', 'scolarite', ''), ('guardian_links', 'scolarite', ''),
    ('emergency_contacts', 'scolarite', ''), ('student_needs', 'scolarite', ''), ('student_files', 'scolarite', ''),
    ('admission_campaigns', 'admissions', ''), ('applications', 'admissions', ''), ('application_documents', 'admissions', ''),
    ('syllabus_units', 'pedagogie', ''), ('lesson_logs', 'pedagogie', ''), ('class_councils', 'pedagogie', ''), ('council_decisions', 'pedagogie', ''),
    ('bell_slots', 'emplois-du-temps', ''), ('timetable_entries', 'emplois-du-temps', ''), ('teacher_unavailabilities', 'emplois-du-temps', ''),
    ('substitutions', 'emplois-du-temps', ''), ('room_bookings', 'emplois-du-temps', ''),
    ('attendance_sheets', 'presences', ''), ('attendance_entries', 'presences', 'strict'), ('absence_justifications', 'presences', ''),
    ('grade_items', 'notes', 'strict'), ('grade_entries', 'notes', 'strict'), ('subject_remarks', 'notes', 'strict'), ('report_cards', 'notes', ''),
    ('fee_types', 'finances', ''), ('fee_plans', 'finances', ''), ('fee_plan_lines', 'finances', ''), ('scholarships', 'finances', ''),
    ('invoices', 'finances', ''), ('payments', 'finances', ''), ('refunds', 'finances', ''), ('cash_sessions', 'finances', ''),
    ('expenses', 'finances', ''), ('budgets', 'finances', ''), ('ledger_accounts', 'finances', ''), ('cost_centers', 'finances', ''),
    ('staff_records', 'rh', ''), ('contracts', 'rh', ''), ('leave_requests', 'rh', ''), ('staff_attendance', 'rh', ''),
    ('staff_evaluations', 'rh', ''), ('staff_trainings', 'rh', ''), ('staff_sanctions', 'rh', ''),
    ('payroll_components', 'paie', ''), ('staff_pay_items', 'paie', ''), ('salary_advances', 'paie', ''), ('payroll_runs', 'paie', ''),
    ('behavior_events', 'vie-scolaire', ''), ('summons', 'vie-scolaire', ''), ('complaints', 'vie-scolaire', ''),
    ('medical_records', 'sante', ''), ('infirmary_visits', 'sante', ''), ('vaccinations', 'sante', ''), ('medical_certificates', 'sante', ''),
    ('works', 'bibliotheque', ''), ('copies', 'bibliotheque', ''), ('loans', 'bibliotheque', ''), ('holds', 'bibliotheque', ''),
    ('vehicles', 'transport', ''), ('transport_routes', 'transport', ''), ('route_stops', 'transport', ''), ('route_students', 'transport', ''), ('vehicle_logs', 'transport', ''),
    ('dorm_rooms', 'internat', ''), ('bed_assignments', 'internat', ''), ('outing_requests', 'internat', ''),
    ('menus', 'cantine', ''), ('meal_subscriptions', 'cantine', ''), ('meal_servings', 'cantine', ''),
    ('stock_items', 'patrimoine', ''), ('stock_moves', 'patrimoine', ''), ('assets', 'patrimoine', ''), ('suppliers', 'patrimoine', ''),
    ('purchase_orders', 'patrimoine', ''), ('purchase_requests', 'patrimoine', ''),
    ('message_templates', 'communication', ''), ('circulars', 'communication', ''), ('appointments', 'communication', ''), ('polls', 'communication', ''),
    ('issued_documents', 'documents', ''), ('document_requests', 'documents', ''), ('archive_files', 'documents', ''),
    ('events', 'evenements', ''), ('event_registrations', 'evenements', ''), ('clubs', 'evenements', ''), ('club_members', 'evenements', ''),
    ('alumni_profiles', 'anciens', ''), ('companies', 'anciens', ''), ('internships', 'anciens', ''), ('job_offers', 'anciens', ''),
    ('badges', 'securite', ''), ('visitors', 'securite', ''), ('security_incidents', 'securite', '')
  ) as x (tab, module, mode) loop
    execute format('create trigger aa_action before insert or update on public.%I for each row execute function app_private.check_action(%L, %L)', r.tab, r.module, r.mode);
  end loop;
end $$;

-- Les rôles système sont visibles de tous ; un rôle personnalisé, du personnel de son établissement.
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'staff_roles' loop
    execute format('drop policy %I on public.staff_roles', p.policyname);
  end loop;
end $$;
alter table public.staff_roles enable row level security;
revoke all on public.staff_roles from anon;
grant select on public.staff_roles to authenticated;
create policy staff_roles_lecture on public.staff_roles for select to authenticated
  using (establishment_id is null or establishment_id in (select public.my_staff_establishments()));

create function public.save_role(p_est uuid, p_role text, p_label text, p_description text, p_caps text[], p_limits jsonb default '[]') returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_role text := nullif(p_role, ''); r staff_roles; v_admin boolean; v_caps text[];
begin
  perform app_private.require(p_est, 'settings.manage');
  select exists (select 1 from memberships where profile_id = auth.uid() and establishment_id = p_est and role = 'admin' and status = 'active') into v_admin;
  if v_role = 'admin' then perform app_private.fail('Le rôle administrateur garde tous les droits'); end if;
  select array_agg(distinct x) into v_caps from unnest(p_caps) x;
  if coalesce(array_length(v_caps, 1), 0) = 0 then perform app_private.fail('Gardez au moins un droit à ce rôle'); end if;
  if exists (select 1 from unnest(v_caps) x where x not in (select code from capabilities)) then perform app_private.fail('Droit inconnu'); end if;
  if v_role is null then
    if char_length(trim(coalesce(p_label, ''))) not between 2 and 60 then perform app_private.fail('Nommez ce rôle (2 à 60 caractères)'); end if;
    v_role := 'perso_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
    insert into staff_roles (code, label, description, position, establishment_id) values (v_role, trim(p_label), nullif(trim(p_description), ''), 100, p_est);
  else
    select * into r from staff_roles where code = v_role and (establishment_id is null or establishment_id = p_est);
    if not found then perform app_private.fail('Rôle introuvable'); end if;
    if not v_admin and exists (select 1 from memberships where profile_id = auth.uid() and establishment_id = p_est and role = v_role and status = 'active') then
      perform app_private.fail('Vous ne modifiez pas votre propre rôle');
    end if;
    if r.establishment_id is not null then
      update staff_roles set label = coalesce(nullif(trim(p_label), ''), label), description = nullif(trim(p_description), '') where code = v_role;
    end if;
  end if;
  if not v_admin and v_caps && '{settings.manage,integrations.manage,health.access,payroll.manage}' and not (v_caps <@ role_caps(p_est, v_role)) then
    perform app_private.fail('Seul un administrateur accorde ces droits sensibles');
  end if;
  delete from establishment_role_capabilities where establishment_id = p_est and role = v_role;
  insert into establishment_role_capabilities (establishment_id, role, capability) select p_est, v_role, x from unnest(v_caps) x;
  delete from role_limits where establishment_id = p_est and role = v_role;
  insert into role_limits (establishment_id, role, module, action)
  select distinct p_est, v_role, split_part(x, ':', 1), split_part(x, ':', 2)
  from jsonb_array_elements_text(coalesce(p_limits, '[]')) x
  where split_part(x, ':', 2) in ('ajouter', 'modifier', 'archiver', 'exporter');
  insert into audit_logs (establishment_id, actor_id, action, entity, entity_id, details)
  values (p_est, auth.uid(), 'update', 'roles', v_role, jsonb_build_object('droits', to_jsonb(v_caps), 'limites', p_limits));
  return v_role;
end $$;

-- Remet un rôle système à son paquet de droits d'origine.
create function public.reset_role(p_est uuid, p_role text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app_private.require(p_est, 'settings.manage');
  delete from establishment_role_capabilities where establishment_id = p_est and role = p_role;
  delete from role_limits where establishment_id = p_est and role = p_role;
end $$;

-- ─── Invitations ────────────────────────────────────────────────────────────
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  person_id uuid not null references public.persons (id) on delete cascade,
  role text references public.staff_roles (code),
  code_hash text not null unique,
  code_hint text not null,
  expires_at timestamptz not null default now() + interval '30 days',
  used_at timestamptz,
  used_by uuid references public.profiles (id) on delete set null,
  revoked_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index invitations_person_idx on public.invitations (person_id);
create index invitations_est_idx on public.invitations (establishment_id, created_at desc);
alter table public.invitations enable row level security;
revoke all on public.invitations from anon, authenticated;
grant select (id, establishment_id, person_id, role, code_hint, expires_at, used_at, revoked_at, created_at) on public.invitations to authenticated;
create policy invitations_lecture on public.invitations for select to authenticated
  using (establishment_id in (select public.est_with('{settings.manage,students.manage}')));

create table app_private.invitation_attempts (source text not null, at timestamptz not null default now());
create index invitation_attempts_idx on app_private.invitation_attempts (source, at);

create function public.create_invitation(p_person uuid, p_role text default null, p_days integer default 30) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare p persons; v_raw bytea; v_code text := ''; i integer; v_role text := nullif(p_role, '');
  a constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  select * into p from persons where id = p_person;
  perform app_private.require(p.establishment_id, case when v_role is null then 'students.manage' else 'settings.manage' end);
  if p.profile_id is not null and v_role is null then perform app_private.fail('Cette personne a déjà un compte'); end if;
  if v_role is not null and not exists (select 1 from staff_roles where code = v_role and (establishment_id is null or establishment_id = p.establishment_id)) then
    perform app_private.fail('Rôle inconnu');
  end if;
  if v_role = 'admin' and not exists (select 1 from memberships where profile_id = auth.uid() and establishment_id = p.establishment_id and role = 'admin' and status = 'active') then
    perform app_private.fail('Seul un administrateur invite un autre administrateur');
  end if;
  update invitations set revoked_at = now() where person_id = p.id and used_at is null and revoked_at is null;
  v_raw := uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid());
  for i in 0..7 loop
    v_code := v_code || substr(a, 1 + get_byte(v_raw, case when i < 6 then i else i + 20 end) % 32, 1);
    if i = 3 then v_code := v_code || '-'; end if;
  end loop;
  v_code := 'GN-' || v_code;
  insert into invitations (establishment_id, person_id, role, code_hash, code_hint, expires_at)
  values (p.establishment_id, p.id, v_role, encode(sha256(convert_to(v_code, 'UTF8')), 'hex'), 'GN-••••-' || right(v_code, 4), now() + make_interval(days => least(greatest(p_days, 1), 90)));
  return jsonb_build_object('code', v_code, 'name', p.full_name);
end $$;

create function public.revoke_invitation(p_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v invitations;
begin
  select * into v from invitations where id = p_id;
  perform app_private.require(v.establishment_id, case when v.role is null then 'students.manage' else 'settings.manage' end);
  update invitations set revoked_at = now() where id = p_id and used_at is null;
end $$;

-- Recherche d'un code, freinée après vingt essais manqués en une heure.
create function app_private.find_invitation(p_code text) returns public.invitations
language plpgsql security definer set search_path = public, pg_temp as $$
declare v invitations; v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')); v_source text;
begin
  v_source := coalesce(auth.uid()::text, encode(sha256(convert_to(split_part(coalesce(
    (nullif(current_setting('request.headers', true), '')::json) ->> 'x-forwarded-for', 'local'), ',', 1), 'UTF8')), 'hex'));
  delete from app_private.invitation_attempts where at < now() - interval '1 hour';
  if (select count(*) from app_private.invitation_attempts where source = v_source) >= 20 then return null; end if;
  if left(v_code, 2) = 'GN' then v_code := substr(v_code, 3); end if;
  v_code := 'GN-' || substr(v_code, 1, 4) || '-' || substr(v_code, 5, 4);
  select * into v from invitations
  where code_hash = encode(sha256(convert_to(v_code, 'UTF8')), 'hex') and used_at is null and revoked_at is null and expires_at > now();
  if v.id is null then insert into app_private.invitation_attempts (source) values (v_source); end if;
  return v;
end $$;

create function public.preview_invitation(p_code text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v invitations;
begin
  v := app_private.find_invitation(p_code);
  if v.id is null then return jsonb_build_object('ok', false); end if;
  return (
    select jsonb_build_object('ok', true, 'establishment', e.name, 'given_names', p.given_names, 'role', r.label,
      'kind', case when v.role is not null then 'staff' when exists (select 1 from student_records s where s.person_id = p.id) then 'student' else 'parent' end,
      'children', (select coalesce(jsonb_agg(split_part(sp.given_names, ' ', 1)), '[]')
                   from guardian_links g join student_records s on s.id = g.student_record_id join persons sp on sp.id = s.person_id
                   where g.guardian_person_id = p.id))
    from persons p join establishments e on e.id = p.establishment_id left join staff_roles r on r.code = v.role
    where p.id = v.person_id);
end $$;

create function app_private.use_invitation(v public.invitations, p_profile uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare p persons;
begin
  select * into p from persons where id = v.person_id for update;
  if p.profile_id is not null and p.profile_id <> p_profile then perform app_private.fail('Cette personne a déjà un compte'); end if;
  update persons set profile_id = p_profile where id = p.id;
  if v.role is not null then
    insert into memberships (profile_id, establishment_id, role) values (p_profile, v.establishment_id, v.role)
    on conflict (profile_id, establishment_id, role) do update set status = 'active';
    if v.role in ('teacher', 'director_of_studies') then
      perform set_config('app.erp_accounts', 'on', true);
      update profiles set role = 'teacher' where id = p_profile and role = 'student';
      perform set_config('app.erp_accounts', 'off', true);
    end if;
  end if;
  update invitations set used_at = now(), used_by = p_profile where id = v.id;
end $$;

create function public.accept_invitation(p_code text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v invitations;
begin
  if auth.uid() is null then raise exception 'Connectez-vous d''abord' using errcode = '42501'; end if;
  v := app_private.find_invitation(p_code);
  if v.id is null then return jsonb_build_object('ok', false); end if;
  perform app_private.use_invitation(v, auth.uid());
  return jsonb_build_object('ok', true, 'establishment_id', v.establishment_id);
end $$;

-- Le code, remis par l'école, vaut vérification : le compte est créé sans email de confirmation.
create function public.register_with_invitation(p_code text, p_email text, p_password text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v invitations; v_profile uuid; p persons;
begin
  v := app_private.find_invitation(p_code);
  if v.id is null then return jsonb_build_object('ok', false, 'message', 'Code inconnu, déjà utilisé ou expiré'); end if;
  if exists (select 1 from auth.users where lower(email) = lower(trim(p_email))) then
    return jsonb_build_object('ok', false, 'message', 'Cette adresse a déjà un compte : connectez-vous, puis saisissez votre code');
  end if;
  select * into p from persons where id = v.person_id;
  v_profile := app_private.create_login(p_email, p.given_names || ' ' || p.family_name, p_password);
  perform app_private.use_invitation(v, v_profile);
  update persons set email = coalesce(email, lower(trim(p_email))) where id = p.id;
  return jsonb_build_object('ok', true, 'establishment_id', v.establishment_id);
end $$;

-- ─── Création d'une école en libre-service ─────────────────────────────────
create function app_private.build_structure(p_est uuid, p_structure jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare c jsonb; l jsonb; v_cycle uuid; v_level uuid; v_program uuid; v_scheme uuid; v_year uuid; v_y integer; v_plan uuid;
  v_ins uuid; v_sco uuid; i integer; pos integer := 0; lp integer; n integer; v_tuition bigint; v_reg bigint;
begin
  select id into v_scheme from grading_schemes where establishment_id = p_est limit 1;
  select id, extract(year from starts_on)::integer into v_year, v_y from academic_years where establishment_id = p_est and status = 'current';
  insert into fee_types (establishment_id, code, name, category, revenue_account) values (p_est, 'INS', 'Frais d''inscription', 'registration', '7061') returning id into v_ins;
  insert into fee_types (establishment_id, code, name, category, revenue_account) values (p_est, 'SCO', 'Frais de scolarité', 'tuition', '7062') returning id into v_sco;
  insert into subjects (establishment_id, code, name, color)
  select p_est, x.code, x.name, x.color from (values
    ('MATH', 'Mathématiques', 'indigo'), ('FR', 'Français', 'garance'), ('ANG', 'Anglais', 'safran'), ('PC', 'Physique-Chimie', 'vert'),
    ('SVT', 'Sciences de la vie et de la Terre', 'vert'), ('HG', 'Histoire-Géographie', 'safran'), ('EPS', 'Éducation physique', 'garance'),
    ('ECM', 'Éducation civique et morale', 'indigo'), ('INFO', 'Informatique', 'indigo')) as x (code, name, color);
  for c in select * from jsonb_array_elements(coalesce(p_structure, '[]')) loop
    pos := pos + 1; lp := 0;
    insert into cycles (establishment_id, name, kind, position) values (p_est, left(c ->> 'name', 80), c ->> 'kind', pos) returning id into v_cycle;
    insert into programs (establishment_id, cycle_id, grading_scheme_id, code, name)
    values (p_est, v_cycle, v_scheme, 'P' || pos, left(c ->> 'name', 80)) returning id into v_program;
    insert into program_subjects (establishment_id, program_id, subject_id, coefficient, weekly_hours)
    select p_est, v_program, j.id,
      case j.code when 'MATH' then 4 when 'FR' then 4 when 'PC' then 3 when 'SVT' then 3 when 'ANG' then 2 when 'HG' then 2 else 1 end,
      case j.code when 'MATH' then 5 when 'FR' then 5 when 'ECM' then 1 when 'INFO' then 1 when 'EPS' then 2 else 3 end
    from subjects j where j.establishment_id = p_est;
    for l in select * from jsonb_array_elements(coalesce(c -> 'levels', '[]')) loop
      lp := lp + 1;
      n := least(greatest(coalesce((l ->> 'classes')::integer, 1), 0), 12);
      insert into levels (establishment_id, cycle_id, name, position) values (p_est, v_cycle, left(l ->> 'name', 40), lp) returning id into v_level;
      for i in 1..n loop
        insert into classes (establishment_id, academic_year_id, program_id, level_id, name, capacity)
        values (p_est, v_year, v_program, v_level, left(l ->> 'name', 40) || case when n > 1 then ' ' || chr(64 + i) else '' end, 45);
      end loop;
    end loop;
    v_tuition := coalesce(nullif(c ->> 'tuition', '')::bigint, 0);
    v_reg := coalesce(nullif(c ->> 'registration', '')::bigint, 0);
    if v_tuition > 0 or v_reg > 0 then
      insert into fee_plans (establishment_id, academic_year_id, program_id, name) values (p_est, v_year, v_program, left(c ->> 'name', 70) || ' — échéancier') returning id into v_plan;
      if v_reg > 0 then
        insert into fee_plan_lines (establishment_id, fee_plan_id, fee_type_id, label, amount, due_on) values (p_est, v_plan, v_ins, 'Inscription', v_reg, make_date(v_y, 9, 30));
      end if;
      if v_tuition >= 3 then
        insert into fee_plan_lines (establishment_id, fee_plan_id, fee_type_id, label, amount, due_on)
        select p_est, v_plan, v_sco, 'Scolarité, tranche ' || t.n, case when t.n < 3 then v_tuition / 3 else v_tuition - 2 * (v_tuition / 3) end, t.d
        from (values (1, make_date(v_y, 10, 31)), (2, make_date(v_y + 1, 1, 31)), (3, make_date(v_y + 1, 4, 30))) as t (n, d);
      end if;
    end if;
  end loop;
end $$;

create function public.create_school(p jsonb) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user auth.users; v_tenant uuid; v_est uuid; v_person uuid; v_y integer; v_year uuid; v_names text[]; v_code text;
begin
  select * into v_user from auth.users where id = auth.uid();
  if v_user.id is null or v_user.email_confirmed_at is null then raise exception 'Confirmez d''abord votre adresse email' using errcode = '42501'; end if;
  if exists (select 1 from tenants where owner_id = v_user.id) then
    perform app_private.fail('Vous avez déjà créé un établissement. Les suivants s''ajoutent avec INOV AFRIK.');
  end if;
  if char_length(trim(coalesce(p ->> 'name', ''))) not between 3 and 120 then perform app_private.fail('Indiquez le nom de l''école'); end if;
  v_code := upper(regexp_replace(coalesce(p ->> 'code', ''), '[^A-Za-z0-9]', '', 'g'));
  if char_length(v_code) not between 2 and 8 then perform app_private.fail('Le sigle compte 2 à 8 lettres ou chiffres'); end if;
  if jsonb_array_length(coalesce(p -> 'structure', '[]')) = 0 then perform app_private.fail('Choisissez au moins un cycle'); end if;

  insert into tenants (name, slug, plan, subscription_ends_on, contact_email, contact_phone, owner_id)
  values (trim(p ->> 'name'), lower(v_code) || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8), 'essentiel', current_date + 30,
          v_user.email, nullif(trim(p ->> 'phone'), ''), v_user.id)
  returning id into v_tenant;
  insert into establishments (tenant_id, name, code, kind, city, phone, email, motto, currency)
  values (v_tenant, trim(p ->> 'name'), v_code, coalesce(nullif(p ->> 'kind', ''), 'secondaire'), nullif(trim(p ->> 'city'), ''),
          nullif(trim(p ->> 'phone'), ''), v_user.email, nullif(trim(p ->> 'motto'), ''), coalesce(nullif(p ->> 'currency', ''), 'XOF'))
  returning id into v_est;
  insert into establishment_modules (establishment_id, module, enabled) select v_est, code, code <> 'lms' from erp_modules;
  insert into grading_schemes (establishment_id, code, name) values (v_est, 'sur-20', 'Notation sur 20');
  v_y := extract(year from current_date)::integer - case when extract(month from current_date) < 8 then 1 else 0 end;
  insert into academic_years (establishment_id, label, starts_on, ends_on, status)
  values (v_est, v_y || '-' || (v_y + 1), make_date(v_y, 9, 1), make_date(v_y + 1, 7, 31), 'current') returning id into v_year;
  insert into terms (establishment_id, academic_year_id, name, position, starts_on, ends_on) values
    (v_est, v_year, '1er trimestre', 1, make_date(v_y, 9, 1), make_date(v_y, 12, 31)),
    (v_est, v_year, '2e trimestre', 2, make_date(v_y + 1, 1, 1), make_date(v_y + 1, 3, 31)),
    (v_est, v_year, '3e trimestre', 3, make_date(v_y + 1, 4, 1), make_date(v_y + 1, 7, 31));
  insert into bell_slots (establishment_id, label, starts_at, ends_at, position, is_break) values
    (v_est, 'H1', '07:00', '07:55', 1, false), (v_est, 'H2', '07:55', '08:50', 2, false), (v_est, 'H3', '08:50', '09:45', 3, false),
    (v_est, 'Récréation', '09:45', '10:10', 4, true), (v_est, 'H4', '10:10', '11:05', 5, false), (v_est, 'H5', '11:05', '12:00', 6, false),
    (v_est, 'H6', '15:00', '15:55', 7, false), (v_est, 'H7', '15:55', '16:50', 8, false);
  insert into ledger_accounts (establishment_id, code, name, kind) values
    (v_est, '411', 'Clients — familles', 'asset'), (v_est, '521', 'Banque', 'asset'), (v_est, '552', 'Portefeuille Mobile Money', 'asset'),
    (v_est, '571', 'Caisse', 'asset'), (v_est, '706', 'Frais de scolarité', 'income'), (v_est, '605', 'Autres achats', 'expense');
  perform app_private.build_structure(v_est, p -> 'structure');

  v_names := regexp_split_to_array(trim(coalesce(nullif((select full_name from profiles where id = v_user.id), ''), split_part(v_user.email, '@', 1))), '[[:space:]]+');
  insert into persons (establishment_id, profile_id, family_name, given_names, email, phone)
  values (v_est, v_user.id, upper(v_names[array_upper(v_names, 1)]),
          coalesce(nullif(array_to_string(v_names[1:array_upper(v_names, 1) - 1], ' '), ''), v_names[1]), v_user.email, nullif(trim(p ->> 'phone'), ''))
  returning id into v_person;
  insert into staff_records (establishment_id, person_id, staff_number, job_title) values (v_est, v_person, 'P-0001', 'Fondateur');
  insert into memberships (profile_id, establishment_id, role) values (v_user.id, v_est, 'admin');
  return v_est;
end $$;

-- ─── Contexte de l'utilisateur connecté ────────────────────────────────────
create function public.erp_context() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with est as (
    select e.id, e.name, e.code, e.kind, e.city, e.currency, e.timezone, e.brand_color, e.is_demo, e.tenant_id from establishments e where e.id in (select my_establishments())
  ), staff as (
    select m.establishment_id, array_agg(distinct m.role) as roles, array_agg(distinct c.cap) filter (where c.cap is not null) as caps
    from memberships m left join lateral unnest(role_caps(m.establishment_id, m.role) || m.extra_capabilities) as c (cap) on true
    where m.profile_id = auth.uid() and m.status = 'active' group by 1
    union all
    select e.id, '{support}', (select array_agg(code) from capabilities where code not in ('health.access', 'payroll.manage'))
    from support_sessions s join establishments e on e.tenant_id = s.tenant_id where s.platform_admin_id = auth.uid() and s.ended_at is null and now() < s.ends_at and is_platform_admin()
      and not exists (select 1 from memberships m where m.profile_id = auth.uid() and m.establishment_id = e.id and m.status = 'active')
  )
  select jsonb_build_object(
    'platform_admin', is_platform_admin(),
    'owns_tenant', exists (select 1 from tenants where owner_id = auth.uid()),
    'suspended', exists (select 1 from memberships m join establishments e on e.id = m.establishment_id join tenants t on t.id = e.tenant_id where m.profile_id = auth.uid() and t.status = 'suspended')
      and not exists (select 1 from est),
    'establishments', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'code', e.code, 'kind', e.kind, 'city', e.city, 'currency', e.currency, 'timezone', e.timezone, 'color', e.brand_color, 'is_demo', e.is_demo,
      'roles', coalesce(to_jsonb(s.roles), '[]'), 'caps', coalesce(to_jsonb(s.caps), '[]'),
      'limits', app_private.my_limits(e.id),
      'trial_ends_on', (select t.subscription_ends_on from tenants t where t.id = e.tenant_id),
      'modules', (select coalesce(jsonb_agg(m.module), '[]') from establishment_modules m where m.establishment_id = e.id and m.enabled),
      'year', (select jsonb_build_object('id', y.id, 'label', y.label) from academic_years y where y.establishment_id = e.id and y.status = 'current'),
      'staff_id', (select sr.id from staff_records sr join persons p on p.id = sr.person_id where p.profile_id = auth.uid() and sr.establishment_id = e.id limit 1),
      'students', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.full_name, 'self', p.profile_id is not distinct from auth.uid(), 'class', (select c.name from enrollments n join classes c on c.id = n.class_id where n.student_record_id = r.id order by (n.status = 'enrolled') desc, n.enrolled_on desc limit 1)) order by r.full_name), '[]')
        from student_records r join persons p on p.id = r.person_id where r.establishment_id = e.id and r.id in (select my_students())),
      'support', (select jsonb_build_object('reason', x.reason, 'ends_at', x.ends_at, 'by', pr.full_name) from support_sessions x join profiles pr on pr.id = x.platform_admin_id where x.tenant_id = e.tenant_id and x.ended_at is null and now() < x.ends_at limit 1)
    ) order by e.name), '[]') from est e left join staff s on s.establishment_id = e.id));
$$;

-- ─── Exécution ──────────────────────────────────────────────────────────────
revoke execute on function app_private.my_limits(uuid), app_private.find_invitation(text),
  app_private.use_invitation(public.invitations, uuid), app_private.build_structure(uuid, jsonb) from public, anon, authenticated;
-- Le déclencheur s'exécute avec les droits de l'appelant : il lui faut ce seul accès.
grant usage on schema app_private to authenticated;
revoke execute on function app_private.is_blocked(uuid, text, text) from public, anon;
grant execute on function app_private.is_blocked(uuid, text, text) to authenticated;
do $$ declare f text; begin
  foreach f in array array['erp_context()', 'save_role(uuid,text,text,text,text[],jsonb)', 'reset_role(uuid,text)', 'create_invitation(uuid,text,integer)',
    'revoke_invitation(uuid)', 'preview_invitation(text)', 'accept_invitation(text)', 'register_with_invitation(text,text,text)', 'create_school(jsonb)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
grant execute on function public.preview_invitation(text), public.register_with_invitation(text, text, text) to anon;
