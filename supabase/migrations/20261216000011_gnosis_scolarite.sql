-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — scolarité : structure, personnel, admissions, élèves, présences,
-- notes, conseils, emplois du temps.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Structure ────────────────────────────────────────────────────────────
create table public.campuses (
  like app_private.base including all,
  name text not null, address text, phone text, is_main boolean not null default false
);

create table public.academic_years (
  like app_private.base including all,
  label text not null check (label ~ '^[0-9]{4}-[0-9]{4}$'),
  starts_on date not null, ends_on date not null check (ends_on > starts_on),
  status text not null default 'planned' check (status in ('planned', 'current', 'closed')),
  unique (establishment_id, label)
);
create unique index academic_years_current_idx on public.academic_years (establishment_id) where status = 'current';

create table public.cycles (
  like app_private.base including all,
  name text not null,
  kind text not null check (kind in ('preschool', 'primary', 'lower_secondary', 'upper_secondary', 'higher', 'vocational')),
  position smallint not null default 0
);

create table public.levels (
  like app_private.base including all,
  cycle_id uuid not null references public.cycles (id), name text not null, position smallint not null default 0,
  unique (establishment_id, name)
);

create table public.terms (
  like app_private.base including all,
  academic_year_id uuid not null references public.academic_years (id),
  cycle_id uuid references public.cycles (id),
  name text not null,
  kind text not null default 'trimester' check (kind in ('trimester', 'semester', 'session')),
  starts_on date not null, ends_on date not null check (ends_on > starts_on),
  position smallint not null default 1,
  unique (academic_year_id, cycle_id, position)
);

create function app_private.check_term() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare y academic_years;
begin
  select * into y from academic_years where id = new.academic_year_id;
  if new.starts_on < y.starts_on or new.ends_on > y.ends_on then
    raise exception 'La période doit tenir dans l''année scolaire' using errcode = 'P0001';
  end if;
  if exists (select 1 from terms t where t.academic_year_id = new.academic_year_id and t.id <> new.id and t.archived_at is null
      and t.cycle_id is not distinct from new.cycle_id and daterange(t.starts_on, t.ends_on, '[]') && daterange(new.starts_on, new.ends_on, '[]')) then
    raise exception 'Cette période en chevauche une autre' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger c_periode before insert or update on public.terms for each row execute function app_private.check_term();

create table public.departments (
  like app_private.base including all,
  name text not null, code text, parent_id uuid references public.departments (id)
);

create table public.grading_schemes (
  like app_private.base including all,
  code text not null, name text not null,
  scale_max numeric(5, 2) not null default 20 check (scale_max > 0),
  step numeric(4, 2) not null default 0.25 check (step > 0),
  pass_mark numeric(5, 2) not null default 10,
  missing_exam_policy text not null default 'zero' check (missing_exam_policy in ('zero', 'exclude')),
  retake_policy text not null default 'best' check (retake_policy in ('replace', 'best', 'cap')),
  rank_mode text not null default 'competition' check (rank_mode in ('competition', 'dense')),
  mentions jsonb not null default '[{"min":0,"label":"Insuffisant"},{"min":10,"label":"Passable"},{"min":12,"label":"Assez bien"},{"min":14,"label":"Bien"},{"min":16,"label":"Très bien"}]',
  unique (establishment_id, code)
);

create table public.programs (
  like app_private.base including all,
  department_id uuid references public.departments (id),
  cycle_id uuid not null references public.cycles (id),
  grading_scheme_id uuid not null references public.grading_schemes (id),
  code text not null, name text not null, credential text,
  unique (establishment_id, code)
);

create table public.rooms (
  like app_private.base including all,
  campus_id uuid references public.campuses (id),
  building text, name text not null,
  kind text not null default 'classroom' check (kind in ('classroom', 'lab', 'computer', 'gym', 'library', 'other')),
  capacity integer check (capacity > 0),
  unique (establishment_id, name)
);

create table public.subjects (
  like app_private.base including all,
  name text not null, code text not null, color text not null default 'vert' check (color in ('vert', 'safran', 'indigo', 'garance')),
  unique (establishment_id, code)
);

-- ─── Personnel (dossier administratif) ────────────────────────────────────
create table public.staff_records (
  like app_private.base including all,
  person_id uuid not null references public.persons (id),
  full_name text not null default '',
  staff_number text not null,
  job_title text not null,
  department_id uuid references public.departments (id),
  is_teacher boolean not null default false,
  hired_on date,
  weekly_hours_due numeric(4, 1) check (weekly_hours_due >= 0),
  status text not null default 'active' check (status in ('active', 'on_leave', 'suspended', 'left')),
  unique (establishment_id, staff_number), unique (establishment_id, person_id)
);

create table public.classes (
  like app_private.base including all,
  academic_year_id uuid not null references public.academic_years (id),
  program_id uuid not null references public.programs (id),
  level_id uuid not null references public.levels (id),
  campus_id uuid references public.campuses (id),
  room_id uuid references public.rooms (id),
  homeroom_teacher_id uuid references public.staff_records (id),
  name text not null, capacity integer not null default 50 check (capacity between 1 and 500),
  unique (academic_year_id, name)
);

create table public.program_subjects (
  like app_private.base including all,
  program_id uuid not null references public.programs (id),
  level_id uuid references public.levels (id),
  subject_id uuid not null references public.subjects (id),
  coefficient numeric(4, 2) not null default 1 check (coefficient > 0),
  weekly_hours numeric(4, 1) not null default 2 check (weekly_hours >= 0),
  eliminatory_below numeric(5, 2),
  teaching_unit text, credits numeric(4, 1),
  unique nulls not distinct (program_id, level_id, subject_id)
);

create table public.teaching_assignments (
  like app_private.base including all,
  class_id uuid not null references public.classes (id),
  subject_id uuid not null references public.subjects (id),
  teacher_id uuid not null references public.staff_records (id),
  weekly_hours numeric(4, 1) not null default 2 check (weekly_hours > 0),
  unique (class_id, subject_id, teacher_id)
);

-- ─── Admissions ───────────────────────────────────────────────────────────
create table public.admission_campaigns (
  like app_private.base including all,
  academic_year_id uuid not null references public.academic_years (id),
  program_id uuid not null references public.programs (id),
  level_id uuid not null references public.levels (id),
  name text not null,
  kind text not null default 'admission' check (kind in ('admission', 'reenrollment')),
  opens_on date not null, closes_on date not null check (closes_on >= opens_on),
  seats integer check (seats > 0),
  application_fee bigint not null default 0 check (application_fee >= 0),
  required_documents text[] not null default '{Acte de naissance,Dernier bulletin,Photo d''identité}',
  instructions text,
  status text not null default 'open' check (status in ('draft', 'open', 'closed'))
);

create table public.applications (
  like app_private.base including all,
  campaign_id uuid not null references public.admission_campaigns (id),
  number text not null,
  tracking_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  person_id uuid references public.persons (id),
  family_name text not null check (char_length(family_name) between 1 and 80),
  given_names text not null check (char_length(given_names) between 1 and 120),
  sex text check (sex in ('F', 'M')),
  birth_date date not null, birth_place text, nationality text,
  previous_school text,
  guardian_name text not null, guardian_relationship text not null default 'guardian' check (guardian_relationship in ('mother', 'father', 'guardian', 'other')),
  guardian_phone text not null, guardian_email text,
  status text not null default 'submitted' check (status in ('draft', 'submitted', 'incomplete', 'in_review', 'waitlisted', 'accepted', 'rejected', 'cancelled', 'enrolled')),
  fee_paid boolean not null default false,
  entrance_score numeric(5, 2), interview_on date, interview_notes text,
  submitted_at timestamptz default now(), decision_at timestamptz, decision_by uuid, motive text,
  unique (establishment_id, number)
);
create index applications_status_idx on public.applications (establishment_id, status);

create table public.application_documents (
  like app_private.base including all,
  application_id uuid not null references public.applications (id),
  label text not null, required boolean not null default true, file_path text,
  status text not null default 'missing' check (status in ('missing', 'received', 'accepted', 'rejected')),
  unique (application_id, label)
);

create table public.application_events (
  like app_private.base including all,
  application_id uuid not null references public.applications (id),
  from_status text, to_status text not null, motive text
);

-- ─── Élèves ───────────────────────────────────────────────────────────────
create table public.student_records (
  like app_private.base including all,
  person_id uuid not null references public.persons (id),
  full_name text not null default '',
  matricule text not null,
  admitted_on date not null default current_date,
  previous_school text,
  status text not null default 'active' check (status in ('active', 'alumni', 'left')),
  unique (establishment_id, matricule), unique (establishment_id, person_id)
);
create index student_records_name_idx on public.student_records (establishment_id, full_name);

-- Nom recopié depuis la personne : toujours recalculable, jamais saisi.
create function app_private.copy_person_name() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  select full_name into new.full_name from persons where id = new.person_id;
  return new;
end $$;
create trigger c_nom before insert or update on public.student_records for each row execute function app_private.copy_person_name();
create trigger c_nom before insert or update on public.staff_records for each row execute function app_private.copy_person_name();
create function app_private.spread_person_name() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.full_name is distinct from old.full_name then
    update student_records set updated_at = now() where person_id = new.id;
    update staff_records set updated_at = now() where person_id = new.id;
  end if;
  return null;
end $$;
create trigger y_nom after update on public.persons for each row execute function app_private.spread_person_name();

create table public.guardian_links (
  like app_private.base including all,
  guardian_person_id uuid not null references public.persons (id),
  student_record_id uuid not null references public.student_records (id),
  relationship text not null default 'guardian' check (relationship in ('mother', 'father', 'guardian', 'other')),
  is_primary boolean not null default false, is_payer boolean not null default true,
  can_pickup boolean not null default true, can_justify boolean not null default true,
  unique (guardian_person_id, student_record_id)
);
create unique index guardian_links_primary_idx on public.guardian_links (student_record_id) where is_primary;

create table public.emergency_contacts (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  name text not null, phone text not null, relationship text,
  can_pickup boolean not null default false, priority smallint not null default 1
);

create table public.enrollments (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  class_id uuid not null references public.classes (id),
  academic_year_id uuid not null references public.academic_years (id),
  status text not null default 'enrolled' check (status in ('pre_enrolled', 'enrolled', 'suspended', 'transferred', 'withdrawn', 'excluded', 'completed')),
  enrolled_on date not null default current_date, left_on date
);
create unique index enrollments_active_idx on public.enrollments (student_record_id, academic_year_id) where status in ('pre_enrolled', 'enrolled', 'suspended');

create table public.enrollment_events (
  like app_private.base including all,
  enrollment_id uuid not null references public.enrollments (id),
  kind text not null check (kind in ('enrolled', 'class_change', 'promoted', 'repeated', 'oriented', 'withdrawn', 'transferred_in', 'transferred_out', 'suspended', 'reinstated', 'excluded', 'completed')),
  happened_on date not null default current_date, motive text,
  target_class_id uuid references public.classes (id), other_establishment text
);

create table public.student_needs (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  title text not null, notes text, visible_to_teachers boolean not null default true
);

create table public.student_files (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  label text not null, category text not null default 'administratif' check (category in ('identite', 'administratif', 'scolaire', 'autorisation', 'autre')),
  file_path text not null
);

-- ─── Pédagogie ────────────────────────────────────────────────────────────
create table public.syllabus_units (
  like app_private.base including all,
  program_id uuid not null references public.programs (id),
  level_id uuid references public.levels (id),
  subject_id uuid not null references public.subjects (id),
  position smallint not null default 1,
  title text not null,
  kind text not null default 'lesson' check (kind in ('unit', 'lesson', 'practical', 'project')),
  objectives text, competencies text, planned_hours numeric(5, 1) not null default 2 check (planned_hours > 0)
);

create table public.lesson_logs (
  like app_private.base including all,
  class_id uuid not null references public.classes (id),
  subject_id uuid not null references public.subjects (id),
  syllabus_unit_id uuid references public.syllabus_units (id),
  on_date date not null default current_date,
  title text not null, content text, hours numeric(4, 1) not null default 1 check (hours > 0),
  homework text, homework_due_on date, resource_url text check (resource_url ~ '^https://'),
  meeting_url text check (meeting_url ~ '^https://')
);

-- ─── Présences ────────────────────────────────────────────────────────────
create table public.attendance_sheets (
  like app_private.base including all,
  class_id uuid not null references public.classes (id),
  subject_id uuid references public.subjects (id),
  on_date date not null default current_date, period_label text not null default 'Matin',
  taken_by uuid, status text not null default 'open' check (status in ('open', 'closed')), closed_at timestamptz,
  unique (class_id, on_date, period_label)
);

create table public.attendance_entries (
  like app_private.base including all,
  sheet_id uuid not null references public.attendance_sheets (id),
  student_record_id uuid not null references public.student_records (id),
  mark text check (mark in ('present', 'late', 'absent')),
  late_minutes smallint check (late_minutes between 1 and 240),
  excused boolean not null default false,
  source text not null default 'appel' check (source in ('appel', 'qr', 'rfid', 'biometrie', 'correction')),
  unique (sheet_id, student_record_id)
);
create index attendance_entries_absent_idx on public.attendance_entries (establishment_id, student_record_id) where mark in ('absent', 'late');

create table public.absence_justifications (
  like app_private.base including all,
  entry_id uuid not null references public.attendance_entries (id),
  student_record_id uuid not null references public.student_records (id),
  reason text not null check (char_length(reason) between 3 and 1000), file_path text,
  status text not null default 'submitted' check (status in ('submitted', 'accepted', 'rejected')),
  reviewed_by uuid, reviewed_at timestamptz, review_note text
);

-- ─── Carnet de notes ──────────────────────────────────────────────────────
create table public.grade_items (
  like app_private.base including all,
  class_id uuid not null references public.classes (id),
  subject_id uuid not null references public.subjects (id),
  term_id uuid not null references public.terms (id),
  title text not null,
  kind text not null default 'quiz' check (kind in ('quiz', 'homework', 'exam', 'mock', 'resit')),
  weight numeric(4, 2) not null default 1 check (weight > 0),
  held_on date not null default current_date,
  room_id uuid references public.rooms (id),
  status text not null default 'open' check (status in ('open', 'closed', 'validated'))
);
create index grade_items_lookup_idx on public.grade_items (class_id, term_id, subject_id);

create table public.grade_entries (
  like app_private.base including all,
  grade_item_id uuid not null references public.grade_items (id),
  student_record_id uuid not null references public.student_records (id),
  raw_value numeric(5, 2) check (raw_value >= 0),
  code text check (code in ('ABS', 'EJ', 'DISP', 'NR')),
  comment text,
  check (raw_value is null or code is null),
  unique (grade_item_id, student_record_id)
);

create table public.grade_revisions (
  like app_private.base including all,
  entry_id uuid not null references public.grade_entries (id),
  previous text, next text, reason text not null check (char_length(reason) >= 5)
);

create table public.subject_remarks (
  like app_private.base including all,
  class_id uuid not null references public.classes (id),
  term_id uuid not null references public.terms (id),
  subject_id uuid references public.subjects (id),
  student_record_id uuid not null references public.student_records (id),
  remark text not null check (char_length(remark) <= 400),
  unique nulls not distinct (term_id, subject_id, student_record_id)
);

create table public.report_cards (
  like app_private.base including all,
  enrollment_id uuid not null references public.enrollments (id),
  student_record_id uuid not null references public.student_records (id),
  class_id uuid not null references public.classes (id),
  term_id uuid not null references public.terms (id),
  number text not null,
  version smallint not null default 1,
  status text not null default 'published' check (status in ('published', 'superseded', 'void')),
  general_average numeric(5, 2), rank integer, class_size integer, mention text,
  snapshot jsonb not null, content_hash text not null,
  verify_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  published_at timestamptz not null default now(), published_by uuid, void_reason text,
  unique (enrollment_id, term_id, version), unique (establishment_id, number)
);
create unique index report_cards_current_idx on public.report_cards (enrollment_id, term_id) where status = 'published';

create table public.class_councils (
  like app_private.base including all,
  class_id uuid not null references public.classes (id),
  term_id uuid not null references public.terms (id),
  held_on date not null default current_date, chair text, minutes text,
  unique (class_id, term_id)
);

create table public.council_decisions (
  like app_private.base including all,
  council_id uuid not null references public.class_councils (id),
  student_record_id uuid not null references public.student_records (id),
  decision text not null default 'pending' check (decision in ('pending', 'promote', 'repeat', 'orient', 'exclude')),
  distinction text check (distinction in ('felicitations', 'encouragements', 'tableau_honneur', 'avertissement', 'blame')),
  note text, unique (council_id, student_record_id)
);

-- ─── Emplois du temps ─────────────────────────────────────────────────────
create table public.bell_slots (
  like app_private.base including all,
  label text not null, starts_at time not null, ends_at time not null check (ends_at > starts_at),
  position smallint not null, is_break boolean not null default false,
  unique (establishment_id, position)
);

-- Les trois contraintes d'unicité SONT la détection de conflits : deux cours
-- au même moment pour une classe, un enseignant ou une salle sont impossibles.
create table public.timetable_entries (
  like app_private.base including all,
  academic_year_id uuid not null references public.academic_years (id),
  class_id uuid not null references public.classes (id),
  subject_id uuid not null references public.subjects (id),
  teacher_id uuid not null references public.staff_records (id),
  room_id uuid references public.rooms (id),
  weekday smallint not null check (weekday between 1 and 6),
  slot_id uuid not null references public.bell_slots (id),
  constraint conflit_classe unique (academic_year_id, class_id, weekday, slot_id),
  constraint conflit_enseignant unique (academic_year_id, teacher_id, weekday, slot_id),
  constraint conflit_salle unique (academic_year_id, room_id, weekday, slot_id)
);

create table public.teacher_unavailabilities (
  like app_private.base including all,
  teacher_id uuid not null references public.staff_records (id),
  weekday smallint not null check (weekday between 1 and 6),
  slot_id uuid not null references public.bell_slots (id), reason text,
  unique (teacher_id, weekday, slot_id)
);

create table public.substitutions (
  like app_private.base including all,
  timetable_entry_id uuid not null references public.timetable_entries (id),
  on_date date not null,
  kind text not null default 'replaced' check (kind in ('replaced', 'cancelled', 'moved')),
  substitute_id uuid references public.staff_records (id), room_id uuid references public.rooms (id), reason text,
  unique (timetable_entry_id, on_date)
);

create table public.room_bookings (
  like app_private.base including all,
  room_id uuid not null references public.rooms (id),
  title text not null, starts_at timestamptz not null, ends_at timestamptz not null check (ends_at > starts_at),
  equipment text, booked_by text,
  status text not null default 'confirmed' check (status in ('requested', 'confirmed', 'cancelled'))
);
create function app_private.check_booking() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status = 'confirmed' and exists (select 1 from room_bookings b where b.room_id = new.room_id and b.id <> new.id and b.status = 'confirmed'
      and tstzrange(b.starts_at, b.ends_at) && tstzrange(new.starts_at, new.ends_at)) then
    raise exception 'La salle est déjà réservée sur ce créneau' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger c_reservation before insert or update on public.room_bookings for each row execute function app_private.check_booking();

create table public.calendar_days (
  like app_private.base including all,
  title text not null, kind text not null default 'holiday' check (kind in ('holiday', 'vacation', 'exam', 'meeting', 'event')),
  starts_on date not null, ends_on date not null check (ends_on >= starts_on), details text
);
