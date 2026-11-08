-- ═══════════════════════════════════════════════════════════════════════════
-- Durcissement et performances, après contrôle de la base en production.
-- ═══════════════════════════════════════════════════════════════════════════

-- Index sur les clés étrangères (suppressions en cascade, jointures).
create index if not exists exercise_completions_exercise_idx on public.exercise_completions (exercise_id);
create index if not exists attempt_answers_question_idx on public.attempt_answers (question_id);
create index if not exists attempt_questions_question_idx on public.attempt_questions (question_id);
create index if not exists certificates_formation_idx on public.certificates (formation_id);
create index if not exists certificates_attempt_idx on public.certificates (attempt_id);
create index if not exists resources_created_by_idx on public.resources (created_by);
create index if not exists audit_logs_actor_idx on public.audit_logs (actor_id);

-- Les fonctions d'autorisation ne servent qu'aux comptes connectés.
revoke execute on function public.is_active_user() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.can_manage_content() from public, anon;
revoke execute on function public.is_teacher_of(uuid) from public, anon;
revoke execute on function public.can_view_user(uuid) from public, anon;
revoke execute on function public.lesson_is_visible(uuid) from public, anon;

grant execute on function public.is_active_user() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.can_manage_content() to authenticated;
grant execute on function public.is_teacher_of(uuid) to authenticated;
grant execute on function public.can_view_user(uuid) to authenticated;
grant execute on function public.lesson_is_visible(uuid) to authenticated;

-- (select auth.uid()) est évalué une fois par requête, et non une fois par ligne.
drop policy profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

drop policy profiles_delete on public.profiles;
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_admin() and id <> (select auth.uid()));

drop policy ts_select on public.teacher_students;
create policy ts_select on public.teacher_students for select to authenticated
  using (public.is_admin() or teacher_id = (select auth.uid()) or student_id = (select auth.uid()));

drop policy solutions_select on public.exercise_solutions;
create policy solutions_select on public.exercise_solutions for select to authenticated
  using (public.can_manage_content() or exists (
    select 1 from public.exercise_completions ec
    where ec.exercise_id = exercise_solutions.exercise_id and ec.user_id = (select auth.uid())));

drop policy completions_insert on public.exercise_completions;
create policy completions_insert on public.exercise_completions for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active_user());

drop policy completions_delete on public.exercise_completions;
create policy completions_delete on public.exercise_completions for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy progress_insert on public.lesson_progress;
create policy progress_insert on public.lesson_progress for insert to authenticated
  with check (user_id = (select auth.uid()) and public.is_active_user());

drop policy progress_update on public.lesson_progress;
create policy progress_update on public.lesson_progress for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.is_active_user());
