-- ═══════════════════════════════════════════════════════════════════════════
-- Sécurité : fonctions d'autorisation, triggers de protection, journal d'audit
-- et politiques RLS. Toute décision d'accès est prise ici, côté base.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Fonctions d'autorisation (SECURITY DEFINER pour éviter la récursion RLS)
create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.is_active from public.profiles p where p.id = auth.uid()), false);
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.role = 'admin' and p.is_active from public.profiles p where p.id = auth.uid()), false);
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select p.role in ('admin', 'teacher') and p.is_active from public.profiles p where p.id = auth.uid()), false);
$$;

create function public.can_manage_content() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select p.is_active and (p.role = 'admin' or (p.role = 'teacher' and p.can_manage_content))
    from public.profiles p where p.id = auth.uid()
  ), false);
$$;

create function public.is_teacher_of(p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.teacher_students ts
    join public.profiles t on t.id = ts.teacher_id
    where ts.teacher_id = auth.uid() and ts.student_id = p_student
      and t.role = 'teacher' and t.is_active
  );
$$;

-- Peut consulter les données de suivi d'un utilisateur : lui-même, son
-- enseignant attitré, ou un administrateur.
create function public.can_view_user(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user = auth.uid() or public.is_admin() or public.is_teacher_of(p_user);
$$;

create function public.lesson_is_visible(p_chapter uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.chapters c
    join public.modules m on m.id = c.module_id
    join public.formations f on f.id = m.formation_id
    where c.id = p_chapter and c.is_published and m.is_published and f.is_published
  );
$$;

-- ─── Journal d'audit ──────────────────────────────────────────────────────
create function public.write_audit(p_action text, p_entity text, p_entity_id text, p_details jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('app.skip_audit', true), '') = 'on' then
    return;
  end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (
    (select p.id from public.profiles p where p.id = auth.uid()),
    p_action, p_entity, p_entity_id, coalesce(p_details, '{}')
  );
end $$;

create function public.audit_content_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  perform public.write_audit(
    'content.' || lower(tg_op),
    tg_table_name,
    rec ->> 'id',
    jsonb_strip_nulls(jsonb_build_object('title', rec ->> 'title', 'prompt', left(rec ->> 'prompt', 120)))
  );
  return null;
end $$;

create trigger audit_formations after insert or update or delete on public.formations for each row execute function public.audit_content_change();
create trigger audit_modules after insert or update or delete on public.modules for each row execute function public.audit_content_change();
create trigger audit_chapters after insert or update or delete on public.chapters for each row execute function public.audit_content_change();
create trigger audit_lessons after insert or update or delete on public.lessons for each row execute function public.audit_content_change();
create trigger audit_assessments after insert or update or delete on public.assessments for each row execute function public.audit_content_change();
create trigger audit_questions after insert or update or delete on public.questions for each row execute function public.audit_content_change();
create trigger audit_resources after insert or update or delete on public.resources for each row execute function public.audit_content_change();

-- ─── Profils : création automatique et protection des champs sensibles ────
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120)
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.sync_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = coalesce(new.email, '') where id = new.id;
  end if;
  return new;
end $$;

create trigger on_auth_user_email_updated after update of email on auth.users
  for each row execute function public.sync_user_email();

-- Un utilisateur ne peut modifier que son nom. Rôle, statut et permission de
-- contenu ne changent que par un administrateur (ou le back-office SQL).
create function public.protect_profile() returns trigger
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

  -- Il doit toujours rester au moins un administrateur actif.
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

create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile();

create function public.audit_profile_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role
     or new.is_active is distinct from old.is_active
     or new.can_manage_content is distinct from old.can_manage_content then
    perform public.write_audit('user.update', 'profiles', new.id::text, jsonb_build_object(
      'email', new.email,
      'role', jsonb_build_object('from', old.role, 'to', new.role),
      'is_active', jsonb_build_object('from', old.is_active, 'to', new.is_active),
      'can_manage_content', jsonb_build_object('from', old.can_manage_content, 'to', new.can_manage_content)
    ));
  end if;
  return null;
end $$;

create trigger audit_profiles after update on public.profiles
  for each row execute function public.audit_profile_change();

create function public.audit_assignment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  rec public.teacher_students;
begin
  if tg_op = 'DELETE' then rec := old; else rec := new; end if;
  perform public.write_audit(
    case when tg_op = 'DELETE' then 'assignment.delete' else 'assignment.create' end,
    'teacher_students', rec.student_id::text,
    jsonb_build_object('teacher_id', rec.teacher_id, 'student_id', rec.student_id)
  );
  return null;
end $$;

create trigger audit_teacher_students after insert or delete on public.teacher_students
  for each row execute function public.audit_assignment();

-- ═══ RLS ══════════════════════════════════════════════════════════════════
alter table public.profiles enable row level security;
alter table public.teacher_students enable row level security;
alter table public.formations enable row level security;
alter table public.modules enable row level security;
alter table public.chapters enable row level security;
alter table public.lessons enable row level security;
alter table public.exercises enable row level security;
alter table public.exercise_solutions enable row level security;
alter table public.exercise_completions enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.assessments enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_questions enable row level security;
alter table public.attempt_answers enable row level security;
alter table public.certificates enable row level security;
alter table public.resources enable row level security;
alter table public.contact_messages enable row level security;
alter table public.audit_logs enable row level security;

-- Profils
create policy profiles_select on public.profiles for select to authenticated
  using (public.can_view_user(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_admin() and id <> auth.uid());

-- Affectations enseignant ↔ étudiant
create policy ts_select on public.teacher_students for select to authenticated
  using (public.is_admin() or teacher_id = auth.uid() or student_id = auth.uid());
create policy ts_insert on public.teacher_students for insert to authenticated
  with check (public.is_admin());
create policy ts_delete on public.teacher_students for delete to authenticated
  using (public.is_admin());

-- Contenus : lecture pour les comptes actifs, écriture selon la permission.
create policy formations_select on public.formations for select to authenticated
  using ((is_published and public.is_active_user()) or public.can_manage_content());
create policy modules_select on public.modules for select to authenticated
  using (public.can_manage_content() or (is_published and public.is_active_user() and exists (
    select 1 from public.formations f where f.id = formation_id and f.is_published)));
create policy chapters_select on public.chapters for select to authenticated
  using (public.can_manage_content() or (is_published and public.is_active_user() and exists (
    select 1 from public.modules m join public.formations f on f.id = m.formation_id
    where m.id = module_id and m.is_published and f.is_published)));
create policy lessons_select on public.lessons for select to authenticated
  using (public.can_manage_content() or (is_published and public.is_active_user() and public.lesson_is_visible(chapter_id)));
create policy exercises_select on public.exercises for select to authenticated
  using (public.can_manage_content() or (public.is_active_user() and exists (
    select 1 from public.lessons l where l.id = lesson_id and l.is_published and public.lesson_is_visible(l.chapter_id))));
create policy solutions_select on public.exercise_solutions for select to authenticated
  using (public.can_manage_content() or exists (
    select 1 from public.exercise_completions ec
    where ec.exercise_id = exercise_solutions.exercise_id and ec.user_id = auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['formations','modules','chapters','lessons','exercises','exercise_solutions','assessments','questions','question_options','resources']
  loop
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (public.can_manage_content())', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (public.can_manage_content()) with check (public.can_manage_content())', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (public.can_manage_content())', t);
  end loop;
end $$;

-- Exercices réalisés et progression : chacun écrit les siennes.
create policy completions_select on public.exercise_completions for select to authenticated
  using (public.can_view_user(user_id));
create policy completions_insert on public.exercise_completions for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user());
create policy completions_delete on public.exercise_completions for delete to authenticated
  using (user_id = auth.uid());

create policy progress_select on public.lesson_progress for select to authenticated
  using (public.can_view_user(user_id));
create policy progress_insert on public.lesson_progress for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user());
create policy progress_update on public.lesson_progress for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_active_user());

-- Évaluations : les métadonnées sont lisibles, JAMAIS les questions ni les
-- bonnes réponses (elles passent par les fonctions RPC plus bas).
create policy assessments_select on public.assessments for select to authenticated
  using (public.can_manage_content() or (is_published and public.is_active_user()));
create policy questions_select on public.questions for select to authenticated
  using (public.can_manage_content());
create policy options_select on public.question_options for select to authenticated
  using (public.can_manage_content());

-- Tentatives : lecture seule. Création, réponses et notation via RPC.
create policy attempts_select on public.attempts for select to authenticated
  using (public.can_view_user(user_id));
create policy attempts_delete on public.attempts for delete to authenticated
  using (public.is_admin());
create policy attempt_questions_select on public.attempt_questions for select to authenticated
  using (exists (select 1 from public.attempts a where a.id = attempt_id and public.can_view_user(a.user_id)));
create policy attempt_answers_select on public.attempt_answers for select to authenticated
  using (exists (select 1 from public.attempts a where a.id = attempt_id and public.can_view_user(a.user_id)));

create policy certificates_select on public.certificates for select to authenticated
  using (public.can_view_user(user_id));

create policy resources_select on public.resources for select to authenticated
  using (public.can_manage_content() or (is_published and public.is_active_user()));

-- Formulaire de contact : écriture publique, lecture réservée à l'admin.
create policy contact_insert on public.contact_messages for insert to anon, authenticated
  with check (handled = false);
create policy contact_select on public.contact_messages for select to authenticated
  using (public.is_admin());
create policy contact_update on public.contact_messages for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy contact_delete on public.contact_messages for delete to authenticated
  using (public.is_admin());

create policy audit_select on public.audit_logs for select to authenticated
  using (public.is_admin());

-- Aucune table n'est lisible anonymement (hors fonctions publiques dédiées).
revoke all on all tables in schema public from anon;
grant insert on public.contact_messages to anon;

-- ─── Stockage : bucket privé des ressources ───────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'resources', 'resources', false, 52428800,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/vnd.ms-powerpoint',
        'application/vnd.oasis.opendocument.text', 'text/plain']
)
on conflict (id) do nothing;

create policy resources_objects_select on storage.objects for select to authenticated
  using (bucket_id = 'resources' and (
    public.can_manage_content() or (public.is_active_user() and exists (
      select 1 from public.resources r where r.storage_path = name and r.is_published))));
create policy resources_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'resources' and public.can_manage_content());
create policy resources_objects_update on storage.objects for update to authenticated
  using (bucket_id = 'resources' and public.can_manage_content())
  with check (bucket_id = 'resources' and public.can_manage_content());
create policy resources_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'resources' and public.can_manage_content());
