-- ═══════════════════════════════════════════════════════════════════════════
-- Plateforme « Initiation à l'informatique » — schéma principal
-- Hiérarchie pédagogique : FORMATION → MODULE → CHAPITRE → LEÇON
-- Rôles : admin, teacher (enseignant), student (étudiant)
-- ═══════════════════════════════════════════════════════════════════════════

-- gen_random_uuid() est natif depuis PostgreSQL 13 : aucune extension requise.

-- ─── Types ────────────────────────────────────────────────────────────────
create type public.user_role as enum ('admin', 'teacher', 'student');
create type public.question_type as enum ('single', 'multiple', 'true_false');
create type public.assessment_kind as enum ('quiz', 'module_exam', 'final_exam');
create type public.attempt_status as enum ('in_progress', 'submitted');
create type public.progress_status as enum ('in_progress', 'completed');
create type public.resource_kind as enum ('pdf', 'document', 'image', 'video', 'link', 'other');
create type public.exercise_kind as enum ('comprehension', 'manipulation');

-- ─── Utilitaire updated_at ────────────────────────────────────────────────
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ─── Utilisateurs ─────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '' check (char_length(full_name) <= 120),
  role public.user_role not null default 'student',
  is_active boolean not null default true,
  can_manage_content boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.teacher_students (
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (teacher_id, student_id),
  check (teacher_id <> student_id)
);
create index teacher_students_student_idx on public.teacher_students (student_id);

-- ─── Contenus pédagogiques ────────────────────────────────────────────────
create table public.formations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 2 and 200),
  subtitle text,
  description text,
  level text,
  estimated_hours numeric(5, 1),
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  formation_id uuid not null references public.formations (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 2 and 200),
  description text,
  objectives text[] not null default '{}',
  illustration text,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (formation_id, slug)
);
create index modules_formation_idx on public.modules (formation_id, position);

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 2 and 200),
  description text,
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, slug)
);
create index chapters_module_idx on public.chapters (module_id, position);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 2 and 200),
  summary text,
  objectives text[] not null default '{}',
  body text not null default '',
  recap text,
  source_pages text,
  duration_minutes integer not null default 10 check (duration_minutes > 0),
  position integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lessons_chapter_idx on public.lessons (chapter_id, position);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  ref text unique,
  kind public.exercise_kind not null default 'manipulation',
  title text not null,
  instructions text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index exercises_lesson_idx on public.exercises (lesson_id, position);

-- La correction est isolée : un étudiant ne la lit qu'après avoir déclaré
-- l'exercice réalisé (voir la politique RLS plus bas).
create table public.exercise_solutions (
  exercise_id uuid primary key references public.exercises (id) on delete cascade,
  correction text not null
);

create table public.exercise_completions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

create table public.lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  status public.progress_status not null default 'in_progress',
  scroll_ratio real not null default 0 check (scroll_ratio between 0 and 1),
  time_spent_seconds integer not null default 0 check (time_spent_seconds between 0 and 86400),
  first_viewed_at timestamptz not null default now(),
  last_viewed_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, lesson_id)
);
create index lesson_progress_recent_idx on public.lesson_progress (user_id, last_viewed_at desc);
create index lesson_progress_lesson_idx on public.lesson_progress (lesson_id);

-- ─── Évaluations ──────────────────────────────────────────────────────────
create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  formation_id uuid not null references public.formations (id) on delete cascade,
  module_id uuid references public.modules (id) on delete cascade,
  ref text unique,
  kind public.assessment_kind not null,
  title text not null check (char_length(title) between 2 and 200),
  description text,
  instructions text,
  duration_minutes integer check (duration_minutes is null or duration_minutes between 1 and 600),
  pass_score integer not null default 70 check (pass_score between 0 and 100),
  max_attempts integer check (max_attempts is null or max_attempts between 1 and 100),
  question_count integer check (question_count is null or question_count > 0),
  shuffle_questions boolean not null default true,
  show_corrections boolean not null default true,
  is_published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind = 'final_exam' or module_id is not null)
);
create index assessments_formation_idx on public.assessments (formation_id, position);
create index assessments_module_idx on public.assessments (module_id);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  ref text unique,
  type public.question_type not null default 'single',
  prompt text not null check (char_length(prompt) between 3 and 2000),
  illustration text,
  explanation text,
  points numeric(5, 2) not null default 1 check (points > 0),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_assessment_idx on public.questions (assessment_id, position);

create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  ref text unique,
  label text not null check (char_length(label) between 1 and 500),
  is_correct boolean not null default false,
  position integer not null default 0
);
create index question_options_question_idx on public.question_options (question_id, position);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  status public.attempt_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  submitted_at timestamptz,
  points_earned numeric(7, 2),
  points_total numeric(7, 2),
  score numeric(5, 2) check (score is null or score between 0 and 100),
  passed boolean
);
create index attempts_user_idx on public.attempts (user_id, assessment_id, started_at desc);
create index attempts_assessment_idx on public.attempts (assessment_id);
create unique index attempts_one_in_progress
  on public.attempts (user_id, assessment_id) where status = 'in_progress';

create table public.attempt_questions (
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  position integer not null,
  primary key (attempt_id, question_id)
);

create table public.attempt_answers (
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  selected_option_ids uuid[] not null default '{}',
  is_correct boolean,
  points_earned numeric(5, 2),
  answered_at timestamptz not null default now(),
  primary key (attempt_id, question_id)
);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  formation_id uuid not null references public.formations (id) on delete cascade,
  attempt_id uuid references public.attempts (id) on delete set null,
  code text not null unique,
  score numeric(5, 2) not null,
  issued_at timestamptz not null default now(),
  unique (user_id, formation_id)
);

-- ─── Ressources, contact, journal ─────────────────────────────────────────
create table public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 200),
  description text,
  kind public.resource_kind not null default 'document',
  storage_path text unique,
  external_url text check (external_url is null or external_url ~ '^https://'),
  file_size bigint,
  mime_type text,
  is_official_support boolean not null default false,
  is_published boolean not null default true,
  position integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (storage_path is not null or external_url is not null)
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject text not null check (char_length(subject) between 2 and 200),
  message text not null check (char_length(message) between 10 and 5000),
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

-- updated_at
create trigger formations_updated_at before update on public.formations for each row execute function public.set_updated_at();
create trigger modules_updated_at before update on public.modules for each row execute function public.set_updated_at();
create trigger chapters_updated_at before update on public.chapters for each row execute function public.set_updated_at();
create trigger lessons_updated_at before update on public.lessons for each row execute function public.set_updated_at();
create trigger exercises_updated_at before update on public.exercises for each row execute function public.set_updated_at();
create trigger assessments_updated_at before update on public.assessments for each row execute function public.set_updated_at();
create trigger questions_updated_at before update on public.questions for each row execute function public.set_updated_at();
create trigger resources_updated_at before update on public.resources for each row execute function public.set_updated_at();
