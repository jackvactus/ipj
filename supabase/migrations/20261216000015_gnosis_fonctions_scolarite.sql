-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — opérations de scolarité. Chaque fonction vérifie le droit de
-- l'appelant, puis agit dans une seule transaction.
-- ═══════════════════════════════════════════════════════════════════════════

create function app_private.fail(p_message text) returns void language plpgsql as $$
begin raise exception '%', p_message using errcode = 'P0001'; end $$;

-- Arrondi à deux décimales, moitié vers le pair.
create function public.round_even(v numeric) returns numeric language sql immutable set search_path = public, pg_temp as $$
  select case when v is null then null
    when abs(v * 100 - trunc(v * 100)) = 0.5 and mod(trunc(v * 100), 2) = 0 then trunc(v * 100) / 100
    else round(v, 2) end;
$$;

-- ─── Notifications ────────────────────────────────────────────────────────
-- Rien ne part entre 21 h et 6 h, à l'heure de l'établissement.
create function app_private.polite_time(p_est uuid) returns timestamptz
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when l.h >= 21 then (date_trunc('day', l.t) + interval '1 day 6 hours') at time zone l.tz
    when l.h < 6 then (date_trunc('day', l.t) + interval '6 hours') at time zone l.tz
    else now() end
  from (select now() at time zone timezone as t, extract(hour from now() at time zone timezone) as h, timezone as tz from establishments where id = p_est) l;
$$;

create function app_private.notify_family(p_student uuid, p_template text, p_subject text, p_body text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare g record; v_at timestamptz;
begin
  for g in
    select p.*, s.id as student_id from student_records s
    join guardian_links l on l.student_record_id = s.id and l.archived_at is null
    join persons p on p.id = l.guardian_person_id where s.id = p_student
  loop
    v_at := app_private.polite_time(g.establishment_id);
    insert into notification_jobs (establishment_id, person_id, student_record_id, channel, template, subject, body, status, not_before, sent_at)
      values (g.establishment_id, g.id, p_student, 'portail', p_template, p_subject, p_body, 'sent', now(), now());
    if g.email is not null and g.notify_email then
      insert into notification_jobs (establishment_id, person_id, student_record_id, channel, template, subject, body, not_before)
      values (g.establishment_id, g.id, p_student, 'email', p_template, p_subject, p_body, v_at);
    end if;
    if g.phone is not null and g.notify_sms then
      insert into notification_jobs (establishment_id, person_id, student_record_id, channel, template, subject, body, not_before)
      values (g.establishment_id, g.id, p_student, 'sms', p_template, p_subject, p_body, v_at);
    end if;
    if g.phone is not null and g.notify_whatsapp then
      insert into notification_jobs (establishment_id, person_id, student_record_id, channel, template, subject, body, not_before)
      values (g.establishment_id, g.id, p_student, 'whatsapp', p_template, p_subject, p_body, v_at);
    end if;
  end loop;
end $$;

-- ─── Inscription ──────────────────────────────────────────────────────────
create function app_private.new_matricule(p_est uuid, p_year uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare e establishments; y integer;
begin
  select * into e from establishments where id = p_est;
  select extract(year from starts_on) into y from academic_years where id = p_year;
  return replace(replace(replace(e.matricule_format, '{ANNEE}', y::text), '{CODE}', e.code), '{SEQ}', lpad(app_private.next_number(p_est, 'matricule', y)::text, 5, '0'));
end $$;

create function app_private.enroll(p_person uuid, p_class uuid, p_kind text default 'enrolled') returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare c classes; v_student uuid; v_enrollment uuid; v_count integer;
begin
  select * into c from classes where id = p_class and archived_at is null for update;
  if not found then perform app_private.fail('Classe introuvable'); end if;
  select count(*) into v_count from enrollments where class_id = c.id and status in ('pre_enrolled', 'enrolled', 'suspended');
  if v_count >= c.capacity then perform app_private.fail(format('La classe %s est complète (%s places)', c.name, c.capacity)); end if;
  select id into v_student from student_records where person_id = p_person;
  if v_student is null then
    insert into student_records (establishment_id, person_id, matricule)
    values (c.establishment_id, p_person, app_private.new_matricule(c.establishment_id, c.academic_year_id)) returning id into v_student;
  else
    update student_records set status = 'active' where id = v_student and status <> 'active';
  end if;
  if exists (select 1 from enrollments where student_record_id = v_student and academic_year_id = c.academic_year_id and status in ('pre_enrolled', 'enrolled', 'suspended')) then
    perform app_private.fail('Cet élève est déjà inscrit pour cette année');
  end if;
  insert into enrollments (establishment_id, student_record_id, class_id, academic_year_id)
  values (c.establishment_id, v_student, c.id, c.academic_year_id) returning id into v_enrollment;
  insert into enrollment_events (establishment_id, enrollment_id, kind, target_class_id) values (c.establishment_id, v_enrollment, p_kind, c.id);
  return v_student;
end $$;

create function app_private.link_guardian(p_est uuid, p_student uuid, p_name text, p_relationship text, p_phone text, p_email text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_person uuid; v_family text; v_given text;
begin
  v_family := split_part(trim(p_name), ' ', 1);
  v_given := coalesce(nullif(trim(substr(trim(p_name), char_length(v_family) + 1)), ''), '—');
  -- Le même responsable (téléphone et nom) n'est pas créé deux fois pour une fratrie.
  select id into v_person from persons where establishment_id = p_est and regexp_replace(phone, '\D', '', 'g') = regexp_replace(p_phone, '\D', '', 'g') and lower(family_name) = lower(v_family) limit 1;
  if v_person is null then
    insert into persons (establishment_id, family_name, given_names, phone, email) values (p_est, upper(v_family), v_given, p_phone, nullif(lower(trim(p_email)), '')) returning id into v_person;
  end if;
  insert into guardian_links (establishment_id, guardian_person_id, student_record_id, relationship, is_primary)
  values (p_est, v_person, p_student, coalesce(p_relationship, 'guardian'), not exists (select 1 from guardian_links where student_record_id = p_student and is_primary))
  on conflict (guardian_person_id, student_record_id) do nothing;
  return v_person;
end $$;

create function public.find_duplicates(p_est uuid, p_family text, p_given text, p_birth date)
returns table (person_id uuid, full_name text, birth_date date, matricule text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not (can(p_est, 'students.manage') or can(p_est, 'admissions.manage')) then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  return query select p.id, p.full_name, p.birth_date, s.matricule from persons p left join student_records s on s.person_id = p.id
  where p.establishment_id = p_est and lower(p.family_name) = lower(trim(p_family))
    and (p.birth_date = p_birth or lower(split_part(p.given_names, ' ', 1)) = lower(split_part(trim(p_given), ' ', 1)));
end $$;

-- Inscription directe au secrétariat.
create function public.enroll_student(p_class uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid; v_person uuid; v_student uuid;
begin
  select establishment_id into v_est from classes where id = p_class;
  perform app_private.require(v_est, 'students.manage');
  v_person := nullif(p ->> 'person_id', '')::uuid;
  if v_person is not null then
    if not exists (select 1 from persons where id = v_person and establishment_id = v_est) then perform app_private.fail('Personne introuvable'); end if;
  else
    insert into persons (establishment_id, family_name, given_names, sex, birth_date, birth_place, nationality, address, city, phone, email)
    values (v_est, upper(trim(p ->> 'family_name')), trim(p ->> 'given_names'), nullif(p ->> 'sex', ''), nullif(p ->> 'birth_date', '')::date, nullif(p ->> 'birth_place', ''),
      coalesce(nullif(p ->> 'nationality', ''), 'Togolaise'), nullif(p ->> 'address', ''), nullif(p ->> 'city', ''), nullif(p ->> 'phone', ''), nullif(p ->> 'email', ''))
    returning id into v_person;
  end if;
  v_student := app_private.enroll(v_person, p_class);
  if coalesce(p ->> 'previous_school', '') <> '' then update student_records set previous_school = p ->> 'previous_school' where id = v_student; end if;
  if coalesce(p ->> 'guardian_name', '') <> '' then
    perform app_private.link_guardian(v_est, v_student, p ->> 'guardian_name', nullif(p ->> 'guardian_relationship', ''), p ->> 'guardian_phone', p ->> 'guardian_email');
  end if;
  return v_student;
end $$;

create function public.change_enrollment(p_enrollment uuid, p_kind text, p_motive text, p_class uuid default null, p_other text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare e enrollments; c classes; v_status text;
begin
  select * into e from enrollments where id = p_enrollment for update;
  perform app_private.require(e.establishment_id, 'students.manage');
  if char_length(coalesce(trim(p_motive), '')) < 3 then perform app_private.fail('Le motif est obligatoire'); end if;
  if p_kind = 'class_change' then
    select * into c from classes where id = p_class and academic_year_id = e.academic_year_id;
    if not found then perform app_private.fail('Choisissez une classe de la même année'); end if;
    if (select count(*) from enrollments where class_id = c.id and status in ('enrolled', 'suspended')) >= c.capacity then perform app_private.fail('Cette classe est complète'); end if;
    update enrollments set class_id = c.id where id = e.id;
  else
    if p_kind = 'excluded' then perform app_private.require(e.establishment_id, 'grades.publish'); end if;
    v_status := case p_kind when 'suspended' then 'suspended' when 'reinstated' then 'enrolled' when 'withdrawn' then 'withdrawn' when 'transferred_out' then 'transferred' when 'excluded' then 'excluded' when 'completed' then 'completed' end;
    if v_status is null then perform app_private.fail('Opération inconnue'); end if;
    if e.status not in ('enrolled', 'suspended', 'pre_enrolled') then perform app_private.fail('Cette inscription est déjà terminée'); end if;
    update enrollments set status = v_status, left_on = case when v_status in ('enrolled', 'suspended') then null else current_date end where id = e.id;
    if v_status in ('withdrawn', 'transferred', 'excluded') then update student_records set status = 'left' where id = e.student_record_id; end if;
    if v_status = 'completed' then
      update student_records set status = 'alumni' where id = e.student_record_id;
      insert into alumni_profiles (establishment_id, student_record_id, name, graduation_year, program, phone, email)
      select s.establishment_id, s.id, s.full_name, extract(year from current_date), pr.name, p.phone, p.email
      from student_records s join persons p on p.id = s.person_id join classes cl on cl.id = e.class_id join programs pr on pr.id = cl.program_id
      where s.id = e.student_record_id and not exists (select 1 from alumni_profiles a where a.student_record_id = s.id);
    end if;
  end if;
  insert into enrollment_events (establishment_id, enrollment_id, kind, motive, target_class_id, other_establishment)
  values (e.establishment_id, e.id, p_kind, p_motive, p_class, p_other);
end $$;

-- ─── Candidatures ─────────────────────────────────────────────────────────
create function public.public_campaigns() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'establishment', e.name, 'city', e.city, 'kind', e.kind, 'is_demo', e.is_demo,
    'program', p.name, 'level', l.name, 'year', y.label, 'closes_on', c.closes_on, 'fee', c.application_fee, 'currency', e.currency,
    'documents', c.required_documents, 'instructions', c.instructions) order by e.name, l.position), '[]')
  from admission_campaigns c join establishments e on e.id = c.establishment_id join tenants t on t.id = e.tenant_id
  join programs p on p.id = c.program_id join levels l on l.id = c.level_id join academic_years y on y.id = c.academic_year_id
  where c.status = 'open' and c.kind = 'admission' and c.archived_at is null and current_date between c.opens_on and c.closes_on and t.status = 'active';
$$;

create function public.submit_application(p_campaign uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c admission_campaigns; a applications; v_phone text := trim(coalesce(p ->> 'guardian_phone', '')); d text; v_birth date;
begin
  select * into c from admission_campaigns where id = p_campaign and status = 'open' and kind = 'admission' and current_date between opens_on and closes_on;
  if not found then perform app_private.fail('Cette campagne n''est pas ouverte'); end if;
  if char_length(trim(coalesce(p ->> 'family_name', ''))) < 1 or char_length(trim(coalesce(p ->> 'given_names', ''))) < 1 or char_length(trim(coalesce(p ->> 'guardian_name', ''))) < 3 then
    perform app_private.fail('Le nom de l''élève et celui du responsable sont obligatoires'); end if;
  if char_length(regexp_replace(v_phone, '\D', '', 'g')) < 8 then perform app_private.fail('Le téléphone du responsable est invalide'); end if;
  begin v_birth := (p ->> 'birth_date')::date; exception when others then v_birth := null; end;
  if v_birth is null or v_birth > current_date - 700 or v_birth < current_date - 365 * 80 then perform app_private.fail('La date de naissance est invalide'); end if;
  if (select count(*) from applications where campaign_id = c.id and guardian_phone = v_phone and created_at > now() - interval '1 day') >= 6 then
    perform app_private.fail('Trop de demandes avec ce numéro aujourd''hui. Contactez l''établissement.'); end if;
  insert into applications (establishment_id, campaign_id, number, family_name, given_names, sex, birth_date, birth_place, nationality, previous_school, guardian_name, guardian_relationship, guardian_phone, guardian_email, fee_paid)
  values (c.establishment_id, c.id, 'CAND-' || extract(year from current_date) || '-' || lpad(app_private.next_number(c.establishment_id, 'candidature', extract(year from current_date)::int)::text, 5, '0'),
    upper(left(trim(p ->> 'family_name'), 80)), left(trim(p ->> 'given_names'), 120), nullif(p ->> 'sex', ''), v_birth, left(nullif(p ->> 'birth_place', ''), 120), left(nullif(p ->> 'nationality', ''), 60),
    left(nullif(p ->> 'previous_school', ''), 160), left(trim(p ->> 'guardian_name'), 160), coalesce(nullif(p ->> 'guardian_relationship', ''), 'guardian'), left(v_phone, 30), left(nullif(lower(trim(p ->> 'guardian_email')), ''), 160), c.application_fee = 0)
  returning * into a;
  foreach d in array c.required_documents loop
    insert into application_documents (establishment_id, application_id, label) values (c.establishment_id, a.id, d);
  end loop;
  insert into application_events (establishment_id, application_id, to_status) values (c.establishment_id, a.id, 'submitted');
  return jsonb_build_object('number', a.number, 'tracking_code', a.tracking_code);
end $$;

create function public.track_application(p_code text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('number', a.number, 'tracking_code', a.tracking_code, 'status', a.status, 'motive', a.motive, 'given_names', a.given_names,
    'family_initial', left(a.family_name, 1) || '.', 'campaign', c.name, 'establishment', e.name, 'phone', e.phone, 'submitted_at', a.submitted_at,
    'fee', c.application_fee, 'fee_paid', a.fee_paid, 'interview_on', a.interview_on,
    'documents', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'label', d.label, 'status', d.status, 'required', d.required) order by d.created_at, d.label), '[]') from application_documents d where d.application_id = a.id),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('to', v.to_status, 'at', v.created_at) order by v.created_at), '[]') from application_events v where v.application_id = a.id))
  from applications a join admission_campaigns c on c.id = a.campaign_id join establishments e on e.id = a.establishment_id
  where a.tracking_code = upper(trim(p_code));
$$;

-- Dépôt d'une pièce : le code de suivi sert de dossier, et le dossier doit être ouvert.
create function public.can_upload_application(p_name text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from applications where tracking_code = split_part(p_name, '/', 1) and status in ('submitted', 'incomplete', 'in_review'));
$$;
create policy application_files_depot on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'application-files' and public.can_upload_application(name));
create policy application_files_lecture on storage.objects for select to authenticated
  using (bucket_id = 'application-files' and split_part(name, '/', 1) in (
    select a.tracking_code from public.applications a where a.establishment_id in (select public.est_with('{admissions.manage}'))));

create function public.attach_application_document(p_code text, p_document uuid, p_path text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare a applications;
begin
  select * into a from applications where tracking_code = upper(trim(p_code)) and status in ('submitted', 'incomplete', 'in_review');
  if not found or split_part(p_path, '/', 1) <> a.tracking_code then perform app_private.fail('Dossier introuvable ou clos'); end if;
  update application_documents set file_path = p_path, status = 'received' where id = p_document and application_id = a.id and status <> 'accepted';
  if not found then perform app_private.fail('Cette pièce ne peut plus être remplacée'); end if;
  if a.status = 'incomplete' and not exists (select 1 from application_documents where application_id = a.id and required and status in ('missing', 'rejected')) then
    update applications set status = 'submitted' where id = a.id;
    insert into application_events (establishment_id, application_id, from_status, to_status, motive) values (a.establishment_id, a.id, 'incomplete', 'submitted', 'Pièces complétées par la famille');
  end if;
end $$;

create function public.set_application_status(p_application uuid, p_status text, p_motive text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare a applications; v_next text[];
begin
  select * into a from applications where id = p_application for update;
  perform app_private.require(a.establishment_id, 'admissions.manage');
  v_next := case a.status
    when 'submitted' then '{incomplete,in_review,rejected,cancelled}'::text[] when 'incomplete' then '{submitted,in_review,rejected,cancelled}'
    when 'in_review' then '{incomplete,waitlisted,accepted,rejected,cancelled}' when 'waitlisted' then '{accepted,rejected,cancelled}'
    when 'accepted' then '{waitlisted,cancelled}' when 'rejected' then '{in_review}' else '{}' end;
  if not p_status = any (v_next) then perform app_private.fail('Ce changement d''état n''est pas possible'); end if;
  if p_status in ('rejected', 'incomplete') and char_length(coalesce(trim(p_motive), '')) < 3 then perform app_private.fail('Indiquez le motif : la famille le lira'); end if;
  if p_status = 'accepted' and exists (select 1 from application_documents where application_id = a.id and required and status <> 'accepted') then
    perform app_private.fail('Toutes les pièces obligatoires doivent être validées avant l''admission'); end if;
  update applications set status = p_status, motive = p_motive,
    decision_at = case when p_status in ('accepted', 'rejected') then now() else decision_at end,
    decision_by = case when p_status in ('accepted', 'rejected') then auth.uid() else decision_by end where id = a.id;
  insert into application_events (establishment_id, application_id, from_status, to_status, motive) values (a.establishment_id, a.id, a.status, p_status, p_motive);
end $$;

create function public.enroll_application(p_application uuid, p_class uuid, p_person uuid default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare a applications; c admission_campaigns; k classes; v_person uuid := p_person; v_student uuid;
begin
  select * into a from applications where id = p_application for update;
  perform app_private.require(a.establishment_id, 'admissions.manage');
  if a.status <> 'accepted' then perform app_private.fail('Seule une candidature admise peut être inscrite'); end if;
  if not a.fee_paid then perform app_private.fail('Les frais de dossier ne sont pas réglés'); end if;
  select * into c from admission_campaigns where id = a.campaign_id;
  select * into k from classes where id = p_class and establishment_id = a.establishment_id;
  if k.id is null or k.level_id <> c.level_id or k.program_id <> c.program_id or k.academic_year_id <> c.academic_year_id then
    perform app_private.fail('La classe ne correspond pas au niveau et à l''année demandés'); end if;
  if v_person is null then
    insert into persons (establishment_id, family_name, given_names, sex, birth_date, birth_place, nationality)
    values (a.establishment_id, a.family_name, a.given_names, a.sex, a.birth_date, a.birth_place, coalesce(a.nationality, 'Togolaise')) returning id into v_person;
  elsif not exists (select 1 from persons where id = v_person and establishment_id = a.establishment_id) then
    perform app_private.fail('Personne introuvable');
  end if;
  v_student := app_private.enroll(v_person, p_class);
  update student_records set previous_school = coalesce(a.previous_school, previous_school) where id = v_student;
  perform app_private.link_guardian(a.establishment_id, v_student, a.guardian_name, a.guardian_relationship, a.guardian_phone, a.guardian_email);
  update applications set status = 'enrolled', person_id = v_person where id = a.id;
  insert into application_events (establishment_id, application_id, from_status, to_status) values (a.establishment_id, a.id, 'accepted', 'enrolled');
  return v_student;
end $$;

-- ─── Appel ────────────────────────────────────────────────────────────────
create function app_private.require_class(p_class uuid, p_take text, p_manage text) returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_est uuid;
begin
  select establishment_id into v_est from classes where id = p_class;
  if v_est is null then raise exception 'Classe introuvable' using errcode = 'P0002'; end if;
  if not (can(v_est, p_manage) or (can(v_est, p_take) and p_class in (select my_taught_classes()))) then
    raise exception 'Cette classe ne vous est pas confiée' using errcode = '42501';
  end if;
  return v_est;
end $$;

create function public.open_attendance(p_class uuid, p_date date, p_period text, p_subject uuid default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid := app_private.require_class(p_class, 'attendance.take', 'attendance.correct'); v_sheet uuid;
begin
  if p_date > current_date then perform app_private.fail('L''appel ne se fait pas à l''avance'); end if;
  select id into v_sheet from attendance_sheets where class_id = p_class and on_date = p_date and period_label = p_period;
  if v_sheet is not null then return v_sheet; end if;
  if p_date < current_date - 7 and not can(v_est, 'attendance.correct') then perform app_private.fail('Cet appel est trop ancien : adressez-vous à la scolarité'); end if;
  insert into attendance_sheets (establishment_id, class_id, subject_id, on_date, period_label, taken_by) values (v_est, p_class, p_subject, p_date, left(p_period, 40), auth.uid()) returning id into v_sheet;
  insert into attendance_entries (establishment_id, sheet_id, student_record_id)
  select v_est, v_sheet, student_record_id from enrollments where class_id = p_class and status = 'enrolled' and enrolled_on <= p_date;
  return v_sheet;
end $$;

create function public.save_attendance(p_sheet uuid, p_marks jsonb, p_close boolean default false) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare s attendance_sheets; r record; v_class text;
begin
  select * into s from attendance_sheets where id = p_sheet for update;
  perform app_private.require_class(s.class_id, 'attendance.take', 'attendance.correct');
  if s.status = 'closed' then perform app_private.fail('Cet appel est clos : utilisez la correction'); end if;
  update attendance_entries e set mark = m.mark, late_minutes = case when m.mark = 'late' then coalesce(m.late, 5) end
  from jsonb_to_recordset(p_marks) as m (student uuid, mark text, late smallint)
  where e.sheet_id = s.id and e.student_record_id = m.student;
  if p_close then
    update attendance_entries set mark = 'absent' where sheet_id = s.id and mark is null;
    update attendance_sheets set status = 'closed', closed_at = now() where id = s.id;
    select name into v_class from classes where id = s.class_id;
    for r in select e.student_record_id, st.full_name, e.mark, e.late_minutes from attendance_entries e join student_records st on st.id = e.student_record_id where e.sheet_id = s.id and e.mark in ('absent', 'late') loop
      perform app_private.notify_family(r.student_record_id, 'absence',
        case r.mark when 'absent' then 'Absence de ' else 'Retard de ' end || r.full_name,
        case r.mark when 'absent' then format('%s (%s) était absent le %s, %s. Vous pouvez justifier cette absence depuis votre espace.', r.full_name, v_class, to_char(s.on_date, 'DD/MM/YYYY'), lower(s.period_label))
          else format('%s (%s) est arrivé avec %s minutes de retard le %s, %s.', r.full_name, v_class, r.late_minutes, to_char(s.on_date, 'DD/MM/YYYY'), lower(s.period_label)) end);
    end loop;
  end if;
end $$;

create function public.correct_attendance(p_entry uuid, p_mark text, p_late integer, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare e attendance_entries; s attendance_sheets; v_name text;
begin
  select * into e from attendance_entries where id = p_entry for update;
  perform app_private.require(e.establishment_id, 'attendance.correct');
  if char_length(coalesce(trim(p_reason), '')) < 5 then perform app_private.fail('Le motif de la correction est obligatoire'); end if;
  select * into s from attendance_sheets where id = e.sheet_id;
  if s.status <> 'closed' then perform app_private.fail('L''appel n''est pas encore clos'); end if;
  update attendance_entries set mark = p_mark, late_minutes = case when p_mark = 'late' then coalesce(p_late, 5) end, source = 'correction' where id = e.id;
  insert into audit_logs (actor_id, action, entity, entity_id, details, establishment_id) values (auth.uid(), 'correction_appel', 'attendance_entries', e.id::text, jsonb_build_object('motif', p_reason, 'avant', e.mark, 'apres', p_mark), e.establishment_id);
  if e.mark in ('absent', 'late') then
    select full_name into v_name from student_records where id = e.student_record_id;
    perform app_private.notify_family(e.student_record_id, 'absence_corrigee', 'Correction de l''appel de ' || v_name, format('L''appel du %s a été corrigé pour %s. Motif : %s', to_char(s.on_date, 'DD/MM/YYYY'), v_name, p_reason));
  end if;
end $$;

create function public.submit_justification(p_entry uuid, p_reason text, p_file text default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare e attendance_entries; v_id uuid;
begin
  select en.* into e from attendance_entries en join attendance_sheets s on s.id = en.sheet_id and s.status = 'closed' where en.id = p_entry;
  if not found or e.mark not in ('absent', 'late') then perform app_private.fail('Absence introuvable'); end if;
  if not (can(e.establishment_id, 'attendance.correct') or exists (
    select 1 from guardian_links g join persons p on p.id = g.guardian_person_id where p.profile_id = auth.uid() and g.student_record_id = e.student_record_id and g.can_justify and g.archived_at is null)) then
    raise exception 'Seul un responsable autorisé peut justifier une absence' using errcode = '42501'; end if;
  if exists (select 1 from absence_justifications where entry_id = e.id and status in ('submitted', 'accepted')) then perform app_private.fail('Une justification existe déjà pour cette absence'); end if;
  insert into absence_justifications (establishment_id, entry_id, student_record_id, reason, file_path) values (e.establishment_id, e.id, e.student_record_id, trim(p_reason), p_file) returning id into v_id;
  return v_id;
end $$;

create function public.review_justification(p_id uuid, p_accept boolean, p_note text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare j absence_justifications;
begin
  select * into j from absence_justifications where id = p_id for update;
  perform app_private.require(j.establishment_id, 'attendance.correct');
  if j.status <> 'submitted' then perform app_private.fail('Cette demande est déjà traitée'); end if;
  update absence_justifications set status = case when p_accept then 'accepted' else 'rejected' end, reviewed_by = auth.uid(), reviewed_at = now(), review_note = p_note where id = j.id;
  if p_accept then update attendance_entries set excused = true where id = j.entry_id; end if;
  perform app_private.notify_family(j.student_record_id, 'justification', case when p_accept then 'Justification acceptée' else 'Justification refusée' end, coalesce(nullif(p_note, ''), 'Votre demande a été traitée par la scolarité.'));
end $$;

-- ─── Notes ────────────────────────────────────────────────────────────────
create function app_private.require_grading(p_class uuid, p_subject uuid) returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_est uuid;
begin
  select establishment_id into v_est from classes where id = p_class;
  if v_est is null then raise exception 'Classe introuvable' using errcode = 'P0002'; end if;
  if not (can(v_est, 'grades.validate') or (can(v_est, 'grades.enter') and exists (select 1 from my_teaching() t where t.class_id = p_class and t.subject_id = p_subject))) then
    raise exception 'Vous n''enseignez pas cette matière dans cette classe' using errcode = '42501';
  end if;
  return v_est;
end $$;

create function public.save_grade_item(p_id uuid, p_class uuid, p_subject uuid, p_term uuid, p_title text, p_kind text, p_weight numeric, p_held_on date, p_room uuid default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid := app_private.require_grading(p_class, p_subject); v_id uuid := p_id; i grade_items;
begin
  if not exists (select 1 from terms t join classes c on c.academic_year_id = t.academic_year_id where t.id = p_term and c.id = p_class) then perform app_private.fail('La période ne correspond pas à l''année de la classe'); end if;
  if v_id is null then
    insert into grade_items (establishment_id, class_id, subject_id, term_id, title, kind, weight, held_on, room_id) values (v_est, p_class, p_subject, p_term, trim(p_title), p_kind, p_weight, p_held_on, p_room) returning id into v_id;
  else
    select * into i from grade_items where id = v_id for update;
    if i.class_id <> p_class or i.subject_id <> p_subject then perform app_private.fail('Un contrôle ne change ni de classe ni de matière'); end if;
    if i.status <> 'open' then perform app_private.fail('Ce contrôle est clos'); end if;
    update grade_items set title = trim(p_title), kind = p_kind, weight = p_weight, held_on = p_held_on, term_id = p_term, room_id = p_room where id = v_id;
  end if;
  return v_id;
end $$;

create function app_private.check_grade(p_class uuid, p_value numeric) returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare g grading_schemes;
begin
  if p_value is null then return; end if;
  select s.* into g from classes c join programs p on p.id = c.program_id join grading_schemes s on s.id = p.grading_scheme_id where c.id = p_class;
  if p_value < 0 or p_value > g.scale_max then perform app_private.fail(format('La note %s sort du barème (0 à %s)', p_value, trim_scale(g.scale_max))); end if;
  if mod(p_value, g.step) <> 0 then perform app_private.fail(format('La note %s ne respecte pas le pas de %s', p_value, trim_scale(g.step))); end if;
end $$;

create function public.save_grades(p_item uuid, p_entries jsonb) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare i grade_items; r record; n integer := 0;
begin
  select * into i from grade_items where id = p_item for update;
  perform app_private.require_grading(i.class_id, i.subject_id);
  if i.status <> 'open' then perform app_private.fail('Ce contrôle est clos : corrigez la note par une révision motivée'); end if;
  for r in select * from jsonb_to_recordset(p_entries) as x (student uuid, value numeric, code text, comment text) loop
    if not exists (select 1 from enrollments where class_id = i.class_id and student_record_id = r.student and status in ('enrolled', 'suspended')) then perform app_private.fail('Un élève n''est pas inscrit dans cette classe'); end if;
    perform app_private.check_grade(i.class_id, r.value);
    if r.value is null and nullif(r.code, '') is null then
      delete from grade_entries where grade_item_id = i.id and student_record_id = r.student;
    else
      insert into grade_entries (establishment_id, grade_item_id, student_record_id, raw_value, code, comment)
      values (i.establishment_id, i.id, r.student, case when nullif(r.code, '') is null then r.value end, nullif(r.code, ''), nullif(r.comment, ''))
      on conflict (grade_item_id, student_record_id) do update set raw_value = excluded.raw_value, code = excluded.code, comment = coalesce(excluded.comment, grade_entries.comment);
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

create function public.set_grade_item_status(p_item uuid, p_status text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare i grade_items; v_missing integer;
begin
  select * into i from grade_items where id = p_item for update;
  perform app_private.require_grading(i.class_id, i.subject_id);
  if i.status = 'open' and p_status = 'closed' then
    select count(*) into v_missing from enrollments e where e.class_id = i.class_id and e.status = 'enrolled'
      and not exists (select 1 from grade_entries g where g.grade_item_id = i.id and g.student_record_id = e.student_record_id);
    if v_missing > 0 then perform app_private.fail(format('Il reste %s note(s) à saisir. Une case vide n''est pas un zéro : utilisez ABS, EJ, DISP ou NR.', v_missing)); end if;
  elsif (i.status = 'closed' and p_status in ('validated', 'open')) or (i.status = 'validated' and p_status = 'closed') then
    perform app_private.require(i.establishment_id, 'grades.validate');
    if p_status <> 'validated' and exists (select 1 from report_cards where class_id = i.class_id and term_id = i.term_id and status = 'published') then
      perform app_private.fail('Le bulletin est publié : corrigez par une révision de note'); end if;
  else perform app_private.fail('Ce changement d''état n''est pas possible'); end if;
  update grade_items set status = p_status where id = i.id;
end $$;

create function public.revise_grade(p_entry uuid, p_value numeric, p_code text, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare g grade_entries; i grade_items;
begin
  select * into g from grade_entries where id = p_entry for update;
  select * into i from grade_items where id = g.grade_item_id;
  perform app_private.require_grading(i.class_id, i.subject_id);
  if i.status = 'open' then perform app_private.fail('Le contrôle est encore ouvert : modifiez directement la note'); end if;
  if i.status = 'validated' then perform app_private.require(i.establishment_id, 'grades.validate'); end if;
  if char_length(coalesce(trim(p_reason), '')) < 5 then perform app_private.fail('Le motif de la révision est obligatoire'); end if;
  if (p_value is null) = (nullif(p_code, '') is null) then perform app_private.fail('Indiquez une note ou un code, pas les deux'); end if;
  perform app_private.check_grade(i.class_id, p_value);
  insert into grade_revisions (establishment_id, entry_id, previous, next, reason) values (g.establishment_id, g.id, coalesce(trim_scale(g.raw_value)::text, g.code), coalesce(trim_scale(p_value)::text, p_code), trim(p_reason));
  update grade_entries set raw_value = p_value, code = nullif(p_code, '') where id = g.id;
end $$;

create function public.save_remark(p_class uuid, p_term uuid, p_subject uuid, p_student uuid, p_remark text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid;
begin
  if p_subject is null then
    select establishment_id into v_est from classes where id = p_class;
    if not (can(v_est, 'grades.validate') or p_class in (select my_homerooms())) then raise exception 'L''appréciation générale revient au professeur principal' using errcode = '42501'; end if;
  else v_est := app_private.require_grading(p_class, p_subject); end if;
  if not exists (select 1 from enrollments where class_id = p_class and student_record_id = p_student) then perform app_private.fail('Élève introuvable dans cette classe'); end if;
  if coalesce(trim(p_remark), '') = '' then
    delete from subject_remarks where term_id = p_term and subject_id is not distinct from p_subject and student_record_id = p_student; return;
  end if;
  insert into subject_remarks (establishment_id, class_id, term_id, subject_id, student_record_id, remark) values (v_est, p_class, p_term, p_subject, p_student, left(trim(p_remark), 400))
  on conflict (term_id, subject_id, student_record_id) do update set remark = excluded.remark;
end $$;

-- Moyennes : une seule formule, utilisée par l'aperçu, le conseil et le bulletin.
--   matière  = Σ(valeur × poids) / Σ(poids)      (contrôles clos ou validés)
--   générale = Σ(matière × coefficient) / Σ(coefficients)
create function app_private.subject_averages(p_class uuid, p_term uuid)
returns table (student_record_id uuid, subject_id uuid, average numeric, coefficient numeric, eliminatory boolean, all_exempt boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with scheme as (
    select g.* from classes c join programs p on p.id = c.program_id join grading_schemes g on g.id = p.grading_scheme_id where c.id = p_class
  ), scored as (
    select e.student_record_id, i.subject_id, i.kind, i.weight, e.code,
      case when e.raw_value is not null then e.raw_value when e.code = 'NR' then 0
        when e.code = 'ABS' and i.kind in ('exam', 'resit') and (select missing_exam_policy from scheme) = 'zero' then 0 end as v
    from grade_items i join grade_entries e on e.grade_item_id = i.id
    where i.class_id = p_class and i.term_id = p_term and i.status in ('closed', 'validated') and i.archived_at is null
  ), parts as (
    select student_record_id, subject_id,
      sum(v * weight) filter (where kind not in ('exam', 'resit') and v is not null) as cc_sum, sum(weight) filter (where kind not in ('exam', 'resit') and v is not null) as cc_w,
      sum(v * weight) filter (where kind = 'exam' and v is not null) / nullif(sum(weight) filter (where kind = 'exam' and v is not null), 0) as exam,
      sum(weight) filter (where kind = 'exam') as exam_w,
      max(v) filter (where kind = 'resit') as resit, max(weight) filter (where kind = 'resit') as resit_w,
      bool_and(code is not distinct from 'DISP') as all_exempt
    from scored group by 1, 2
  ), merged as (
    select p.*, case when resit is null then exam when exam is null then resit
        when s.retake_policy = 'replace' then resit when s.retake_policy = 'cap' then greatest(exam, least(resit, s.pass_mark)) else greatest(exam, resit) end as final_exam
    from parts p cross join scheme s
  ), averaged as (
    select student_record_id, subject_id, all_exempt,
      (coalesce(cc_sum, 0) + coalesce(final_exam * coalesce(exam_w, resit_w), 0)) / nullif(coalesce(cc_w, 0) + case when final_exam is null then 0 else coalesce(exam_w, resit_w, 0) end, 0) as average
    from merged
  )
  select a.student_record_id, a.subject_id, a.average, coalesce(ps.coefficient, 1), coalesce(a.average < ps.eliminatory_below, false), a.all_exempt
  from averaged a join classes c on c.id = p_class
  left join lateral (select x.coefficient, x.eliminatory_below from program_subjects x where x.program_id = c.program_id and x.subject_id = a.subject_id and (x.level_id = c.level_id or x.level_id is null) and x.archived_at is null order by x.level_id nulls last limit 1) ps on true;
$$;

create function app_private.class_results(p_class uuid, p_term uuid)
returns table (student_record_id uuid, enrollment_id uuid, full_name text, matricule text, general numeric, rank integer, class_size integer, mention text, subjects jsonb)
language sql stable security definer set search_path = public, pg_temp as $$
  with scheme as (
    select g.* from classes c join programs p on p.id = c.program_id join grading_schemes g on g.id = p.grading_scheme_id where c.id = p_class
  ), roster as (
    select e.id as enrollment_id, e.student_record_id, s.full_name, s.matricule from enrollments e join student_records s on s.id = e.student_record_id where e.class_id = p_class and e.status = 'enrolled'
  ), a as (select x.* from app_private.subject_averages(p_class, p_term) x join roster r using (student_record_id)),
  stats as (select subject_id, round_even(avg(average)) as class_average, round_even(min(average)) as low, round_even(max(average)) as high from a group by 1),
  general as (select student_record_id, round_even(sum(average * coefficient) / nullif(sum(coefficient) filter (where average is not null), 0)) as g from a group by 1),
  ranked as (
    select g.*, case when (select rank_mode from scheme) = 'dense' then dense_rank() over (order by g.g desc) else rank() over (order by g.g desc) end as rk from general g where g.g is not null
  ), detail as (
    select a.student_record_id, jsonb_agg(jsonb_build_object('subject_id', a.subject_id, 'name', sb.name, 'code', sb.code, 'average', round_even(a.average), 'coefficient', a.coefficient,
      'points', round_even(a.average * a.coefficient), 'class_average', st.class_average, 'low', st.low, 'high', st.high, 'eliminatory', a.eliminatory, 'exempt', a.all_exempt,
      'teacher', (select string_agg(t.full_name, ', ') from teaching_assignments ta join staff_records t on t.id = ta.teacher_id where ta.class_id = p_class and ta.subject_id = a.subject_id),
      'remark', (select r.remark from subject_remarks r where r.term_id = p_term and r.subject_id = a.subject_id and r.student_record_id = a.student_record_id)) order by a.coefficient desc, sb.name) as subjects
    from a join subjects sb on sb.id = a.subject_id join stats st on st.subject_id = a.subject_id group by 1
  )
  select r.student_record_id, r.enrollment_id, r.full_name, r.matricule, k.g, k.rk::integer, (select count(*)::integer from ranked),
    (select m ->> 'label' from scheme, jsonb_array_elements(mentions) m where (m ->> 'min')::numeric <= k.g order by (m ->> 'min')::numeric desc limit 1),
    coalesce(d.subjects, '[]')
  from roster r left join ranked k using (student_record_id) left join detail d using (student_record_id)
  order by k.rk nulls last, r.full_name;
$$;

create function public.class_term_summary(p_class uuid, p_term uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v_est uuid;
begin
  select establishment_id into v_est from classes where id = p_class;
  if not (can(v_est, 'grades.validate') or can(v_est, 'grades.publish') or p_class in (select my_homerooms())) then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  return jsonb_build_object(
    'results', (select coalesce(jsonb_agg(to_jsonb(r) || jsonb_build_object(
        'general_remark', (select remark from subject_remarks where term_id = p_term and subject_id is null and student_record_id = r.student_record_id),
        'published', (select jsonb_build_object('id', b.id, 'version', b.version, 'average', b.general_average, 'number', b.number, 'at', b.published_at) from report_cards b where b.enrollment_id = r.enrollment_id and b.term_id = p_term and b.status = 'published'))), '[]') from app_private.class_results(p_class, p_term) r),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'title', i.title, 'kind', i.kind, 'weight', i.weight, 'status', i.status, 'subject', s.name, 'held_on', i.held_on) order by s.name, i.held_on), '[]') from grade_items i join subjects s on s.id = i.subject_id where i.class_id = p_class and i.term_id = p_term and i.archived_at is null));
end $$;

create function public.publish_report_cards(p_class uuid, p_term uuid) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid; e establishments; c record; t terms; r record; b report_cards; v_snap jsonb; v_hash text; v_open integer; n integer := 0; y integer := extract(year from current_date); v_abs record; v_council uuid; v_avg numeric;
begin
  select establishment_id into v_est from classes where id = p_class;
  perform app_private.require(v_est, 'grades.publish');
  select * into e from establishments where id = v_est;
  select cl.name, l.name as level, p.name as program, ay.label as year, gs.scale_max, h.full_name as homeroom into c from classes cl join levels l on l.id = cl.level_id join programs p on p.id = cl.program_id
    join academic_years ay on ay.id = cl.academic_year_id join grading_schemes gs on gs.id = p.grading_scheme_id left join staff_records h on h.id = cl.homeroom_teacher_id where cl.id = p_class;
  select * into t from terms where id = p_term and establishment_id = v_est;
  if t.id is null then perform app_private.fail('Période introuvable'); end if;
  select count(*) filter (where status <> 'validated') into v_open from grade_items where class_id = p_class and term_id = p_term and archived_at is null;
  if not exists (select 1 from grade_items where class_id = p_class and term_id = p_term and archived_at is null) then perform app_private.fail('Aucun contrôle n''a été saisi pour cette période'); end if;
  if v_open > 0 then perform app_private.fail(format('%s contrôle(s) ne sont pas encore validés', v_open)); end if;
  select id into v_council from class_councils where class_id = p_class and term_id = p_term;
  select round_even(avg(general)) into v_avg from app_private.class_results(p_class, p_term);
  for r in select * from app_private.class_results(p_class, p_term) where general is not null loop
    select count(*) filter (where a.mark = 'absent' and not a.excused) as unexcused, count(*) filter (where a.mark = 'absent' and a.excused) as excused, count(*) filter (where a.mark = 'late') as late into v_abs
      from attendance_entries a join attendance_sheets s on s.id = a.sheet_id where a.student_record_id = r.student_record_id and s.status = 'closed' and s.on_date between t.starts_on and t.ends_on;
    v_snap := jsonb_build_object(
      'establishment', jsonb_build_object('name', e.name, 'motto', e.motto, 'address', e.address, 'city', e.city, 'country', e.country, 'phone', e.phone, 'email', e.email, 'head_name', e.head_name, 'head_title', e.head_title, 'color', e.brand_color, 'is_demo', e.is_demo),
      'year', c.year, 'term', t.name, 'class', c.name, 'level', c.level, 'program', c.program, 'homeroom', c.homeroom, 'scale', c.scale_max,
      'student', (select jsonb_build_object('name', p.full_name, 'matricule', r.matricule, 'birth_date', p.birth_date, 'birth_place', p.birth_place, 'sex', p.sex) from student_records s join persons p on p.id = s.person_id where s.id = r.student_record_id),
      'subjects', r.subjects, 'general', r.general, 'rank', r.rank, 'class_size', r.class_size, 'mention', r.mention, 'class_average', v_avg,
      'absences', jsonb_build_object('unexcused', v_abs.unexcused, 'excused', v_abs.excused, 'late', v_abs.late),
      'remark', (select remark from subject_remarks where term_id = p_term and subject_id is null and student_record_id = r.student_record_id),
      'distinction', (select distinction from council_decisions where council_id = v_council and student_record_id = r.student_record_id),
      'decision', (select nullif(decision, 'pending') from council_decisions where council_id = v_council and student_record_id = r.student_record_id));
    v_hash := encode(sha256(convert_to(v_snap::text, 'UTF8')), 'hex');
    select * into b from report_cards where enrollment_id = r.enrollment_id and term_id = p_term and status = 'published' for update;
    -- Rien n'a changé : le bulletin remis reste la version en vigueur.
    if b.id is not null and b.content_hash = v_hash then continue; end if;
    if b.id is not null then update report_cards set status = 'superseded' where id = b.id; end if;
    insert into report_cards (establishment_id, enrollment_id, student_record_id, class_id, term_id, number, version, general_average, rank, class_size, mention, snapshot, content_hash, published_by)
    values (v_est, r.enrollment_id, r.student_record_id, p_class, p_term, 'BUL-' || y || '-' || lpad(app_private.next_number(v_est, 'bulletin', y)::text, 5, '0'),
      coalesce((select max(version) from report_cards where enrollment_id = r.enrollment_id and term_id = p_term), 0) + 1, r.general, r.rank, r.class_size, r.mention, v_snap, v_hash, auth.uid());
    perform app_private.notify_family(r.student_record_id, 'bulletin', format('Bulletin de %s disponible', r.full_name), format('Le bulletin « %s » de %s est publié. Moyenne générale : %s/%s, rang %s sur %s.', t.name, r.full_name, replace(r.general::text, '.', ','), trim_scale(c.scale_max), r.rank, r.class_size));
    n := n + 1;
  end loop;
  return n;
end $$;

create function public.void_report_card(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare b report_cards;
begin
  select * into b from report_cards where id = p_id for update;
  perform app_private.require(b.establishment_id, 'grades.publish');
  if char_length(coalesce(trim(p_reason), '')) < 5 then perform app_private.fail('Le motif est obligatoire'); end if;
  update report_cards set status = 'void', void_reason = trim(p_reason) where id = b.id;
end $$;

-- Passage en fin d'année, à partir des décisions du conseil.
create function public.apply_council(p_council uuid, p_promote_class uuid, p_repeat_class uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare k class_councils; d record; e enrollments; v_target uuid; v_promoted integer := 0; v_repeated integer := 0;
begin
  select * into k from class_councils where id = p_council;
  perform app_private.require(k.establishment_id, 'grades.publish');
  for d in select * from council_decisions where council_id = k.id and decision in ('promote', 'repeat') loop
    v_target := case d.decision when 'promote' then p_promote_class else p_repeat_class end;
    if v_target is null then continue; end if;
    if not exists (select 1 from classes where id = v_target and establishment_id = k.establishment_id and academic_year_id <> (select academic_year_id from classes where id = k.class_id)) then perform app_private.fail('La classe d''arrivée doit appartenir à une autre année'); end if;
    select * into e from enrollments where student_record_id = d.student_record_id and class_id = k.class_id and status = 'enrolled' for update;
    if e.id is null then continue; end if;
    update enrollments set status = 'completed', left_on = current_date where id = e.id;
    perform app_private.enroll((select person_id from student_records where id = d.student_record_id), v_target, case d.decision when 'promote' then 'promoted' else 'repeated' end);
    if d.decision = 'promote' then v_promoted := v_promoted + 1; else v_repeated := v_repeated + 1; end if;
  end loop;
  return jsonb_build_object('promoted', v_promoted, 'repeated', v_repeated);
end $$;

-- ─── Emploi du temps : remplacement atomique après génération ─────────────
create function public.save_timetable(p_year uuid, p_classes uuid[], p_entries jsonb) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid; n integer;
begin
  select establishment_id into v_est from academic_years where id = p_year;
  perform app_private.require(v_est, 'timetable.manage');
  delete from substitutions where timetable_entry_id in (select id from timetable_entries where academic_year_id = p_year and class_id = any (p_classes) and establishment_id = v_est);
  delete from timetable_entries where academic_year_id = p_year and class_id = any (p_classes) and establishment_id = v_est;
  insert into timetable_entries (establishment_id, academic_year_id, class_id, subject_id, teacher_id, room_id, weekday, slot_id)
  select v_est, p_year, x.class_id, x.subject_id, x.teacher_id, x.room_id, x.weekday, x.slot_id
  from jsonb_to_recordset(p_entries) as x (class_id uuid, subject_id uuid, teacher_id uuid, room_id uuid, weekday smallint, slot_id uuid) where x.class_id = any (p_classes);
  get diagnostics n = row_count;
  return n;
end $$;

-- Emploi du temps lisible par les familles : le nom de l'enseignant, rien d'autre de son dossier.
create function public.class_timetable(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from classes c where c.id = p_class and (c.establishment_id in (select my_staff_establishments()) or c.id in (select my_family_classes()))) then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'weekday', t.weekday, 'slot_id', t.slot_id, 'subject', s.name, 'code', s.code, 'color', s.color, 'teacher', f.full_name, 'room', r.name)), '[]')
    from timetable_entries t join subjects s on s.id = t.subject_id join staff_records f on f.id = t.teacher_id left join rooms r on r.id = t.room_id where t.class_id = p_class);
end $$;

-- ─── Documents émis et vérification publique ──────────────────────────────
create function public.issue_document(p_kind text, p_student uuid, p_staff uuid default null, p_note text default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid; e establishments; v_snap jsonb; v_id uuid; y integer := extract(year from current_date); v_prefix text;
begin
  select establishment_id into v_est from student_records where id = p_student;
  if v_est is null then select establishment_id into v_est from staff_records where id = p_staff; end if;
  perform app_private.require(v_est, 'documents.issue');
  select * into e from establishments where id = v_est;
  v_snap := jsonb_build_object('establishment', jsonb_build_object('name', e.name, 'motto', e.motto, 'address', e.address, 'city', e.city, 'country', e.country, 'phone', e.phone, 'email', e.email, 'head_name', e.head_name, 'head_title', e.head_title, 'color', e.brand_color, 'is_demo', e.is_demo), 'note', p_note, 'date', current_date);
  if p_student is not null then
    v_snap := v_snap || (select jsonb_build_object('person', jsonb_build_object('name', p.full_name, 'sex', p.sex, 'birth_date', p.birth_date, 'birth_place', p.birth_place, 'nationality', p.nationality, 'matricule', s.matricule, 'photo_path', p.photo_path),
        'class', c.name, 'level', l.name, 'program', pr.name, 'year', ay.label, 'enrolled_on', en.enrolled_on, 'status', en.status)
      from student_records s join persons p on p.id = s.person_id
      left join lateral (select * from enrollments x where x.student_record_id = s.id order by (x.status = 'enrolled') desc, x.enrolled_on desc limit 1) en on true
      left join classes c on c.id = en.class_id left join levels l on l.id = c.level_id left join programs pr on pr.id = c.program_id left join academic_years ay on ay.id = en.academic_year_id where s.id = p_student);
    if v_snap ->> 'class' is null then perform app_private.fail('Cet élève n''a aucune inscription'); end if;
    if p_kind in ('certificat_scolarite', 'attestation_frequentation', 'carte_scolaire') and v_snap ->> 'status' <> 'enrolled' then perform app_private.fail('Cet élève n''est pas actuellement inscrit'); end if;
  else
    v_snap := v_snap || (select jsonb_build_object('person', jsonb_build_object('name', p.full_name, 'sex', p.sex, 'birth_date', p.birth_date, 'matricule', s.staff_number), 'job', s.job_title, 'hired_on', s.hired_on) from staff_records s join persons p on p.id = s.person_id where s.id = p_staff);
  end if;
  v_prefix := case p_kind when 'certificat_scolarite' then 'CS' when 'attestation_inscription' then 'AI' when 'attestation_frequentation' then 'AF' when 'attestation_reussite' then 'AR' when 'certificat_transfert' then 'CT' when 'carte_scolaire' then 'CE' when 'diplome' then 'DIP' when 'attestation_travail' then 'AT' else 'CP' end;
  if p_kind in ('carte_scolaire', 'carte_personnel') then
    update issued_documents set status = 'superseded' where kind = p_kind and status = 'issued' and student_record_id is not distinct from p_student and staff_id is not distinct from p_staff;
  end if;
  insert into issued_documents (establishment_id, kind, student_record_id, staff_id, number, snapshot, content_hash, signed_by, signed_name)
  values (v_est, p_kind, p_student, p_staff, v_prefix || '-' || y || '-' || lpad(app_private.next_number(v_est, 'doc_' || p_kind, y)::text, 5, '0'), v_snap, encode(sha256(convert_to(v_snap::text, 'UTF8')), 'hex'), auth.uid(), (select full_name from profiles where id = auth.uid()))
  returning id into v_id;
  update document_requests set status = 'issued', issued_document_id = v_id where student_record_id = p_student and kind = p_kind and status = 'requested';
  return v_id;
end $$;

create function public.revoke_document(p_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare d issued_documents;
begin
  select * into d from issued_documents where id = p_id for update;
  perform app_private.require(d.establishment_id, 'documents.issue');
  if char_length(coalesce(trim(p_reason), '')) < 5 then perform app_private.fail('Le motif est obligatoire'); end if;
  update issued_documents set status = 'revoked', revoke_reason = trim(p_reason) where id = d.id;
end $$;

-- Réponse publique minimale : ni notes, ni montants, ni coordonnées.
create function public.verify_document(p_token text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('type', 'bulletin', 'number', b.number, 'name', b.snapshot #>> '{student,name}', 'establishment', b.snapshot #>> '{establishment,name}', 'detail', (b.snapshot ->> 'term') || ' · ' || (b.snapshot ->> 'year'), 'issued_at', b.published_at,
      'status', case b.status when 'published' then 'valide' when 'superseded' then 'remplace' else 'revoque' end, 'version', b.version, 'is_demo', coalesce((b.snapshot #>> '{establishment,is_demo}')::boolean, false)) from report_cards b where b.verify_token = p_token
  union all
  select jsonb_build_object('type', d.kind, 'number', d.number, 'name', d.snapshot #>> '{person,name}', 'establishment', d.snapshot #>> '{establishment,name}', 'detail', d.snapshot ->> 'year', 'issued_at', d.issued_at,
      'status', case d.status when 'issued' then 'valide' when 'superseded' then 'remplace' else 'revoque' end, 'is_demo', coalesce((d.snapshot #>> '{establishment,is_demo}')::boolean, false)) from issued_documents d where d.verify_token = p_token
  union all
  select jsonb_build_object('type', 'recu', 'number', y.number, 'name', s.full_name, 'establishment', e.name, 'detail', null, 'issued_at', y.confirmed_at, 'status', case y.status when 'confirmed' then 'valide' else 'revoque' end, 'is_demo', e.is_demo)
  from payments y join student_records s on s.id = y.student_record_id join establishments e on e.id = y.establishment_id where y.verify_token = p_token and y.status in ('confirmed', 'reversed')
  limit 1;
$$;
