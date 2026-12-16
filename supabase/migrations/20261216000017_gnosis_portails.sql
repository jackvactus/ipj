-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — contexte de session, comptes, portails famille et personnel,
-- indicateurs, plateforme INOV AFRIK, API.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Contexte : tout ce dont le menu a besoin, en un appel ────────────────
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
    'suspended', exists (select 1 from memberships m join establishments e on e.id = m.establishment_id join tenants t on t.id = e.tenant_id where m.profile_id = auth.uid() and t.status = 'suspended')
      and not exists (select 1 from est),
    'establishments', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'code', e.code, 'kind', e.kind, 'city', e.city, 'currency', e.currency, 'timezone', e.timezone, 'color', e.brand_color, 'is_demo', e.is_demo,
      'roles', coalesce(to_jsonb(s.roles), '[]'), 'caps', coalesce(to_jsonb(s.caps), '[]'),
      'modules', (select coalesce(jsonb_agg(m.module), '[]') from establishment_modules m where m.establishment_id = e.id and m.enabled),
      'year', (select jsonb_build_object('id', y.id, 'label', y.label) from academic_years y where y.establishment_id = e.id and y.status = 'current'),
      'staff_id', (select sr.id from staff_records sr join persons p on p.id = sr.person_id where p.profile_id = auth.uid() and sr.establishment_id = e.id limit 1),
      'students', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'name', r.full_name, 'self', p.profile_id is not distinct from auth.uid(), 'class', (select c.name from enrollments n join classes c on c.id = n.class_id where n.student_record_id = r.id order by (n.status = 'enrolled') desc, n.enrolled_on desc limit 1)) order by r.full_name), '[]')
        from student_records r join persons p on p.id = r.person_id where r.establishment_id = e.id and r.id in (select my_students())),
      'support', (select jsonb_build_object('reason', x.reason, 'ends_at', x.ends_at, 'by', pr.full_name) from support_sessions x join profiles pr on pr.id = x.platform_admin_id where x.tenant_id = e.tenant_id and x.ended_at is null and now() < x.ends_at limit 1)
    ) order by e.name), '[]') from est e left join staff s on s.establishment_id = e.id));
$$;

-- ─── Comptes ──────────────────────────────────────────────────────────────
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- « app.erp_accounts » n'est posé que par les fonctions de gestion de comptes ci-dessous.
  if auth.uid() is not null and not public.is_admin() and coalesce(current_setting('app.erp_accounts', true), '') <> 'on' then
    if new.role is distinct from old.role or new.is_active is distinct from old.is_active
       or new.can_manage_content is distinct from old.can_manage_content or new.email is distinct from old.email or new.id is distinct from old.id then
      raise exception 'Modification non autorisée' using errcode = '42501';
    end if;
  end if;
  if old.role = 'admin' and old.is_active and (new.role <> 'admin' or not new.is_active)
     and not exists (select 1 from public.profiles p where p.role = 'admin' and p.is_active and p.id <> old.id) then
    raise exception 'Impossible de retirer le dernier administrateur actif' using errcode = '42501';
  end if;
  return new;
end $$;

create function app_private.create_login(p_email text, p_name text, p_password text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_email text := lower(trim(p_email)); v_id uuid;
begin
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then perform app_private.fail('Adresse email invalide'); end if;
  select id into v_id from auth.users where lower(email) = v_email;
  if v_id is not null then return v_id; end if;
  if char_length(coalesce(p_password, '')) not between 10 and 72 then perform app_private.fail('Le mot de passe doit contenir au moins 10 caractères'); end if;
  v_id := gen_random_uuid();
  perform set_config('app.admin_create_user', 'on', true);
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', left(p_name, 120)), now(), now(), '', '', '', '');
  perform set_config('app.admin_create_user', 'off', true);
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());
  return v_id;
end $$;

-- Ouvre un accès à une personne : famille, élève ou personnel.
create function public.create_person_account(p_person uuid, p_email text, p_password text, p_role text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare p persons; v_profile uuid; v_existing boolean;
begin
  select * into p from persons where id = p_person for update;
  perform app_private.require(p.establishment_id, case when p_role is null then 'students.manage' else 'settings.manage' end);
  if p.profile_id is not null then perform app_private.fail('Cette personne a déjà un compte'); end if;
  if p_role = 'admin' and not exists (select 1 from memberships where profile_id = auth.uid() and establishment_id = p.establishment_id and role = 'admin' and status = 'active') then perform app_private.fail('Seul un administrateur nomme un autre administrateur'); end if;
  select exists (select 1 from auth.users where lower(email) = lower(trim(p_email))) into v_existing;
  v_profile := app_private.create_login(p_email, p.given_names || ' ' || p.family_name, p_password);
  update persons set profile_id = v_profile, email = coalesce(email, lower(trim(p_email))) where id = p.id;
  if p_role is not null then
    insert into memberships (profile_id, establishment_id, role) values (v_profile, p.establishment_id, p_role) on conflict (profile_id, establishment_id, role) do update set status = 'active';
    if p_role in ('teacher', 'director_of_studies') then
      perform set_config('app.erp_accounts', 'on', true);
      update profiles set role = 'teacher' where id = v_profile and role = 'student';
      perform set_config('app.erp_accounts', 'off', true);
    end if;
  end if;
  return jsonb_build_object('profile_id', v_profile, 'existing', v_existing);
end $$;

create function public.save_membership(p_person uuid, p_role text, p_active boolean, p_extra text[] default '{}') returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare p persons;
begin
  select * into p from persons where id = p_person;
  perform app_private.require(p.establishment_id, 'settings.manage');
  if p.profile_id is null then perform app_private.fail('Créez d''abord le compte de cette personne'); end if;
  if p.profile_id = auth.uid() then perform app_private.fail('Vous ne modifiez pas vos propres droits'); end if;
  if (p_role = 'admin' or 'settings.manage' = any (p_extra)) and not exists (select 1 from memberships where profile_id = auth.uid() and establishment_id = p.establishment_id and role = 'admin' and status = 'active') then perform app_private.fail('Seul un administrateur peut accorder ce droit'); end if;
  if exists (select 1 from unnest(p_extra) x where x not in (select code from capabilities)) then perform app_private.fail('Capacité inconnue'); end if;
  insert into memberships (profile_id, establishment_id, role, status, extra_capabilities) values (p.profile_id, p.establishment_id, p_role, case when p_active then 'active' else 'suspended' end, p_extra)
  on conflict (profile_id, establishment_id, role) do update set status = excluded.status, extra_capabilities = excluded.extra_capabilities;
end $$;

-- Réinitialisation : refusée si le compte sert aussi dans un établissement que l'appelant n'administre pas.
create function public.reset_person_password(p_person uuid, p_password text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare p persons;
begin
  select * into p from persons where id = p_person;
  if not (can(p.establishment_id, 'settings.manage') or (can(p.establishment_id, 'students.manage') and not exists (select 1 from memberships where profile_id = p.profile_id))) then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  if p.profile_id is null then perform app_private.fail('Cette personne n''a pas de compte'); end if;
  if exists (select 1 from platform_admins where profile_id = p.profile_id)
     or exists (select 1 from memberships m where m.profile_id = p.profile_id and not can(m.establishment_id, 'settings.manage') and m.establishment_id <> p.establishment_id)
     or exists (select 1 from persons x where x.profile_id = p.profile_id and x.establishment_id <> p.establishment_id and not can(x.establishment_id, 'settings.manage')) then
    perform app_private.fail('Ce compte sert dans un autre établissement : la personne doit utiliser « Mot de passe oublié »'); end if;
  if char_length(coalesce(p_password, '')) not between 10 and 72 then perform app_private.fail('Le mot de passe doit contenir au moins 10 caractères'); end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now() where id = p.profile_id;
  insert into audit_logs (actor_id, action, entity, entity_id, establishment_id) values (auth.uid(), 'mot_de_passe', 'persons', p.id::text, p.establishment_id);
end $$;

create function public.list_accounts(p_est uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform app_private.require(p_est, 'settings.manage');
  return (select coalesce(jsonb_agg(jsonb_build_object('person_id', p.id, 'name', p.full_name, 'email', pr.email, 'active', pr.is_active, 'last_login', u.last_sign_in_at,
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('role', m.role, 'status', m.status, 'extra', m.extra_capabilities)), '[]') from memberships m where m.profile_id = p.profile_id and m.establishment_id = p_est),
    'kind', case when exists (select 1 from memberships m where m.profile_id = p.profile_id and m.establishment_id = p_est) then 'personnel' when exists (select 1 from student_records s where s.person_id = p.id) then 'eleve' else 'famille' end) order by p.full_name), '[]')
    from persons p join profiles pr on pr.id = p.profile_id left join lateral (select (to_jsonb(x) ->> 'last_sign_in_at')::timestamptz as last_sign_in_at from auth.users x where x.id = p.profile_id) u on true where p.establishment_id = p_est);
end $$;

-- ─── Portail famille et élève : uniquement du publié ──────────────────────
create function public.family_overview(p_student uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare s student_records; v_class uuid; v_year uuid;
begin
  if p_student not in (select my_students()) then raise exception 'Élève introuvable' using errcode = '42501'; end if;
  select * into s from student_records where id = p_student;
  select class_id, academic_year_id into v_class, v_year from enrollments where student_record_id = s.id order by (status = 'enrolled') desc, enrolled_on desc limit 1;
  return jsonb_build_object(
    'student', (select jsonb_build_object('id', s.id, 'name', s.full_name, 'matricule', s.matricule, 'photo_path', p.photo_path, 'birth_date', p.birth_date,
        'class_id', v_class, 'class', c.name, 'level', l.name, 'program', pr.name, 'homeroom', h.full_name, 'year', y.label)
      from persons p left join classes c on c.id = v_class left join levels l on l.id = c.level_id left join programs pr on pr.id = c.program_id left join staff_records h on h.id = c.homeroom_teacher_id left join academic_years y on y.id = v_year where p.id = s.person_id),
    'guardian', (select jsonb_build_object('can_justify', g.can_justify, 'is_payer', g.is_payer, 'relationship', g.relationship) from guardian_links g join persons p on p.id = g.guardian_person_id where p.profile_id = auth.uid() and g.student_record_id = s.id),
    'report_cards', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'term', t.name, 'number', b.number, 'average', b.general_average, 'rank', b.rank, 'size', b.class_size, 'mention', b.mention, 'at', b.published_at, 'version', b.version, 'class_average', b.snapshot -> 'class_average', 'subjects', b.snapshot -> 'subjects', 'remark', b.snapshot -> 'remark') order by b.published_at desc), '[]') from report_cards b join terms t on t.id = b.term_id where b.student_record_id = s.id and b.status = 'published'),
    'grades', (select coalesce(jsonb_agg(jsonb_build_object('title', i.title, 'subject', sb.name, 'color', sb.color, 'kind', i.kind, 'date', i.held_on, 'value', g.raw_value, 'code', g.code, 'weight', i.weight, 'comment', g.comment) order by i.held_on desc), '[]') from grade_entries g join grade_items i on i.id = g.grade_item_id and i.status = 'validated' join subjects sb on sb.id = i.subject_id where g.student_record_id = s.id),
    'absences', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'date', h.on_date, 'period', h.period_label, 'mark', a.mark, 'minutes', a.late_minutes, 'excused', a.excused, 'justification', (select j.status from absence_justifications j where j.entry_id = a.id order by j.created_at desc limit 1)) order by h.on_date desc), '[]') from attendance_entries a join attendance_sheets h on h.id = a.sheet_id and h.status = 'closed' where a.student_record_id = s.id and a.mark in ('absent', 'late')),
    'attendance_rate', (select round(100.0 * count(*) filter (where a.mark <> 'absent') / nullif(count(*), 0), 1) from attendance_entries a join attendance_sheets h on h.id = a.sheet_id and h.status = 'closed' where a.student_record_id = s.id),
    'homework', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'subject', sb.name, 'color', sb.color, 'title', x.title, 'homework', x.homework, 'due', x.homework_due_on, 'date', x.on_date, 'url', x.resource_url, 'meeting', x.meeting_url) order by coalesce(x.homework_due_on, x.on_date) desc), '[]') from (select * from lesson_logs where class_id = v_class order by on_date desc limit 40) x join subjects sb on sb.id = x.subject_id),
    'invoices', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'number', i.number, 'label', i.label, 'kind', i.kind, 'due', i.due_on, 'total', i.total, 'balance', i.balance, 'status', i.status) order by i.due_on), '[]') from invoices i where i.student_record_id = s.id),
    'payments', (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'number', y.number, 'amount', y.amount, 'method', y.method, 'provider', y.provider, 'status', y.status, 'reason', y.failure_reason, 'at', coalesce(y.confirmed_at, y.created_at)) order by y.created_at desc), '[]') from payments y where y.student_record_id = s.id),
    'behavior', (select coalesce(jsonb_agg(jsonb_build_object('kind', b.kind, 'title', b.title, 'date', b.happened_on, 'measure', b.measure, 'points', b.points) order by b.happened_on desc), '[]') from behavior_events b where b.student_record_id = s.id and b.visible_to_family),
    'summons', (select coalesce(jsonb_agg(jsonb_build_object('title', m.title, 'reason', m.reason, 'at', m.meets_at, 'place', m.place, 'status', m.status) order by m.meets_at desc), '[]') from summons m where m.student_record_id = s.id),
    'documents', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'number', d.number, 'at', d.issued_at) order by d.issued_at desc), '[]') from issued_documents d where d.student_record_id = s.id and d.status = 'issued'),
    'document_requests', (select coalesce(jsonb_agg(jsonb_build_object('kind', q.kind, 'status', q.status, 'at', q.created_at) order by q.created_at desc), '[]') from document_requests q where q.student_record_id = s.id),
    'outings', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'reason', o.reason, 'leaves', o.leaves_at, 'returns', o.returns_at, 'status', o.status) order by o.leaves_at desc), '[]') from outing_requests o where o.student_record_id = s.id),
    'transport', (select jsonb_build_object('route', r.name, 'stop', st.name, 'pickup_at', st.pickup_at, 'plate', v.plate, 'driver', v.driver_name, 'driver_phone', v.driver_phone, 'lat', v.last_latitude, 'lng', v.last_longitude, 'seen', v.last_seen_at) from route_students x join transport_routes r on r.id = x.route_id left join route_stops st on st.id = x.stop_id left join vehicles v on v.id = r.vehicle_id where x.student_record_id = s.id and x.status = 'active' limit 1),
    'loans', (select coalesce(jsonb_agg(jsonb_build_object('title', w.title, 'due', n.due_on, 'returned', n.returned_on, 'penalty', n.penalty) order by n.loaned_on desc), '[]') from loans n join copies k on k.id = n.copy_id join works w on w.id = k.work_id where n.student_record_id = s.id),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'title', e.title, 'kind', e.kind, 'place', e.place, 'starts', e.starts_at, 'fee', e.fee, 'needs_consent', e.needs_consent, 'description', e.description, 'registration', (select jsonb_build_object('status', g.status, 'consent', g.consent_at) from event_registrations g where g.event_id = e.id and g.student_record_id = s.id)) order by e.starts_at), '[]') from events e where e.establishment_id = s.establishment_id and e.open_to_families and e.status = 'planned' and e.starts_at > now() - interval '1 day'),
    'circulars', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'body', c.body, 'kind', c.kind, 'at', c.published_at) order by c.published_at desc), '[]') from circulars c where c.establishment_id = s.establishment_id and c.status = 'published' and c.audience <> 'personnel' and (c.class_id is null or c.class_id = v_class) and (c.expires_on is null or c.expires_on >= current_date)),
    'polls', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'question', q.question, 'options', q.options, 'vote', (select z.choice from poll_votes z join persons p on p.id = z.person_id where z.poll_id = q.id and p.profile_id = auth.uid() limit 1))), '[]') from polls q where q.establishment_id = s.establishment_id and q.status = 'open' and q.audience <> 'personnel' and (q.closes_on is null or q.closes_on >= current_date)),
    'calendar', (select coalesce(jsonb_agg(jsonb_build_object('title', d.title, 'kind', d.kind, 'from', d.starts_on, 'to', d.ends_on) order by d.starts_on), '[]') from calendar_days d where d.establishment_id = s.establishment_id and d.ends_on >= current_date));
end $$;

create function app_private.my_person(p_est uuid) returns uuid language sql stable security definer set search_path = public, pg_temp as $$
  select id from persons where establishment_id = p_est and profile_id = auth.uid();
$$;

create function public.request_document(p_student uuid, p_kind text, p_motive text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_student not in (select my_students()) then raise exception 'Élève introuvable' using errcode = '42501'; end if;
  if p_kind not in ('certificat_scolarite', 'attestation_inscription', 'attestation_frequentation', 'attestation_reussite', 'certificat_transfert') then perform app_private.fail('Document inconnu'); end if;
  if exists (select 1 from document_requests where student_record_id = p_student and kind = p_kind and status = 'requested') then perform app_private.fail('Cette demande est déjà en cours'); end if;
  insert into document_requests (establishment_id, student_record_id, kind, motive) select establishment_id, id, p_kind, left(p_motive, 300) from student_records where id = p_student;
end $$;

create function public.request_appointment(p_student uuid, p_subject text, p_wished date, p_notes text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid;
begin
  if p_student not in (select my_students()) then raise exception 'Élève introuvable' using errcode = '42501'; end if;
  select establishment_id into v_est from student_records where id = p_student;
  if p_wished < current_date then perform app_private.fail('Choisissez une date à venir'); end if;
  insert into appointments (establishment_id, person_id, student_record_id, subject, wished_on, notes) values (v_est, app_private.my_person(v_est), p_student, left(trim(p_subject), 160), p_wished, left(p_notes, 1000));
end $$;

create function public.register_event(p_event uuid, p_student uuid, p_consent boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare e events; v_self boolean;
begin
  if p_student not in (select my_students()) then raise exception 'Élève introuvable' using errcode = '42501'; end if;
  select ev.* into e from events ev join student_records s on s.id = p_student and s.establishment_id = ev.establishment_id where ev.id = p_event and ev.status = 'planned' and ev.open_to_families for update of ev;
  if e.id is null then perform app_private.fail('Événement introuvable'); end if;
  select exists (select 1 from student_records s join persons p on p.id = s.person_id where s.id = p_student and p.profile_id = auth.uid()) into v_self;
  if e.needs_consent and (v_self or not p_consent) then perform app_private.fail('L''autorisation d''un responsable est nécessaire'); end if;
  if e.seats is not null and (select count(*) from event_registrations where event_id = e.id and status <> 'cancelled') >= e.seats then perform app_private.fail('Il n''y a plus de place'); end if;
  insert into event_registrations (establishment_id, event_id, student_record_id, consent_at, consent_by) values (e.establishment_id, e.id, p_student, case when e.needs_consent then now() end, case when e.needs_consent then auth.uid() end)
  on conflict (event_id, student_record_id) do update set status = 'registered', consent_at = excluded.consent_at, consent_by = excluded.consent_by;
end $$;

create function public.answer_outing(p_outing uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare o outing_requests;
begin
  select * into o from outing_requests where id = p_outing for update;
  if not exists (select 1 from guardian_links g join persons p on p.id = g.guardian_person_id where p.profile_id = auth.uid() and g.student_record_id = o.student_record_id and g.archived_at is null) then raise exception 'Seul un responsable peut répondre' using errcode = '42501'; end if;
  if o.status <> 'submitted' then perform app_private.fail('Cette demande est déjà traitée'); end if;
  update outing_requests set status = case when p_accept then 'guardian_approved' else 'rejected' end, guardian_approved_at = case when p_accept then now() end where id = o.id;
end $$;

create function public.vote_poll(p_poll uuid, p_choice integer) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare q polls; v_person uuid;
begin
  select * into q from polls where id = p_poll and status = 'open' and (closes_on is null or closes_on >= current_date) and establishment_id in (select my_establishments());
  if q.id is null then perform app_private.fail('Ce sondage est clos'); end if;
  v_person := app_private.my_person(q.establishment_id);
  if v_person is null or p_choice not between 1 and array_length(q.options, 1) then perform app_private.fail('Vote impossible'); end if;
  insert into poll_votes (establishment_id, poll_id, person_id, choice) values (q.establishment_id, q.id, v_person, p_choice) on conflict (poll_id, person_id) do update set choice = excluded.choice;
end $$;

create function public.poll_results(p_poll uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('label', o.label, 'votes', (select count(*) from poll_votes v where v.poll_id = p.id and v.choice = o.n)) order by o.n), '[]')
  from polls p cross join lateral unnest(p.options) with ordinality as o (label, n) where p.id = p_poll and can(p.establishment_id, 'communications.send');
$$;

create function public.update_my_contact(p_person uuid, p_phone text, p_address text, p_city text, p_email boolean, p_sms boolean, p_whatsapp boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update persons set phone = nullif(trim(p_phone), ''), address = nullif(trim(p_address), ''), city = nullif(trim(p_city), ''), notify_email = p_email, notify_sms = p_sms, notify_whatsapp = p_whatsapp where id = p_person and profile_id = auth.uid();
  if not found then raise exception 'Fiche introuvable' using errcode = '42501'; end if;
end $$;

create function public.read_notifications() returns void language sql security definer set search_path = public, pg_temp as $$
  update notification_jobs set read_at = now() where channel = 'portail' and read_at is null and person_id in (select id from persons where profile_id = auth.uid());
$$;

-- ─── Personnel ────────────────────────────────────────────────────────────
create function public.request_leave(p_staff uuid, p_kind text, p_from date, p_to date, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_staff not in (select my_staff_ids()) then raise exception 'Dossier introuvable' using errcode = '42501'; end if;
  if exists (select 1 from leave_requests where staff_id = p_staff and status in ('submitted', 'approved') and daterange(starts_on, ends_on, '[]') && daterange(p_from, p_to, '[]')) then perform app_private.fail('Une demande couvre déjà ces dates'); end if;
  insert into leave_requests (establishment_id, staff_id, kind, starts_on, ends_on, reason) select establishment_id, id, p_kind, p_from, p_to, left(p_reason, 500) from staff_records where id = p_staff;
end $$;

create function public.review_leave(p_id uuid, p_accept boolean, p_note text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare l leave_requests;
begin
  select * into l from leave_requests where id = p_id for update;
  perform app_private.require(l.establishment_id, 'hr.manage');
  if l.status <> 'submitted' then perform app_private.fail('Cette demande est déjà traitée'); end if;
  if l.staff_id in (select my_staff_ids()) then perform app_private.fail('Vous ne validez pas votre propre congé'); end if;
  update leave_requests set status = case when p_accept then 'approved' else 'rejected' end, reviewed_by = auth.uid(), review_note = p_note where id = l.id;
end $$;

-- L'enseignant voit qu'une précaution existe, jamais laquelle.
create function public.medical_alerts(p_class uuid) returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select m.student_record_id from medical_records m join enrollments e on e.student_record_id = m.student_record_id and e.class_id = p_class and e.status = 'enrolled'
  where m.staff_alert and (p_class in (select my_taught_classes()) or m.establishment_id in (select est_with('{health.access,students.manage}')));
$$;

create function public.scan_badge(p_est uuid, p_code text, p_direction text, p_gate text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare b badges; v_ok boolean; v_reason text; v_name text; v_class text;
begin
  perform app_private.require(p_est, 'access.manage');
  select * into b from badges where establishment_id = p_est and code = trim(p_code);
  v_reason := case when b.id is null then 'Badge inconnu' when b.status = 'lost' then 'Badge déclaré perdu' when b.status = 'revoked' then 'Badge révoqué' when b.expires_on < current_date then 'Badge expiré' end;
  v_ok := v_reason is null;
  select p.full_name, (select c.name from student_records s join enrollments e on e.student_record_id = s.id and e.status = 'enrolled' join classes c on c.id = e.class_id where s.person_id = p.id limit 1) into v_name, v_class from persons p where p.id = b.person_id;
  insert into access_events (establishment_id, badge_id, person_id, direction, gate, granted, reason) values (p_est, b.id, b.person_id, p_direction, coalesce(nullif(trim(p_gate), ''), 'Entrée principale'), v_ok, v_reason);
  return jsonb_build_object('granted', v_ok, 'reason', v_reason, 'name', v_name, 'class', v_class);
end $$;

-- ─── Indicateurs ──────────────────────────────────────────────────────────
-- Signalement d'élèves à risque : une règle lisible, pas une boîte noire.
create function app_private.risk_table(p_est uuid)
returns table (student_record_id uuid, full_name text, class_name text, absences integer, average numeric, incidents integer, balance bigint, score integer)
language sql stable security definer set search_path = public, pg_temp as $$
  with e as (select * from establishments where id = p_est), x as (
    select s.id, s.full_name, c.name as class_name,
      (select count(*)::int from attendance_entries a join attendance_sheets h on h.id = a.sheet_id where a.student_record_id = s.id and a.mark = 'absent' and not a.excused and h.status = 'closed' and h.on_date >= current_date - (select absence_window_days from e)) as absences,
      (select b.general_average from report_cards b where b.student_record_id = s.id and b.status = 'published' order by b.published_at desc limit 1) as average,
      (select count(*)::int from behavior_events v where v.student_record_id = s.id and v.kind in ('incident', 'avertissement', 'sanction', 'exclusion_temporaire') and v.happened_on >= current_date - 90) as incidents,
      (select coalesce(sum(i.balance), 0)::bigint from invoices i where i.student_record_id = s.id and i.due_on < current_date) as balance
    from student_records s join enrollments n on n.student_record_id = s.id and n.status = 'enrolled' join classes c on c.id = n.class_id
    join academic_years y on y.id = n.academic_year_id and y.status = 'current' where s.establishment_id = p_est
  )
  select id, full_name, class_name, absences, average, incidents, balance,
    least(100, absences * 12 + case when average < 8 then 40 when average < 10 then 25 else 0 end + incidents * 10 + case when balance > 0 then 5 else 0 end)::int
  from x;
$$;

create function public.erp_dashboard(p_est uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_year academic_years; v_fin boolean;
begin
  perform app_private.require(p_est, 'analytics.view');
  select * into v_year from academic_years where establishment_id = p_est and status = 'current';
  v_fin := can(p_est, 'finance.accounting') or can(p_est, 'finance.configure');
  return jsonb_build_object(
    'students', (select jsonb_build_object('total', count(*), 'girls', count(*) filter (where p.sex = 'F'), 'boys', count(*) filter (where p.sex = 'M')) from enrollments e join student_records s on s.id = e.student_record_id join persons p on p.id = s.person_id where e.academic_year_id = v_year.id and e.status = 'enrolled'),
    'staff', (select jsonb_build_object('total', count(*), 'teachers', count(*) filter (where is_teacher)) from staff_records where establishment_id = p_est and status in ('active', 'on_leave')),
    'classes', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'level', l.name, 'capacity', c.capacity,
        'count', (select count(*) from enrollments e where e.class_id = c.id and e.status = 'enrolled'),
        'attendance', (select round(100.0 * count(*) filter (where a.mark <> 'absent') / nullif(count(*), 0), 1) from attendance_entries a join attendance_sheets h on h.id = a.sheet_id where h.class_id = c.id and h.status = 'closed' and h.on_date >= current_date - 30),
        'average', (select round(avg(b.general_average), 2) from report_cards b where b.class_id = c.id and b.status = 'published'),
        'pass_rate', (select round(100.0 * count(*) filter (where b.general_average >= 10) / nullif(count(*), 0), 1) from report_cards b where b.class_id = c.id and b.status = 'published')) order by l.position, c.name), '[]')
      from classes c join levels l on l.id = c.level_id where c.academic_year_id = v_year.id and c.archived_at is null),
    'attendance', (select coalesce(jsonb_agg(d order by d ->> 'date'), '[]') from (select jsonb_build_object('date', h.on_date, 'rate', round(100.0 * count(*) filter (where a.mark <> 'absent') / count(*), 1), 'absent', count(*) filter (where a.mark = 'absent'), 'late', count(*) filter (where a.mark = 'late')) as d
      from attendance_sheets h join attendance_entries a on a.sheet_id = h.id where h.establishment_id = p_est and h.status = 'closed' and h.on_date >= current_date - 42 group by h.on_date) q),
    'finance', case when v_fin then jsonb_build_object(
      'invoiced', (select coalesce(sum(total - credited), 0) from invoices where establishment_id = p_est and academic_year_id = v_year.id and kind = 'invoice' and status <> 'cancelled'),
      'collected', (select coalesce(sum(paid), 0) from invoices where establishment_id = p_est and academic_year_id = v_year.id and kind = 'invoice'),
      'overdue', (select coalesce(sum(balance), 0) from invoices where establishment_id = p_est and due_on < current_date),
      'overdue_count', (select count(distinct student_record_id) from invoices where establishment_id = p_est and due_on < current_date and balance > 0),
      'months', (select coalesce(jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'),
          'due', (select coalesce(sum(total - credited), 0) from invoices where establishment_id = p_est and kind = 'invoice' and status <> 'cancelled' and date_trunc('month', due_on) = m),
          'collected', (select coalesce(sum(amount), 0) from payments where establishment_id = p_est and status = 'confirmed' and date_trunc('month', confirmed_at) = m),
          'spent', (select coalesce(sum(amount), 0) from expenses where establishment_id = p_est and status = 'paid' and date_trunc('month', spent_on) = m)) order by m), '[]')
        from generate_series(date_trunc('month', v_year.starts_on::timestamp), date_trunc('month', least(v_year.ends_on, current_date + 60)::timestamp), interval '1 month') m),
      'methods', (select coalesce(jsonb_agg(jsonb_build_object('method', method, 'amount', amount) order by amount desc), '[]') from (select method, sum(amount) as amount from payments where establishment_id = p_est and status = 'confirmed' and confirmed_at >= v_year.starts_on group by method) z)) end,
    'admissions', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) as n from applications where establishment_id = p_est and archived_at is null group by status) q),
    'subjects', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'average', avg, 'pass', pass) order by avg desc), '[]') from (
      select x ->> 'name' as name, round(avg((x ->> 'average')::numeric), 2) as avg, round(100.0 * count(*) filter (where (x ->> 'average')::numeric >= 10) / count(*), 0) as pass
      from report_cards b, jsonb_array_elements(b.snapshot -> 'subjects') x where b.establishment_id = p_est and b.status = 'published' and x ->> 'average' is not null group by 1) z),
    'risks', (select coalesce(jsonb_agg(to_jsonb(r) order by r.score desc), '[]') from (select * from app_private.risk_table(p_est) where score >= 35 order by score desc limit 12) r),
    'todo', jsonb_build_object(
      'applications', (select count(*) from applications where establishment_id = p_est and status in ('submitted', 'in_review')),
      'justifications', (select count(*) from absence_justifications where establishment_id = p_est and status = 'submitted'),
      'grade_items', (select count(*) from grade_items where establishment_id = p_est and status = 'closed' and archived_at is null),
      'payments', (select count(*) from payments where establishment_id = p_est and status = 'pending'),
      'leaves', (select count(*) from leave_requests where establishment_id = p_est and status = 'submitted'),
      'documents', (select count(*) from document_requests where establishment_id = p_est and status = 'requested'),
      'appointments', (select count(*) from appointments where establishment_id = p_est and status = 'requested'),
      'open_sheets', (select count(*) from attendance_sheets where establishment_id = p_est and status = 'open')),
    'birth_ages', (select coalesce(jsonb_agg(jsonb_build_object('level', name, 'girls', g, 'boys', b) order by position), '[]') from (select l.name, l.position, count(*) filter (where p.sex = 'F') g, count(*) filter (where p.sex = 'M') b from enrollments e join classes c on c.id = e.class_id join levels l on l.id = c.level_id join student_records s on s.id = e.student_record_id join persons p on p.id = s.person_id where e.academic_year_id = v_year.id and e.status = 'enrolled' group by l.id) z));
end $$;

-- Journée d'un enseignant.
create function public.teacher_day(p_est uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with me as (select s.id from staff_records s where s.id in (select my_staff_ids()) and s.establishment_id = p_est)
  select jsonb_build_object(
    'courses', (select coalesce(jsonb_agg(jsonb_build_object('class_id', t.class_id, 'class', c.name, 'subject_id', t.subject_id, 'subject', sb.name, 'color', sb.color, 'weekday', t.weekday, 'slot', b.label, 'from', b.starts_at, 'to', b.ends_at, 'room', r.name) order by t.weekday, b.starts_at), '[]')
      from timetable_entries t join classes c on c.id = t.class_id join subjects sb on sb.id = t.subject_id join bell_slots b on b.id = t.slot_id left join rooms r on r.id = t.room_id join academic_years y on y.id = t.academic_year_id and y.status = 'current' where t.teacher_id in (select id from me)),
    'classes', (select coalesce(jsonb_agg(distinct jsonb_build_object('id', c.id, 'name', c.name, 'subject_id', a.subject_id, 'subject', sb.name, 'count', (select count(*) from enrollments e where e.class_id = c.id and e.status = 'enrolled'))), '[]')
      from teaching_assignments a join classes c on c.id = a.class_id join subjects sb on sb.id = a.subject_id join academic_years y on y.id = c.academic_year_id and y.status = 'current' where a.teacher_id in (select id from me) and a.archived_at is null),
    'open_items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'class', c.name, 'subject', sb.name, 'filled', (select count(*) from grade_entries g where g.grade_item_id = i.id), 'total', (select count(*) from enrollments e where e.class_id = i.class_id and e.status = 'enrolled')) order by i.held_on), '[]')
      from grade_items i join classes c on c.id = i.class_id join subjects sb on sb.id = i.subject_id join my_teaching() t on t.class_id = i.class_id and t.subject_id = i.subject_id where i.establishment_id = p_est and i.status = 'open' and i.archived_at is null));
$$;

-- ─── Plateforme INOV AFRIK : chiffres seulement, aucune donnée d'élève ────
create function public.platform_overview() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not is_platform_admin() then raise exception 'Réservé à INOV AFRIK' using errcode = '42501'; end if;
  return jsonb_build_object(
    'tenants', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'slug', t.slug, 'plan', t.plan, 'status', t.status, 'ends_on', t.subscription_ends_on, 'limit', t.student_limit, 'email', t.contact_email,
      'establishments', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'name', e.name, 'code', e.code, 'city', e.city, 'is_demo', e.is_demo, 'students', (select count(*) from enrollments n where n.establishment_id = e.id and n.status = 'enrolled'), 'staff', (select count(*) from memberships m where m.establishment_id = e.id and m.status = 'active'), 'modules', (select count(*) from establishment_modules m where m.establishment_id = e.id and m.enabled)) order by e.name), '[]') from establishments e where e.tenant_id = t.id),
      'support', (select jsonb_build_object('id', s.id, 'ends_at', s.ends_at, 'reason', s.reason) from support_sessions s where s.tenant_id = t.id and s.platform_admin_id = auth.uid() and s.ended_at is null and now() < s.ends_at limit 1)) order by t.name), '[]') from tenants t),
    'health', jsonb_build_object('queued', (select count(*) from notification_jobs where status = 'queued'), 'failed', (select count(*) from notification_jobs where status = 'failed'), 'webhooks', (select count(*) from webhook_deliveries where status <> 'sent'), 'accounts', (select count(*) from profiles where is_active), 'events_today', (select count(*) from audit_logs where created_at > now() - interval '1 day'), 'size', pg_size_pretty(pg_database_size(current_database()))));
end $$;

create function public.provision_establishment(p jsonb) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_tenant uuid := nullif(p ->> 'tenant_id', '')::uuid; v_est uuid; v_person uuid; v_profile uuid; v_year uuid; v_y integer; v_scheme uuid; c record; v_cycle uuid;
begin
  if not is_platform_admin() then raise exception 'Réservé à INOV AFRIK' using errcode = '42501'; end if;
  if v_tenant is null then
    insert into tenants (name, slug, plan, subscription_ends_on, contact_email) values (trim(p ->> 'tenant_name'), lower(trim(p ->> 'slug')), coalesce(nullif(p ->> 'plan', ''), 'essentiel'), nullif(p ->> 'ends_on', '')::date, p ->> 'admin_email') returning id into v_tenant;
  end if;
  insert into establishments (tenant_id, name, code, kind, city) values (v_tenant, trim(p ->> 'name'), upper(trim(p ->> 'code')), coalesce(nullif(p ->> 'kind', ''), 'secondaire'), nullif(p ->> 'city', '')) returning id into v_est;
  insert into establishment_modules (establishment_id, module, enabled) select v_est, code, phase <= 1 from erp_modules;
  insert into grading_schemes (establishment_id, code, name) values (v_est, 'tg-secondaire-20', 'Secondaire sur 20') returning id into v_scheme;
  v_y := extract(year from current_date) - case when extract(month from current_date) < 8 then 1 else 0 end;
  insert into academic_years (establishment_id, label, starts_on, ends_on, status) values (v_est, v_y || '-' || (v_y + 1), make_date(v_y, 9, 1), make_date(v_y + 1, 7, 31), 'current') returning id into v_year;
  insert into terms (establishment_id, academic_year_id, name, position, starts_on, ends_on) values
    (v_est, v_year, '1er trimestre', 1, make_date(v_y, 9, 1), make_date(v_y, 12, 31)), (v_est, v_year, '2e trimestre', 2, make_date(v_y + 1, 1, 1), make_date(v_y + 1, 3, 31)), (v_est, v_year, '3e trimestre', 3, make_date(v_y + 1, 4, 1), make_date(v_y + 1, 7, 31));
  insert into bell_slots (establishment_id, label, starts_at, ends_at, position, is_break) values
    (v_est, 'H1', '07:00', '07:55', 1, false), (v_est, 'H2', '07:55', '08:50', 2, false), (v_est, 'H3', '08:50', '09:45', 3, false), (v_est, 'Récréation', '09:45', '10:10', 4, true),
    (v_est, 'H4', '10:10', '11:05', 5, false), (v_est, 'H5', '11:05', '12:00', 6, false), (v_est, 'H6', '15:00', '15:55', 7, false), (v_est, 'H7', '15:55', '16:50', 8, false);
  insert into ledger_accounts (establishment_id, code, name, kind) values (v_est, '411', 'Clients — familles', 'asset'), (v_est, '521', 'Banque', 'asset'), (v_est, '552', 'Portefeuille Mobile Money', 'asset'), (v_est, '571', 'Caisse', 'asset'), (v_est, '706', 'Frais de scolarité', 'income'), (v_est, '605', 'Autres achats', 'expense');
  insert into persons (establishment_id, family_name, given_names, email) values (v_est, upper(trim(p ->> 'admin_family_name')), trim(p ->> 'admin_given_names'), lower(trim(p ->> 'admin_email'))) returning id into v_person;
  v_profile := app_private.create_login(p ->> 'admin_email', (p ->> 'admin_given_names') || ' ' || (p ->> 'admin_family_name'), p ->> 'admin_password');
  update persons set profile_id = v_profile where id = v_person;
  insert into staff_records (establishment_id, person_id, staff_number, job_title) values (v_est, v_person, 'P-0001', 'Administrateur');
  insert into memberships (profile_id, establishment_id, role) values (v_profile, v_est, 'admin');
  return v_est;
end $$;

create function public.start_support(p_tenant uuid, p_reason text, p_hours integer) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_platform_admin() then raise exception 'Réservé à INOV AFRIK' using errcode = '42501'; end if;
  if char_length(coalesce(trim(p_reason), '')) < 10 then perform app_private.fail('Décrivez le motif de l''assistance (10 caractères au moins)'); end if;
  update support_sessions set ended_at = now() where platform_admin_id = auth.uid() and tenant_id = p_tenant and ended_at is null;
  insert into support_sessions (platform_admin_id, tenant_id, reason, ends_at) values (auth.uid(), p_tenant, trim(p_reason), now() + make_interval(hours => least(greatest(p_hours, 1), 4)));
  insert into audit_logs (actor_id, action, entity, entity_id, details, establishment_id) select auth.uid(), 'assistance_ouverte', 'tenants', p_tenant::text, jsonb_build_object('motif', p_reason), id from establishments where tenant_id = p_tenant;
end $$;
create function public.end_support(p_tenant uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update support_sessions set ended_at = now() where platform_admin_id = auth.uid() and tenant_id = p_tenant and ended_at is null;
  insert into audit_logs (actor_id, action, entity, entity_id, establishment_id) select auth.uid(), 'assistance_close', 'tenants', p_tenant::text, id from establishments where tenant_id = p_tenant and is_platform_admin();
end $$;

-- ─── API : une clé, des portées, des champs choisis ───────────────────────
create function public.create_api_key(p_est uuid, p_name text, p_scopes text[], p_expires date default null) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_key text := 'gno_' || replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  perform app_private.require(p_est, 'integrations.manage');
  if not p_scopes <@ '{students.read,classes.read,attendance.read,invoices.read,payments.read,worker}'::text[] or coalesce(array_length(p_scopes, 1), 0) = 0 then perform app_private.fail('Choisissez au moins une portée valide'); end if;
  insert into api_keys (establishment_id, name, prefix, key_hash, scopes, expires_on) values (p_est, trim(p_name), left(v_key, 10), encode(sha256(convert_to(v_key, 'UTF8')), 'hex'), p_scopes, p_expires);
  return v_key;
end $$;
create function public.revoke_api_key(p_id uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform app_private.require((select establishment_id from api_keys where id = p_id), 'integrations.manage');
  update api_keys set status = 'revoked' where id = p_id;
end $$;

create function app_private.api_key(p_key text, p_scope text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare k api_keys;
begin
  select * into k from api_keys where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex') and status = 'active' and (expires_on is null or expires_on >= current_date);
  if k.id is null then return null; end if;
  if not p_scope = any (k.scopes) then raise exception 'Portée insuffisante' using errcode = '42501'; end if;
  if k.last_used_at is null or k.last_used_at < now() - interval '1 minute' then
    perform set_config('app.skip_audit', 'on', true); update api_keys set last_used_at = now() where id = k.id; perform set_config('app.skip_audit', 'off', true);
  end if;
  return k.establishment_id;
end $$;

create function public.api_read(p_key text, p_resource text, p_limit integer default 100, p_offset integer default 0) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid; n integer := least(greatest(coalesce(p_limit, 100), 1), 500); o integer := greatest(coalesce(p_offset, 0), 0);
begin
  if p_resource not in ('students', 'classes', 'attendance', 'invoices', 'payments') then return jsonb_build_object('error', 'unknown_resource'); end if;
  v_est := app_private.api_key(p_key, p_resource || '.read');
  if v_est is null then return jsonb_build_object('error', 'unauthorized'); end if;
  return jsonb_build_object('limit', n, 'offset', o, 'data', case p_resource
    when 'students' then (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (select s.id, s.matricule, s.full_name, s.status, c.name as class, e.status as enrollment_status from student_records s left join enrollments e on e.student_record_id = s.id and e.status in ('enrolled', 'suspended') left join classes c on c.id = e.class_id where s.establishment_id = v_est order by s.matricule limit n offset o) q)
    when 'classes' then (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (select c.id, c.name, l.name as level, y.label as year, c.capacity, (select count(*) from enrollments e where e.class_id = c.id and e.status = 'enrolled') as students from classes c join levels l on l.id = c.level_id join academic_years y on y.id = c.academic_year_id where c.establishment_id = v_est order by c.name limit n offset o) q)
    when 'attendance' then (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (select h.on_date, h.period_label, c.name as class, s.matricule, a.mark, a.late_minutes, a.excused from attendance_entries a join attendance_sheets h on h.id = a.sheet_id and h.status = 'closed' join classes c on c.id = h.class_id join student_records s on s.id = a.student_record_id where a.establishment_id = v_est and a.mark <> 'present' order by h.on_date desc, s.matricule limit n offset o) q)
    when 'invoices' then (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (select i.number, i.kind, i.status, i.label, i.issued_on, i.due_on, i.total, i.balance, i.currency, s.matricule from invoices i join student_records s on s.id = i.student_record_id where i.establishment_id = v_est order by i.number limit n offset o) q)
    else (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (select y.number, y.amount, y.method, y.provider, y.provider_ref, y.status, y.confirmed_at, s.matricule from payments y join student_records s on s.id = y.student_record_id where y.establishment_id = v_est order by y.created_at desc limit n offset o) q) end);
end $$;

-- File d'envoi : un automate prend un lot, l'envoie, puis rend compte.
create function public.worker_claim(p_key text, p_limit integer default 20) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid := app_private.api_key(p_key, 'worker'); v_jobs jsonb; v_hooks jsonb;
begin
  if v_est is null then return jsonb_build_object('error', 'unauthorized'); end if;
  perform set_config('app.skip_audit', 'on', true);
  with picked as (select id from notification_jobs where establishment_id = v_est and status = 'queued' and not_before <= now() and attempts < 5 and channel in ('email', 'sms', 'whatsapp') order by not_before limit p_limit for update skip locked),
    upd as (update notification_jobs j set attempts = attempts + 1, not_before = now() + interval '10 minutes' * (j.attempts + 1) from picked where j.id = picked.id returning j.*)
  select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'channel', u.channel, 'subject', u.subject, 'body', u.body, 'email', p.email, 'phone', p.phone, 'name', p.full_name, 'from', e.name)), '[]') into v_jobs from upd u join persons p on p.id = u.person_id join establishments e on e.id = u.establishment_id;
  with picked as (select id from webhook_deliveries where establishment_id = v_est and status = 'queued' and attempts < 6 order by created_at limit p_limit for update skip locked),
    upd as (update webhook_deliveries d set attempts = attempts + 1 from picked where d.id = picked.id returning d.*)
  select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'url', w.url, 'payload', u.payload, 'signature', app_private.hmac_sha256(u.payload::text, w.secret), 'body', u.payload::text)), '[]') into v_hooks from upd u join webhook_endpoints w on w.id = u.endpoint_id and w.status = 'active';
  return jsonb_build_object('notifications', v_jobs, 'webhooks', v_hooks);
end $$;
create function public.worker_report(p_key text, p_results jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid := app_private.api_key(p_key, 'worker'); r record;
begin
  if v_est is null then raise exception 'Clé invalide' using errcode = '42501'; end if;
  perform set_config('app.skip_audit', 'on', true);
  for r in select * from jsonb_to_recordset(p_results) as x (kind text, id uuid, ok boolean, code integer, error text) loop
    if r.kind = 'webhook' then
      update webhook_deliveries set status = case when r.ok then 'sent' when attempts >= 6 then 'failed' else 'queued' end, response_code = r.code, last_error = left(r.error, 300), sent_at = case when r.ok then now() end where id = r.id and establishment_id = v_est;
    else
      update notification_jobs set status = case when r.ok then 'sent' when attempts >= 5 then 'failed' else 'queued' end, last_error = left(r.error, 300), sent_at = case when r.ok then now() end where id = r.id and establishment_id = v_est;
    end if;
  end loop;
end $$;

-- ─── IA : proposition, puis décision humaine ──────────────────────────────
create function public.save_suggestion(p_class uuid, p_term uuid, p_student uuid, p_content text, p_model text, p_context jsonb) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid; v_id uuid;
begin
  select establishment_id into v_est from classes where id = p_class;
  if not (can(v_est, 'grades.validate') or p_class in (select my_homerooms())) then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  insert into ai_suggestions (establishment_id, kind, student_record_id, term_id, subject_ref, content, model, context) values (v_est, 'appreciation', p_student, p_term, p_class, left(p_content, 400), p_model, p_context) returning id into v_id;
  return v_id;
end $$;
create function public.review_suggestion(p_id uuid, p_accept boolean, p_text text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare a ai_suggestions;
begin
  select * into a from ai_suggestions where id = p_id and status = 'draft' for update;
  if a.id is null then perform app_private.fail('Proposition déjà traitée'); end if;
  if p_accept then perform public.save_remark(a.subject_ref, a.term_id, null, a.student_record_id, coalesce(nullif(trim(p_text), ''), a.content));
  elsif not (can(a.establishment_id, 'grades.validate') or a.subject_ref in (select my_homerooms())) then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  update ai_suggestions set status = case when p_accept then 'accepted' else 'rejected' end, reviewed_by = auth.uid(), reviewed_at = now() where id = a.id;
end $$;

-- ─── Droits d'exécution : rien aux visiteurs, sauf la liste ci-dessous ────
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as sig, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef
    and p.proname in ('find_duplicates','enroll_student','change_enrollment','public_campaigns','submit_application','track_application','can_upload_application','attach_application_document','set_application_status','enroll_application',
      'open_attendance','save_attendance','correct_attendance','submit_justification','review_justification','save_grade_item','save_grades','set_grade_item_status','revise_grade','save_remark','class_term_summary','publish_report_cards','void_report_card','apply_council','save_timetable','class_timetable','issue_document','revoke_document','verify_document',
      'create_invoice','generate_invoices','credit_invoice','record_payment','request_payment','settle_pending_payment','save_gateway','gateway_callback','refund_payment','open_cash_session','close_cash_session','run_reminders','trial_balance','budget_tracking','prepare_payroll','advance_payroll','lend_copy','return_loan',
      'erp_context','create_person_account','save_membership','reset_person_password','list_accounts','family_overview','request_document','request_appointment','register_event','answer_outing','vote_poll','poll_results','update_my_contact','read_notifications','request_leave','review_leave','medical_alerts','scan_badge','erp_dashboard','teacher_day',
      'platform_overview','provision_establishment','start_support','end_support','create_api_key','revoke_api_key','api_read','worker_claim','worker_report','save_suggestion','review_suggestion')
  loop
    execute format('revoke execute on function %s from public, anon', r.sig);
    execute format('grant execute on function %s to authenticated', r.sig);
    if r.proname in ('public_campaigns','submit_application','track_application','can_upload_application','attach_application_document','verify_document','gateway_callback','api_read','worker_claim','worker_report') then
      execute format('grant execute on function %s to anon', r.sig);
    end if;
  end loop;
end $$;
revoke execute on all functions in schema app_private from public;
