-- ═══════════════════════════════════════════════════════════════════════════
-- Emails et rapports : réglages SMTP modifiables depuis l'administration,
-- campagnes, journal des envois, désabonnement et rapports d'activité.
-- Migration uniquement additive.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.site_settings add column phone text not null default '' check (char_length(phone) <= 120);

-- Chacun peut refuser les emails groupés. Les emails de sécurité restent envoyés.
alter table public.profiles add column email_optout boolean not null default false;

-- ─── Réglages SMTP (une seule ligne) ─────────────────────────────────────
-- Le mot de passe est chiffré par le serveur : sa clé n'est pas dans la base.
create table public.email_settings (
  id boolean primary key default true check (id),
  provider text not null default 'other' check (char_length(provider) <= 30),
  host text not null default '' check (char_length(host) <= 200),
  port integer not null default 587 check (port between 1 and 65535),
  security text not null default 'starttls' check (security in ('starttls', 'tls', 'none')),
  username text not null default '' check (char_length(username) <= 200),
  password_encrypted text check (char_length(password_encrypted) <= 2000),
  sender_name text not null default '' check (char_length(sender_name) <= 120),
  sender_email text not null default '' check (char_length(sender_email) <= 200),
  reply_to text not null default '' check (char_length(reply_to) <= 200),
  last_test_at timestamptz,
  last_test_ok boolean,
  last_test_error text check (char_length(last_test_error) <= 500),
  auth_applied_at timestamptz,
  updated_at timestamptz not null default now()
);
insert into public.email_settings (id) values (true);

alter table public.email_settings enable row level security;
create policy email_settings_select on public.email_settings for select to authenticated using (public.is_admin());
create policy email_settings_update on public.email_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.email_settings from anon;

create function public.audit_email_settings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.host is distinct from old.host or new.username is distinct from old.username
     or new.password_encrypted is distinct from old.password_encrypted
     or new.sender_email is distinct from old.sender_email then
    -- Le journal note le serveur utilisé, jamais le mot de passe.
    perform public.write_audit('email.settings', 'email_settings', 'smtp', jsonb_build_object('title', new.host));
  end if;
  return null;
end $$;

create trigger audit_email_settings after update on public.email_settings
  for each row execute function public.audit_email_settings();

-- ─── Campagnes et journal des envois ─────────────────────────────────────
create table public.email_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null check (char_length(subject) between 3 and 200),
  body text not null check (char_length(body) between 3 and 20000),
  audience text not null check (char_length(audience) <= 80),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index email_campaigns_created_idx on public.email_campaigns (created_at desc);

create table public.email_logs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.email_campaigns (id) on delete cascade,
  kind text not null check (kind in ('test', 'campaign', 'report')),
  recipient text not null check (char_length(recipient) <= 200),
  recipient_id uuid references public.profiles (id) on delete set null,
  recipient_name text not null default '' check (char_length(recipient_name) <= 160),
  subject text not null check (char_length(subject) <= 200),
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  error text check (char_length(error) <= 500),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index email_logs_created_idx on public.email_logs (created_at desc);
create index email_logs_campaign_idx on public.email_logs (campaign_id, status);

alter table public.email_campaigns enable row level security;
alter table public.email_logs enable row level security;
create policy email_campaigns_all on public.email_campaigns for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy email_logs_all on public.email_logs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on public.email_campaigns from anon;
revoke all on public.email_logs from anon;

create function public.audit_email_campaign() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.write_audit('email.campaign', 'email_campaigns', new.id::text, jsonb_build_object('title', new.subject));
  return null;
end $$;

create trigger audit_email_campaign after insert on public.email_campaigns
  for each row execute function public.audit_email_campaign();

-- ─── Rapport des envois ──────────────────────────────────────────────────
create function public.admin_email_report(p_days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 365));
  v_from timestamptz := date_trunc('day', now()) - make_interval(days => v_days - 1);
begin
  if not public.is_admin() then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'days', v_days,
    'sent', (select count(*) from public.email_logs l where l.status = 'sent' and l.created_at >= v_from),
    'failed', (select count(*) from public.email_logs l where l.status = 'failed' and l.created_at >= v_from),
    'pending', (select count(*) from public.email_logs l where l.status = 'pending'),
    'campaigns', (select count(*) from public.email_campaigns c where c.created_at >= v_from),
    'by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day::date, 'sent', (
        select count(*) from public.email_logs l
        where l.status = 'sent' and l.created_at >= d.day and l.created_at < d.day + interval '1 day'
      )) order by d.day)
      from generate_series(v_from, now(), interval '1 day') as d (day)
    ), '[]'::jsonb)
  );
end $$;

-- ─── Rapport d'activité ──────────────────────────────────────────────────
create function public.activity_totals(p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'signups', (select count(*) from public.profiles p where p.role = 'student' and p.created_at >= p_from and p.created_at < p_to),
    'learners', (select count(distinct a.user_id) from public.activities a where a.created_at >= p_from and a.created_at < p_to),
    'lessons', (select count(*) from public.activities a where a.type = 'lesson.completed' and a.created_at >= p_from and a.created_at < p_to),
    'exercises', (select count(*) from public.activities a where a.type = 'exercise.completed' and a.created_at >= p_from and a.created_at < p_to),
    'attempts', (select count(*) from public.attempts t where t.status = 'submitted' and t.submitted_at >= p_from and t.submitted_at < p_to and public.is_scored_attempt(t.assessment_id)),
    'pass_rate', (select round(100.0 * avg(case when t.passed then 1 else 0 end), 1) from public.attempts t where t.status = 'submitted' and t.submitted_at >= p_from and t.submitted_at < p_to and public.is_scored_attempt(t.assessment_id)),
    'average_score', (select round(avg(t.score), 1) from public.attempts t where t.status = 'submitted' and t.submitted_at >= p_from and t.submitted_at < p_to and public.is_scored_attempt(t.assessment_id)),
    'certificates', (select count(*) from public.certificates c where c.issued_at >= p_from and c.issued_at < p_to and c.revoked_at is null),
    'contact_messages', (select count(*) from public.contact_messages m where m.created_at >= p_from and m.created_at < p_to),
    'direct_messages', (select count(*) from public.direct_messages m where m.created_at >= p_from and m.created_at < p_to)
  );
$$;

create function public.admin_activity_report(p_days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 30), 365));
  v_now timestamptz := now();
  v_from timestamptz := date_trunc('day', now()) - make_interval(days => v_days - 1);
  v_previous timestamptz := date_trunc('day', now()) - make_interval(days => 2 * v_days - 1);
begin
  if not public.is_admin() then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'days', v_days,
    'from', v_from,
    'to', v_now,
    'current', public.activity_totals(v_from, v_now),
    'previous', public.activity_totals(v_previous, v_from),
    'by_day', coalesce((
      select jsonb_agg(jsonb_build_object(
        'day', d.day::date,
        'learners', (select count(distinct a.user_id) from public.activities a where a.created_at >= d.day and a.created_at < d.day + interval '1 day'),
        'lessons', (select count(*) from public.activities a where a.type = 'lesson.completed' and a.created_at >= d.day and a.created_at < d.day + interval '1 day')
      ) order by d.day)
      from generate_series(v_from, v_now, interval '1 day') as d (day)
    ), '[]'::jsonb),
    'modules', coalesce((
      select jsonb_agg(jsonb_build_object('title', x.title, 'lessons', x.lessons) order by x.lessons desc, x.title)
      from (
        select m.title, count(*) as lessons
        from public.lesson_progress lp
        join public.lessons l on l.id = lp.lesson_id
        join public.chapters c on c.id = l.chapter_id
        join public.modules m on m.id = c.module_id
        where lp.status = 'completed' and lp.completed_at >= v_from
        group by m.id, m.title
        order by lessons desc
        limit 11
      ) x
    ), '[]'::jsonb),
    'top_students', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'actions', x.actions) order by x.actions desc, x.name)
      from (
        select p.id, coalesce(nullif(p.full_name, ''), p.email) as name, count(*) as actions
        from public.activities a
        join public.profiles p on p.id = a.user_id
        where a.created_at >= v_from
        group by p.id
        order by actions desc
        limit 5
      ) x
    ), '[]'::jsonb)
  );
end $$;

-- ─── Droits d'exécution ──────────────────────────────────────────────────
revoke execute on function public.audit_email_settings() from public, anon, authenticated;
revoke execute on function public.audit_email_campaign() from public, anon, authenticated;
revoke execute on function public.activity_totals(timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.admin_email_report(integer) from public, anon;
revoke execute on function public.admin_activity_report(integer) from public, anon;
grant execute on function public.admin_email_report(integer) to authenticated;
grant execute on function public.admin_activity_report(integer) to authenticated;
