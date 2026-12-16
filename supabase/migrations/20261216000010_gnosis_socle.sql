-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — socle multi-établissements
-- Clients, établissements, appartenances, capacités, personnes, journal.
-- Le LMS existant n'est pas modifié : ces tables s'ajoutent.
-- ═══════════════════════════════════════════════════════════════════════════

create schema if not exists app_private;
revoke all on schema app_private from public;

-- Colonnes communes, recopiées par « like … including all ».
create table app_private.base (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  created_by uuid default auth.uid()
);

-- ─── Clients et établissements ────────────────────────────────────────────
create table public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  status text not null default 'active' check (status in ('active', 'suspended')),
  plan text not null default 'essentiel' check (plan in ('essentiel', 'etablissement', 'groupe')),
  subscription_ends_on date,
  student_limit integer check (student_limit > 0),
  contact_email text,
  contact_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.establishments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id),
  name text not null check (char_length(name) between 2 and 160),
  code text not null check (code ~ '^[A-Z0-9]{2,8}$'),
  kind text not null default 'secondaire' check (kind in ('maternelle', 'primaire', 'secondaire', 'superieur', 'professionnel', 'groupe')),
  motto text,
  address text,
  city text,
  country text not null default 'Togo',
  phone text,
  email text,
  website text,
  head_name text,
  head_title text not null default 'Le Directeur',
  timezone text not null default 'Africa/Lome',
  currency text not null default 'XOF' check (currency ~ '^[A-Z]{3}$'),
  locale text not null default 'fr-TG',
  brand_color text not null default '#0E5A47' check (brand_color ~ '^#[0-9A-Fa-f]{6}$'),
  absence_threshold integer not null default 3 check (absence_threshold between 1 and 30),
  absence_window_days integer not null default 30 check (absence_window_days between 7 and 180),
  discount_limit_percent integer not null default 20 check (discount_limit_percent between 0 and 100),
  reminder_steps integer[] not null default '{3,15,30}',
  library_max_loans smallint not null default 3 check (library_max_loans between 1 and 20),
  library_penalty_per_day bigint not null default 50 check (library_penalty_per_day >= 0),
  matricule_format text not null default '{ANNEE}-{CODE}-{SEQ}',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, code)
);
alter table app_private.base add constraint base_establishment_fk foreign key (establishment_id) references public.establishments (id);

create table public.erp_modules (
  code text primary key,
  label text not null,
  phase smallint not null default 1,
  position smallint not null default 0
);

create table public.establishment_modules (
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  module text not null references public.erp_modules (code),
  enabled boolean not null default true,
  primary key (establishment_id, module)
);

-- ─── Rôles et capacités ───────────────────────────────────────────────────
create table public.staff_roles (
  code text primary key,
  label text not null,
  description text,
  position smallint not null default 0
);

create table public.capabilities (
  code text primary key check (code ~ '^[a-z]+\.[a-z_]+$'),
  label text not null,
  domain text not null
);

create table public.role_capabilities (
  role text not null references public.staff_roles (code),
  capability text not null references public.capabilities (code),
  primary key (role, capability)
);

-- Si un établissement ajuste un rôle, ces lignes remplacent le paquet par défaut.
create table public.establishment_role_capabilities (
  establishment_id uuid not null references public.establishments (id) on delete cascade,
  role text not null references public.staff_roles (code),
  capability text not null references public.capabilities (code),
  primary key (establishment_id, role, capability)
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  establishment_id uuid not null references public.establishments (id),
  role text not null references public.staff_roles (code),
  status text not null default 'active' check (status in ('active', 'suspended')),
  extra_capabilities text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, establishment_id, role)
);
create index memberships_establishment_idx on public.memberships (establishment_id);

create table public.platform_admins (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.support_sessions (
  id uuid primary key default gen_random_uuid(),
  platform_admin_id uuid not null references public.profiles (id),
  tenant_id uuid not null references public.tenants (id),
  reason text not null check (char_length(reason) >= 10),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  ended_at timestamptz,
  check (ends_at > starts_at and ends_at <= starts_at + interval '4 hours')
);
create index support_sessions_tenant_idx on public.support_sessions (tenant_id);
create index support_sessions_admin_idx on public.support_sessions (platform_admin_id);

-- ─── Personnes ────────────────────────────────────────────────────────────
-- Une personne appartient à un établissement. Un même compte peut être
-- enseignant dans l'un et parent dans l'autre : deux personnes, un login.
create table public.persons (
  like app_private.base including all,
  profile_id uuid references public.profiles (id) on delete set null,
  family_name text not null check (char_length(family_name) between 1 and 80),
  given_names text not null check (char_length(given_names) between 1 and 120),
  full_name text generated always as (family_name || ' ' || given_names) stored,
  sex text check (sex in ('F', 'M')),
  birth_date date check (birth_date > '1900-01-01'),
  birth_place text,
  nationality text default 'Togolaise',
  phone text,
  email text,
  address text,
  city text,
  profession text,
  photo_path text,
  notify_email boolean not null default true,
  notify_sms boolean not null default true,
  notify_whatsapp boolean not null default false,
  status text not null default 'active' check (status in ('active', 'inactive')),
  unique (establishment_id, profile_id)
);
create index persons_name_idx on public.persons (establishment_id, full_name);
create index persons_profile_idx on public.persons (profile_id);

-- ─── Journal : rattachement à l'établissement ─────────────────────────────
alter table public.audit_logs add column establishment_id uuid references public.establishments (id);
create index audit_logs_establishment_idx on public.audit_logs (establishment_id, created_at desc);

-- ─── Numérotation sans trou ───────────────────────────────────────────────
create table public.number_sequences (
  establishment_id uuid not null references public.establishments (id),
  kind text not null,
  year integer not null,
  last_value integer not null default 0,
  primary key (establishment_id, kind, year)
);

-- La ligne reste verrouillée jusqu'à la fin de la transaction : deux reçus
-- simultanés ne prennent jamais le même numéro.
create function app_private.next_number(p_est uuid, p_kind text, p_year integer)
returns integer language sql security definer set search_path = public, pg_temp as $$
  insert into number_sequences as s (establishment_id, kind, year, last_value)
  values (p_est, p_kind, p_year, 1)
  on conflict (establishment_id, kind, year) do update set last_value = s.last_value + 1
  returning last_value;
$$;

-- ─── Droits : tout passe par ces fonctions ────────────────────────────────
create function public.is_platform_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from platform_admins a join profiles p on p.id = a.profile_id
    where a.profile_id = auth.uid() and a.is_active and p.is_active
  );
$$;

create function public.role_caps(p_est uuid, p_role text) returns text[]
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when p_role = 'admin' then (select array_agg(code) from capabilities)
    when exists (select 1 from establishment_role_capabilities where establishment_id = p_est and role = p_role)
      then (select array_agg(capability) from establishment_role_capabilities where establishment_id = p_est and role = p_role)
    else coalesce((select array_agg(capability) from role_capabilities where role = p_role), '{}')
  end;
$$;

-- Établissements où l'utilisateur détient au moins une des capacités demandées.
create function public.est_with(p_caps text[]) returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select m.establishment_id
  from memberships m
  join profiles p on p.id = m.profile_id
  join establishments e on e.id = m.establishment_id
  join tenants t on t.id = e.tenant_id
  where m.profile_id = auth.uid() and m.status = 'active' and p.is_active and t.status = 'active'
    and (m.extra_capabilities && p_caps or role_caps(m.establishment_id, m.role) && p_caps)
  union
  -- Assistance chronométrée : jamais le dossier médical.
  select e.id
  from support_sessions s join establishments e on e.tenant_id = s.tenant_id
  where s.platform_admin_id = auth.uid() and s.ended_at is null and now() < s.ends_at
    and is_platform_admin() and not (p_caps <@ array['health.access', 'payroll.manage']);
$$;

create function public.can(p_est uuid, p_cap text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select p_est in (select est_with(array[p_cap]));
$$;

-- Tous les établissements liés au compte : personnel, élève ou responsable.
create function public.my_establishments() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select x.id from (
    select m.establishment_id as id from memberships m where m.profile_id = auth.uid() and m.status = 'active'
    union select pe.establishment_id from persons pe where pe.profile_id = auth.uid() and pe.status = 'active'
  ) x
  join establishments e on e.id = x.id
  join tenants t on t.id = e.tenant_id and t.status = 'active'
  join profiles p on p.id = auth.uid() and p.is_active
  union
  select e.id from support_sessions s join establishments e on e.tenant_id = s.tenant_id
  where s.platform_admin_id = auth.uid() and s.ended_at is null and now() < s.ends_at and is_platform_admin();
$$;

create function public.my_staff_establishments() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select m.establishment_id from memberships m
  join profiles p on p.id = m.profile_id and p.is_active
  join establishments e on e.id = m.establishment_id
  join tenants t on t.id = e.tenant_id and t.status = 'active'
  where m.profile_id = auth.uid() and m.status = 'active'
  union
  select e.id from support_sessions s join establishments e on e.tenant_id = s.tenant_id
  where s.platform_admin_id = auth.uid() and s.ended_at is null and now() < s.ends_at and is_platform_admin();
$$;

create function app_private.require(p_est uuid, p_cap text) returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if p_est is null then
    raise exception 'Élément introuvable' using errcode = 'P0002';
  end if;
  if not can(p_est, p_cap) then
    raise exception 'Vous n''avez pas le droit de faire cette opération' using errcode = '42501';
  end if;
end $$;

-- ─── Déclencheurs communs ─────────────────────────────────────────────────
-- Journal : on garde les colonnes modifiées. Les dossiers confidentiels ne
-- laissent dans le journal que le nom des champs touchés, jamais leur valeur.
create function app_private.audit_row() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_old jsonb := case when tg_op = 'INSERT' then '{}'::jsonb else to_jsonb(old) end;
  v_new jsonb := case when tg_op = 'DELETE' then '{}'::jsonb else to_jsonb(new) end;
  v_rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  v_secret boolean := tg_argv[0] = 'secret';
  v_diff jsonb := '{}';
  k text;
begin
  if coalesce(current_setting('app.skip_audit', true), '') = 'on' then return null; end if;
  if tg_op = 'UPDATE' then
    for k in select key from jsonb_each(v_new) where key not in ('updated_at', 'full_name', 'snapshot') and v_old -> key is distinct from value loop
      v_diff := v_diff || jsonb_build_object(k, case when v_secret then '"modifié"'::jsonb
        else jsonb_build_object('avant', v_old -> k, 'apres', v_new -> k) end);
    end loop;
    if v_diff = '{}' then return null; end if;
  elsif not v_secret then
    v_diff := jsonb_strip_nulls(jsonb_build_object(
      'libelle', coalesce(v_rec ->> 'full_name', v_rec ->> 'name', v_rec ->> 'title', v_rec ->> 'label', v_rec ->> 'number', v_rec ->> 'code'),
      'statut', v_rec ->> 'status', 'montant', coalesce(v_rec ->> 'amount', v_rec ->> 'total')));
  end if;
  insert into audit_logs (actor_id, action, entity, entity_id, details, establishment_id)
  values ((select p.id from profiles p where p.id = auth.uid()),
          case tg_op when 'INSERT' then 'creation' when 'UPDATE' then 'modification' else 'suppression' end,
          tg_table_name, coalesce(v_rec ->> 'id', ''), v_diff,
          case when tg_table_name = 'establishments' then (v_rec ->> 'id')::uuid else (v_rec ->> 'establishment_id')::uuid end);
  return null;
end $$;

-- Une ligne ne peut pas pointer vers l'établissement d'un autre client.
create function app_private.check_establishment() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_row jsonb := to_jsonb(new);
  v_est uuid;
  i integer := 0;
begin
  if tg_op = 'UPDATE' and new.establishment_id is distinct from old.establishment_id then
    raise exception 'Une ligne ne change pas d''établissement' using errcode = '42501';
  end if;
  while i < tg_nargs loop
    if v_row ->> tg_argv[i] is not null then
      execute format('select establishment_id from public.%I where id = $1', tg_argv[i + 1])
        into v_est using (v_row ->> tg_argv[i])::uuid;
      if v_est is distinct from new.establishment_id then
        raise exception 'Référence vers un autre établissement (%)', tg_argv[i] using errcode = '42501';
      end if;
    end if;
    i := i + 2;
  end loop;
  return new;
end $$;

-- Sécurise une table métier en un appel : RLS, droits, index, journal,
-- horodatage et contrôle des références entre établissements.
--   p_read  : capacités de lecture ; null = tout compte lié à l'établissement ;
--             '{staff}' = tout le personnel.
--   p_write : capacités d'écriture directe ; null = écriture par fonction seulement.
--   p_link  : condition de lecture supplémentaire (élève, responsable, enseignant).
create function app_private.secure(
  p_table text, p_read text[], p_write text[] default null, p_link text default null,
  p_secret boolean default false, p_delete boolean default false
) returns void language plpgsql as $$
declare
  fk record;
  v_args text := '';
  v_read text := case
    when p_read is null then 'establishment_id in (select public.my_establishments())'
    when p_read = '{staff}' then 'establishment_id in (select public.my_staff_establishments())'
    else format('establishment_id in (select public.est_with(%L::text[]))', p_read) end;
  v_write text := format('establishment_id in (select public.est_with(%L::text[]))', p_write);
begin
  execute format('alter table public.%I enable row level security', p_table);
  execute format('revoke all on public.%I from anon, authenticated', p_table);
  execute format('grant select on public.%I to authenticated', p_table);
  execute format('create policy %I on public.%I for select to authenticated using (%s)', p_table || '_lecture', p_table,
    v_read || coalesce(' or (' || p_link || ')', ''));
  if p_write is not null then
    execute format('grant insert, update on public.%I to authenticated', p_table);
    execute format('create policy %I on public.%I for insert to authenticated with check (%s)', p_table || '_ajout', p_table, v_write);
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)', p_table || '_modification', p_table, v_write, v_write);
    if p_delete then
      execute format('grant delete on public.%I to authenticated', p_table);
      execute format('create policy %I on public.%I for delete to authenticated using (%s)', p_table || '_suppression', p_table, v_write);
    end if;
  end if;

  execute format('create index if not exists %I on public.%I (establishment_id)', p_table || '_est_idx', p_table);
  if not exists (select 1 from pg_constraint where conrelid = format('public.%I', p_table)::regclass and contype = 'f' and confrelid = 'public.establishments'::regclass) then
    execute format('alter table public.%I add foreign key (establishment_id) references public.establishments (id)', p_table);
  end if;
  for fk in
    select a.attname as col, c.confrelid::regclass::text as target, r.relname
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_class r on r.oid = c.confrelid
    where c.conrelid = format('public.%I', p_table)::regclass and c.contype = 'f' and array_length(c.conkey, 1) = 1
      and c.confrelid <> 'public.establishments'::regclass
  loop
    execute format('create index if not exists %I on public.%I (%I)', left(p_table || '_' || fk.col, 58) || '_idx', p_table, fk.col);
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = fk.relname and column_name = 'establishment_id') then
      v_args := v_args || case when v_args = '' then '' else ', ' end || quote_literal(fk.col) || ', ' || quote_literal(fk.relname);
    end if;
  end loop;
  execute format('create trigger a_etablissement before insert or update on public.%I for each row execute function app_private.check_establishment(%s)', p_table, v_args);
  execute format('create trigger b_horodatage before update on public.%I for each row execute function public.set_updated_at()', p_table);
  execute format('create trigger z_journal after insert or update or delete on public.%I for each row execute function app_private.audit_row(%L)', p_table, case when p_secret then 'secret' else '' end);
end $$;

-- ─── RLS du socle ─────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['tenants','establishments','erp_modules','establishment_modules','staff_roles','capabilities',
    'role_capabilities','establishment_role_capabilities','memberships','platform_admins','support_sessions','number_sequences'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
  foreach t in array array['erp_modules','staff_roles','capabilities','role_capabilities'] loop
    execute format('grant select on public.%I to authenticated', t);
    execute format('create policy reference_lecture on public.%I for select to authenticated using (true)', t);
  end loop;
end $$;

grant select, insert, update on public.tenants to authenticated;
create policy tenants_plateforme on public.tenants for all to authenticated
  using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy tenants_membres on public.tenants for select to authenticated
  using (id in (select e.tenant_id from public.establishments e where e.id in (select public.my_establishments())));

grant select on public.establishments to authenticated;
grant update (name, kind, motto, address, city, country, phone, email, website, head_name, head_title, timezone, currency, locale,
  brand_color, absence_threshold, absence_window_days, discount_limit_percent, reminder_steps, library_max_loans, library_penalty_per_day, matricule_format) on public.establishments to authenticated;
create policy establishments_lecture on public.establishments for select to authenticated
  using (id in (select public.my_establishments()) or public.is_platform_admin());
create policy establishments_modification on public.establishments for update to authenticated
  using (id in (select public.est_with('{establishment.manage}'))) with check (id in (select public.est_with('{establishment.manage}')));

grant select, insert, update on public.establishment_modules to authenticated;
create policy modules_lecture on public.establishment_modules for select to authenticated
  using (establishment_id in (select public.my_establishments()) or public.is_platform_admin());
create policy modules_ecriture on public.establishment_modules for all to authenticated
  using (establishment_id in (select public.est_with('{establishment.manage}')) or public.is_platform_admin())
  with check (establishment_id in (select public.est_with('{establishment.manage}')) or public.is_platform_admin());

grant select, insert, delete on public.establishment_role_capabilities to authenticated;
create policy roles_lecture on public.establishment_role_capabilities for select to authenticated
  using (establishment_id in (select public.my_staff_establishments()));
create policy roles_ajout on public.establishment_role_capabilities for insert to authenticated
  with check (establishment_id in (select public.est_with('{settings.manage}')) and role <> 'admin');
create policy roles_retrait on public.establishment_role_capabilities for delete to authenticated
  using (establishment_id in (select public.est_with('{settings.manage}')));

grant select on public.memberships to authenticated;
create policy memberships_lecture on public.memberships for select to authenticated
  using (profile_id = (select auth.uid()) or establishment_id in (select public.est_with('{settings.manage}')));

grant select on public.platform_admins to authenticated;
create policy platform_admins_lecture on public.platform_admins for select to authenticated using (profile_id = (select auth.uid()));
grant select on public.support_sessions to authenticated;
create policy support_lecture on public.support_sessions for select to authenticated
  using (public.is_platform_admin() or tenant_id in (
    select e.tenant_id from public.establishments e where e.id in (select public.est_with('{audit.view}'))));

create trigger z_journal after update on public.establishments for each row execute function app_private.audit_row('');
create trigger establishments_horodatage before update on public.establishments for each row execute function public.set_updated_at();
create trigger tenants_horodatage before update on public.tenants for each row execute function public.set_updated_at();

create policy audit_etablissement on public.audit_logs for select to authenticated
  using (establishment_id in (select public.est_with('{audit.view}')));

-- Le dernier administrateur d'un établissement ne peut pas être retiré.
create function app_private.protect_last_admin() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.role = 'admin' and old.status = 'active' and (tg_op = 'DELETE' or new.role <> 'admin' or new.status <> 'active')
     and not exists (select 1 from memberships m where m.establishment_id = old.establishment_id and m.role = 'admin' and m.status = 'active' and m.id <> old.id) then
    raise exception 'Un établissement garde toujours un administrateur actif' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger memberships_dernier_admin before update on public.memberships for each row execute function app_private.protect_last_admin();
create trigger z_journal after insert or update on public.memberships for each row execute function app_private.audit_row('');

revoke execute on all functions in schema app_private from public;
do $$
declare f text;
begin
  foreach f in array array['is_platform_admin()','role_caps(uuid,text)','est_with(text[])','can(uuid,text)','my_establishments()','my_staff_establishments()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
