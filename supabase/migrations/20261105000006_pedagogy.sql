-- ═══════════════════════════════════════════════════════════════════════════
-- Enrichissement pédagogique : permissions fines, activités, difficulté,
-- rattachement des questions, disponibilité des évaluations, droits des
-- ressources, visuels et photo de profil. Migration uniquement additive.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Visuels et profil ────────────────────────────────────────────────────
alter table public.profiles add column avatar_path text;
alter table public.formations add column cover_image text;
alter table public.modules add column cover_image text;

-- ─── Leçons : définitions, exemples, erreurs courantes ───────────────────
alter table public.lessons
  add column definitions jsonb not null default '[]'::jsonb check (jsonb_typeof(definitions) = 'array'),
  add column examples text,
  add column pitfalls text;

-- ─── Exercices : objectif et niveau ──────────────────────────────────────
alter table public.exercises
  add column objective text,
  add column difficulty public.difficulty_level not null default 'facile';

-- ─── Questions : difficulté, module et leçon associés ────────────────────
alter table public.questions
  add column difficulty public.difficulty_level not null default 'facile',
  add column module_id uuid references public.modules (id) on delete set null,
  add column lesson_id uuid references public.lessons (id) on delete set null;
create index questions_module_idx on public.questions (module_id);
create index questions_lesson_idx on public.questions (lesson_id);

update public.questions q
set module_id = a.module_id
from public.assessments a
where a.id = q.assessment_id and a.module_id is not null;

-- ─── Évaluations : portée, disponibilité, attestation ────────────────────
alter table public.assessments drop constraint assessments_check;
alter table public.assessments
  add column lesson_id uuid references public.lessons (id) on delete cascade,
  add column difficulty public.difficulty_level,
  add column shuffle_options boolean not null default false,
  add column opens_at timestamptz,
  add column closes_at timestamptz,
  add column grants_certificate boolean not null default false,
  add column requires_module_exams boolean not null default false,
  add constraint assessments_scope check (kind in ('final_exam', 'intermediate') or module_id is not null),
  add constraint assessments_lesson_scope check (kind <> 'lesson_check' or lesson_id is not null),
  add constraint assessments_window check (opens_at is null or closes_at is null or opens_at < closes_at);
create index assessments_lesson_idx on public.assessments (lesson_id);

update public.assessments set grants_certificate = true where kind = 'final_exam';

-- Modules concernés par une évaluation transversale (vide : tous).
create table public.assessment_modules (
  assessment_id uuid not null references public.assessments (id) on delete cascade,
  module_id uuid not null references public.modules (id) on delete cascade,
  primary key (assessment_id, module_id)
);
create index assessment_modules_module_idx on public.assessment_modules (module_id);

-- Ordre des propositions, propre à chaque tentative.
alter table public.attempt_questions add column option_order uuid[];

-- ─── Ressources : rattachement et droits d'accès ─────────────────────────
alter table public.resources
  add column module_id uuid references public.modules (id) on delete set null,
  add column lesson_id uuid references public.lessons (id) on delete set null,
  add column allow_download boolean not null default true,
  add column audience public.resource_audience not null default 'all';
create index resources_module_idx on public.resources (module_id);
create index resources_lesson_idx on public.resources (lesson_id);

-- ─── Permissions ─────────────────────────────────────────────────────────
create table public.permissions (
  code text primary key,
  label text not null,
  description text not null
);

insert into public.permissions (code, label, description) values
  ('content.manage', 'Gérer les cours', 'Créer et modifier les formations, modules, chapitres, leçons et exercices.'),
  ('assessments.manage', 'Gérer les évaluations', 'Créer et modifier les QCM, les examens et leurs questions.'),
  ('resources.manage', 'Gérer les ressources', 'Ajouter, remplacer et supprimer les documents de la bibliothèque.'),
  ('students.view_all', 'Voir tous les étudiants', 'Suivre tous les étudiants, et pas seulement ceux qui sont attribués.');

create table public.user_permissions (
  user_id uuid not null references public.profiles (id) on delete cascade,
  permission_code text not null references public.permissions (code) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, permission_code)
);
create index user_permissions_code_idx on public.user_permissions (permission_code);

insert into public.user_permissions (user_id, permission_code)
select p.id, c.code
from public.profiles p
cross join (values ('content.manage'), ('assessments.manage'), ('resources.manage')) as c (code)
where p.can_manage_content and p.role = 'teacher';

create function public.has_permission(p_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select p.is_active and (p.role = 'admin' or (p.role = 'teacher' and exists (
      select 1 from public.user_permissions up
      where up.user_id = p.id and up.permission_code = p_code)))
    from public.profiles p where p.id = auth.uid()
  ), false);
$$;

create or replace function public.can_manage_content() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_permission('content.manage');
$$;

create function public.can_manage_assessments() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_permission('assessments.manage');
$$;

create function public.can_manage_resources() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_permission('resources.manage');
$$;

create or replace function public.is_teacher_of(p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teacher_students ts
    join public.profiles t on t.id = ts.teacher_id
    where ts.teacher_id = auth.uid() and ts.student_id = p_student
      and t.role = 'teacher' and t.is_active
  ) or (public.has_permission('students.view_all') and exists (
    select 1 from public.profiles s where s.id = p_student and s.role = 'student'
  ));
$$;

-- Le rôle et le statut restent réservés à l'administrateur.
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.is_active is distinct from old.is_active
       or new.can_manage_content is distinct from old.can_manage_content
       or new.email is distinct from old.email
       or new.id is distinct from old.id then
      raise exception 'Modification non autorisée' using errcode = '42501';
    end if;
  end if;

  if old.role = 'admin' and old.is_active
     and (new.role <> 'admin' or not new.is_active)
     and not exists (
       select 1 from public.profiles p
       where p.role = 'admin' and p.is_active and p.id <> old.id
     ) then
    raise exception 'Impossible de retirer le dernier administrateur actif' using errcode = '42501';
  end if;
  return new;
end $$;

create or replace function public.audit_profile_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
    perform public.write_audit('user.update', 'profiles', new.id::text, jsonb_build_object(
      'email', new.email,
      'role', jsonb_build_object('from', old.role, 'to', new.role),
      'is_active', jsonb_build_object('from', old.is_active, 'to', new.is_active)
    ));
  end if;
  return null;
end $$;

-- La colonne can_manage_content n'est plus lue par l'application. Elle est conservée :
-- la supprimer serait irréversible, et les droits sont désormais dans user_permissions.
comment on column public.profiles.can_manage_content is 'Obsolète : remplacée par user_permissions.';

create function public.audit_permission_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  rec public.user_permissions;
begin
  if tg_op = 'DELETE' then rec := old; else rec := new; end if;
  perform public.write_audit(
    case when tg_op = 'DELETE' then 'permission.delete' else 'permission.create' end,
    'user_permissions', rec.user_id::text,
    jsonb_build_object('permission', rec.permission_code,
                       'email', (select p.email from public.profiles p where p.id = rec.user_id))
  );
  return null;
end $$;

create trigger audit_user_permissions after insert or delete on public.user_permissions
  for each row execute function public.audit_permission_change();

-- ─── Activités des étudiants ─────────────────────────────────────────────
create table public.activities (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in (
    'lesson.started', 'lesson.completed', 'exercise.completed', 'attempt.submitted', 'certificate.issued')),
  label text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index activities_user_idx on public.activities (user_id, created_at desc);
create index activities_recent_idx on public.activities (created_at desc);

create function public.track_lesson_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_title text;
  v_type text;
begin
  if tg_op = 'INSERT' then
    v_type := case when new.status = 'completed' then 'lesson.completed' else 'lesson.started' end;
  elsif new.status = 'completed' and old.status is distinct from 'completed' then
    v_type := 'lesson.completed';
  else
    return null;
  end if;
  select l.title into v_title from public.lessons l where l.id = new.lesson_id;
  insert into public.activities (user_id, type, label, details)
  values (new.user_id, v_type, coalesce(v_title, 'Leçon'), jsonb_build_object('lesson_id', new.lesson_id));
  return null;
end $$;

create trigger track_lesson_progress after insert or update of status on public.lesson_progress
  for each row execute function public.track_lesson_activity();

create function public.track_exercise_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activities (user_id, type, label, details)
  select new.user_id, 'exercise.completed', e.title, jsonb_build_object('exercise_id', e.id)
  from public.exercises e where e.id = new.exercise_id;
  return null;
end $$;

create trigger track_exercise_completion after insert on public.exercise_completions
  for each row execute function public.track_exercise_activity();

create function public.track_certificate_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.activities (user_id, type, label, details)
  select new.user_id, 'certificate.issued', f.title, jsonb_build_object('code', new.code, 'score', new.score)
  from public.formations f where f.id = new.formation_id;
  return null;
end $$;

create trigger track_certificate after insert on public.certificates
  for each row execute function public.track_certificate_activity();

-- ─── RLS ─────────────────────────────────────────────────────────────────
alter table public.permissions enable row level security;
alter table public.user_permissions enable row level security;
alter table public.assessment_modules enable row level security;
alter table public.activities enable row level security;

create policy permissions_select on public.permissions for select to authenticated
  using (true);

create policy user_permissions_select on public.user_permissions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy user_permissions_insert on public.user_permissions for insert to authenticated
  with check (public.is_admin());
create policy user_permissions_delete on public.user_permissions for delete to authenticated
  using (public.is_admin());

create policy activities_select on public.activities for select to authenticated
  using (public.can_view_user(user_id));

create policy assessment_modules_select on public.assessment_modules for select to authenticated
  using (public.is_active_user());
create policy assessment_modules_insert on public.assessment_modules for insert to authenticated
  with check (public.can_manage_assessments());
create policy assessment_modules_delete on public.assessment_modules for delete to authenticated
  using (public.can_manage_assessments());

-- Les évaluations dépendent désormais de leur propre permission.
drop policy assessments_select on public.assessments;
drop policy questions_select on public.questions;
drop policy options_select on public.question_options;
drop policy resources_select on public.resources;

create policy assessments_select on public.assessments for select to authenticated
  using (public.can_manage_assessments() or (is_published and public.is_active_user()));
create policy questions_select on public.questions for select to authenticated
  using (public.can_manage_assessments());
create policy options_select on public.question_options for select to authenticated
  using (public.can_manage_assessments());
create policy resources_select on public.resources for select to authenticated
  using (public.can_manage_resources()
         or (is_published and public.is_active_user() and (audience = 'all' or public.is_staff())));

do $$
declare t text;
begin
  foreach t in array array['assessments', 'questions', 'question_options'] loop
    execute format('drop policy %1$s_insert on public.%1$s', t);
    execute format('drop policy %1$s_update on public.%1$s', t);
    execute format('drop policy %1$s_delete on public.%1$s', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (public.can_manage_assessments())', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (public.can_manage_assessments()) with check (public.can_manage_assessments())', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (public.can_manage_assessments())', t);
  end loop;

  execute 'drop policy resources_insert on public.resources';
  execute 'drop policy resources_update on public.resources';
  execute 'drop policy resources_delete on public.resources';
  execute 'create policy resources_insert on public.resources for insert to authenticated with check (public.can_manage_resources())';
  execute 'create policy resources_update on public.resources for update to authenticated using (public.can_manage_resources()) with check (public.can_manage_resources())';
  execute 'create policy resources_delete on public.resources for delete to authenticated using (public.can_manage_resources())';
end $$;

-- ─── Stockage ────────────────────────────────────────────────────────────
drop policy resources_objects_select on storage.objects;
drop policy resources_objects_insert on storage.objects;
drop policy resources_objects_update on storage.objects;
drop policy resources_objects_delete on storage.objects;

create policy resources_objects_select on storage.objects for select to authenticated
  using (bucket_id = 'resources' and (
    public.can_manage_resources() or (public.is_active_user() and exists (
      select 1 from public.resources r
      where r.storage_path = name and r.is_published and (r.audience = 'all' or public.is_staff())))));
create policy resources_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'resources' and public.can_manage_resources());
create policy resources_objects_update on storage.objects for update to authenticated
  using (bucket_id = 'resources' and public.can_manage_resources())
  with check (bucket_id = 'resources' and public.can_manage_resources());
create policy resources_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'resources' and public.can_manage_resources());

-- Photos de profil : privées, déposées dans un dossier au nom de l'utilisateur.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy avatars_select on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_staff()));
create policy avatars_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Images insérées dans les leçons : lisibles par adresse, sans données personnelles.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lesson-media', 'lesson-media', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy lesson_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'lesson-media' and public.can_manage_content());
create policy lesson_media_update on storage.objects for update to authenticated
  using (bucket_id = 'lesson-media' and public.can_manage_content())
  with check (bucket_id = 'lesson-media' and public.can_manage_content());
create policy lesson_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'lesson-media' and public.can_manage_content());

-- ─── Droits d'exécution ──────────────────────────────────────────────────
revoke execute on function public.has_permission(text) from public, anon;
revoke execute on function public.can_manage_assessments() from public, anon;
revoke execute on function public.can_manage_resources() from public, anon;
grant execute on function public.has_permission(text) to authenticated;
grant execute on function public.can_manage_assessments() to authenticated;
grant execute on function public.can_manage_resources() to authenticated;

revoke execute on function public.audit_permission_change() from public, anon, authenticated;
revoke execute on function public.track_lesson_activity() from public, anon, authenticated;
revoke execute on function public.track_exercise_activity() from public, anon, authenticated;
revoke execute on function public.track_certificate_activity() from public, anon, authenticated;
