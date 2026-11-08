-- ═══════════════════════════════════════════════════════════════════════════
-- Fonctions métier, version enrichie : disponibilité, tirage équilibré entre
-- modules, propositions mélangées, attestation configurable, notions à revoir,
-- suivi des difficultés et statistiques complètes.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Programme public ────────────────────────────────────────────────────
drop function public.get_public_program(text);

create function public.get_public_program(p_slug text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', f.id, 'slug', f.slug, 'title', f.title, 'subtitle', f.subtitle,
    'description', f.description, 'level', f.level, 'estimated_hours', f.estimated_hours,
    'cover_image', f.cover_image,
    'modules', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', m.slug, 'title', m.title, 'description', m.description,
        'objectives', m.objectives, 'illustration', m.illustration, 'cover_image', m.cover_image,
        'position', m.position,
        'chapters', coalesce((
          select jsonb_agg(jsonb_build_object(
            'title', c.title,
            'lessons', coalesce((
              select jsonb_agg(jsonb_build_object('title', l.title, 'duration_minutes', l.duration_minutes) order by l.position)
              from public.lessons l where l.chapter_id = c.id and l.is_published), '[]'::jsonb)
          ) order by c.position)
          from public.chapters c where c.module_id = m.id and c.is_published), '[]'::jsonb)
      ) order by m.position)
      from public.modules m where m.formation_id = f.id and m.is_published), '[]'::jsonb),
    'assessment_count', (select count(*) from public.assessments a
                         where a.formation_id = f.id and a.is_published and a.kind <> 'lesson_check'),
    'exercise_count', (select count(*) from public.exercises e
                       join public.lessons l on l.id = e.lesson_id
                       join public.chapters c on c.id = l.chapter_id
                       join public.modules m on m.id = c.module_id
                       where m.formation_id = f.id and l.is_published),
    'question_count', (select count(*) from public.questions q
                       join public.assessments a on a.id = q.assessment_id
                       where a.formation_id = f.id and a.kind in ('quiz', 'module_exam', 'lesson_check'))
  )
  from public.formations f
  where f.is_published and (p_slug is null or f.slug = p_slug)
  order by f.position, f.created_at
  limit 1;
$$;

grant execute on function public.get_public_program(text) to anon, authenticated;

-- ─── Attestation ─────────────────────────────────────────────────────────
-- Délivrée lorsque tous les critères sont réunis, quel que soit leur ordre.
create function public.try_issue_certificate(p_user uuid, p_formation uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  best public.attempts;
  source public.assessments;
begin
  select t.* into best
  from public.attempts t
  join public.assessments a on a.id = t.assessment_id
  where t.user_id = p_user and t.status = 'submitted' and t.passed
    and a.formation_id = p_formation and a.grants_certificate
  order by t.score desc, t.submitted_at
  limit 1;
  if not found then
    return;
  end if;

  select * into source from public.assessments where id = best.assessment_id;
  if source.requires_module_exams and exists (
    select 1 from public.assessments m
    where m.formation_id = p_formation and m.kind = 'module_exam' and m.is_published
      and not exists (
        select 1 from public.attempts t
        where t.assessment_id = m.id and t.user_id = p_user and t.status = 'submitted' and t.passed)
  ) then
    return;
  end if;

  insert into public.certificates (user_id, formation_id, attempt_id, code, score)
  values (
    p_user, p_formation, best.id,
    'II-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
    best.score
  )
  on conflict (user_id, formation_id) do update
    set score = excluded.score, attempt_id = excluded.attempt_id
    where excluded.score > public.certificates.score;
end $$;

-- ─── Notation ────────────────────────────────────────────────────────────
create or replace function public.finalize_attempt(p_attempt uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  a public.attempts;
  asmt public.assessments;
  v_total numeric := 0;
  v_earned numeric := 0;
  v_score numeric;
  v_passed boolean;
begin
  select * into a from public.attempts where id = p_attempt for update;
  if not found or a.status = 'submitted' then
    return;
  end if;
  select * into asmt from public.assessments where id = a.assessment_id;

  -- Les questions sans réponse comptent comme fausses.
  insert into public.attempt_answers (attempt_id, question_id, selected_option_ids)
  select p_attempt, aq.question_id, '{}'::uuid[]
  from public.attempt_questions aq where aq.attempt_id = p_attempt
  on conflict (attempt_id, question_id) do nothing;

  -- Une question est juste si l'ensemble coché est exactement l'ensemble attendu.
  update public.attempt_answers aa
  set is_correct = (
        coalesce((select array_agg(o.id order by o.id) from public.question_options o
                  where o.question_id = aa.question_id and o.is_correct), '{}'::uuid[])
        = coalesce((select array_agg(distinct s order by s) from unnest(aa.selected_option_ids) s), '{}'::uuid[])
      )
  where aa.attempt_id = p_attempt;

  update public.attempt_answers aa
  set points_earned = case when aa.is_correct then q.points else 0 end
  from public.questions q
  where q.id = aa.question_id and aa.attempt_id = p_attempt;

  select coalesce(sum(q.points), 0), coalesce(sum(aa.points_earned), 0)
  into v_total, v_earned
  from public.attempt_answers aa join public.questions q on q.id = aa.question_id
  where aa.attempt_id = p_attempt;

  v_score := case when v_total > 0 then round(100 * v_earned / v_total, 2) else 0 end;
  v_passed := v_score >= asmt.pass_score;

  update public.attempts
  set status = 'submitted', submitted_at = now(), points_total = v_total,
      points_earned = v_earned, score = v_score, passed = v_passed
  where id = p_attempt;

  -- Les questions de compréhension servent à s'entraîner : elles ne comptent pas
  -- dans le suivi, les statistiques ni le journal.
  if asmt.kind = 'lesson_check' then
    return;
  end if;

  insert into public.activities (user_id, type, label, details)
  values (a.user_id, 'attempt.submitted', asmt.title,
          jsonb_build_object('attempt_id', a.id, 'score', v_score, 'passed', v_passed));

  if v_passed then
    perform public.try_issue_certificate(a.user_id, asmt.formation_id);
  end if;

  perform public.write_audit('attempt.submit', 'attempts', p_attempt::text, jsonb_build_object(
    'assessment', asmt.title, 'user_id', a.user_id, 'score', v_score, 'passed', v_passed));
end $$;

-- Tentatives prises en compte dans les résultats : tout sauf les questions de compréhension.
create function public.is_scored_attempt(p_assessment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.assessments a where a.id = p_assessment and a.kind <> 'lesson_check');
$$;

-- ─── Démarrer (ou reprendre) une tentative ───────────────────────────────
create or replace function public.start_attempt(p_assessment uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  manager boolean := public.can_manage_assessments();
  asmt public.assessments;
  existing public.attempts;
  used integer;
  new_id uuid;
  n integer;
begin
  if uid is null or not public.is_active_user() then
    raise exception 'Authentification requise' using errcode = '42501';
  end if;

  select * into asmt from public.assessments where id = p_assessment;
  if not found or (not asmt.is_published and not manager) then
    raise exception 'Évaluation introuvable' using errcode = 'P0002';
  end if;

  select * into existing from public.attempts
  where user_id = uid and assessment_id = p_assessment and status = 'in_progress'
  for update;
  if found then
    if existing.expires_at is not null and now() > existing.expires_at + interval '15 seconds' then
      perform public.finalize_attempt(existing.id);
    else
      return existing.id;
    end if;
  end if;

  if not manager then
    if asmt.opens_at is not null and now() < asmt.opens_at then
      raise exception 'Cette évaluation n''est pas encore ouverte' using errcode = 'P0001', hint = 'NOT_OPEN';
    end if;
    if asmt.closes_at is not null and now() > asmt.closes_at then
      raise exception 'Cette évaluation est fermée' using errcode = 'P0001', hint = 'CLOSED';
    end if;
  end if;

  select count(*) into used from public.attempts
  where user_id = uid and assessment_id = p_assessment and status = 'submitted';
  if asmt.max_attempts is not null and used >= asmt.max_attempts then
    raise exception 'Nombre maximal de tentatives atteint' using errcode = 'P0001', hint = 'MAX_ATTEMPTS';
  end if;

  insert into public.attempts (user_id, assessment_id, expires_at)
  values (uid, p_assessment,
          case when asmt.duration_minutes is null then asmt.closes_at
               else least(now() + make_interval(mins => asmt.duration_minutes),
                          coalesce(asmt.closes_at, 'infinity'::timestamptz)) end)
  returning id into new_id;

  -- Tirage équilibré : un tour par module avant de reprendre une deuxième question.
  with pool as (
    select q.id, q.type, q.position,
           row_number() over (
             partition by q.module_id
             order by case when asmt.shuffle_questions then random() else q.position::double precision end
           ) as turn
    from public.questions q
    where q.assessment_id = p_assessment
      and (asmt.difficulty is null or q.difficulty = asmt.difficulty)
      and (not exists (select 1 from public.assessment_modules am where am.assessment_id = p_assessment)
           or q.module_id in (select am.module_id from public.assessment_modules am
                              where am.assessment_id = p_assessment))
  ), picked as (
    select * from pool
    order by turn, case when asmt.shuffle_questions then random() else position::double precision end
    limit asmt.question_count
  )
  insert into public.attempt_questions (attempt_id, question_id, position, option_order)
  select new_id, p.id,
         row_number() over (order by case when asmt.shuffle_questions then random() else p.position::double precision end, p.id),
         case when asmt.shuffle_options and p.type <> 'true_false' then (
           select array_agg(o.id order by random()) from public.question_options o where o.question_id = p.id
         ) end
  from picked p;

  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'Cette évaluation ne contient encore aucune question' using errcode = 'P0001';
  end if;

  return new_id;
end $$;

-- ─── Lire une tentative (sans les bonnes réponses) ───────────────────────
create or replace function public.get_attempt(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.attempts;
  asmt public.assessments;
begin
  select * into a from public.attempts where id = p_attempt;
  if not found or a.user_id is distinct from auth.uid() then
    raise exception 'Tentative introuvable' using errcode = 'P0002';
  end if;

  if a.status = 'in_progress' and a.expires_at is not null
     and now() > a.expires_at + interval '15 seconds' then
    perform public.finalize_attempt(a.id);
    select * into a from public.attempts where id = p_attempt;
  end if;

  select * into asmt from public.assessments where id = a.assessment_id;

  return jsonb_build_object(
    'id', a.id, 'status', a.status, 'started_at', a.started_at, 'expires_at', a.expires_at,
    'server_now', now(), 'score', a.score, 'passed', a.passed,
    'assessment', jsonb_build_object(
      'id', asmt.id, 'title', asmt.title, 'kind', asmt.kind, 'instructions', asmt.instructions,
      'pass_score', asmt.pass_score, 'duration_minutes', asmt.duration_minutes, 'module_id', asmt.module_id),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'type', q.type, 'prompt', q.prompt, 'illustration', q.illustration,
        'points', q.points, 'position', aq.position,
        'options', coalesce((
          select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label)
                           order by coalesce(array_position(aq.option_order, o.id), o.position))
          from public.question_options o where o.question_id = q.id), '[]'::jsonb),
        'selected', coalesce((
          select to_jsonb(aa.selected_option_ids) from public.attempt_answers aa
          where aa.attempt_id = a.id and aa.question_id = q.id), '[]'::jsonb)
      ) order by aq.position)
      from public.attempt_questions aq join public.questions q on q.id = aq.question_id
      where aq.attempt_id = a.id), '[]'::jsonb)
  );
end $$;

-- ─── Correction détaillée (uniquement après soumission) ──────────────────
create or replace function public.get_attempt_review(p_attempt uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  a public.attempts;
  asmt public.assessments;
  reveal boolean;
begin
  select * into a from public.attempts where id = p_attempt;
  if not found or not public.can_view_user(a.user_id) then
    raise exception 'Tentative introuvable' using errcode = 'P0002';
  end if;
  if a.status <> 'submitted' then
    raise exception 'La correction est disponible après la soumission' using errcode = 'P0001';
  end if;
  select * into asmt from public.assessments where id = a.assessment_id;
  reveal := asmt.show_corrections or public.is_staff();

  return jsonb_build_object(
    'id', a.id, 'user_id', a.user_id, 'started_at', a.started_at, 'submitted_at', a.submitted_at,
    'score', a.score, 'passed', a.passed, 'points_earned', a.points_earned, 'points_total', a.points_total,
    'corrections_visible', reveal,
    'assessment', jsonb_build_object(
      'id', asmt.id, 'title', asmt.title, 'kind', asmt.kind, 'pass_score', asmt.pass_score,
      'module_id', asmt.module_id, 'max_attempts', asmt.max_attempts,
      'grants_certificate', asmt.grants_certificate,
      'lesson_slug', (select l.slug from public.lessons l where l.id = asmt.lesson_id)),
    'certificate_code', (select c.code from public.certificates c
                         where c.user_id = a.user_id and c.formation_id = asmt.formation_id),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'type', q.type, 'prompt', q.prompt, 'illustration', q.illustration,
        'difficulty', q.difficulty, 'points', q.points, 'position', aq.position,
        'explanation', case when reveal then q.explanation end,
        'is_correct', aa.is_correct, 'points_earned', aa.points_earned,
        'selected', coalesce(to_jsonb(aa.selected_option_ids), '[]'::jsonb),
        'lesson', case when l.id is null then null
                       else jsonb_build_object('slug', l.slug, 'title', l.title) end,
        'options', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', o.id, 'label', o.label,
            'is_correct', case when reveal then o.is_correct end)
            order by coalesce(array_position(aq.option_order, o.id), o.position))
          from public.question_options o where o.question_id = q.id), '[]'::jsonb)
      ) order by aq.position)
      from public.attempt_questions aq
      join public.questions q on q.id = aq.question_id
      left join public.lessons l on l.id = q.lesson_id
      left join public.attempt_answers aa on aa.attempt_id = aq.attempt_id and aa.question_id = aq.question_id
      where aq.attempt_id = a.id), '[]'::jsonb)
  );
end $$;

-- ─── Suivi des étudiants ─────────────────────────────────────────────────
create or replace function public.student_overview()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  total_lessons integer;
begin
  if not public.is_staff() then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;

  select count(*) into total_lessons
  from public.lessons l where l.is_published and public.lesson_is_visible(l.chapter_id);

  return jsonb_build_object(
    'total_lessons', total_lessons,
    'students', coalesce((
      select jsonb_agg(row_to_json(s)::jsonb order by s.full_name, s.email)
      from (
        select p.id, p.full_name, p.email, p.is_active, p.created_at,
          (select count(*) from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
            where lp.user_id = p.id and lp.status = 'completed' and l.is_published) as completed_lessons,
          case when total_lessons > 0 then round(100.0 * (
            select count(*) from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
            where lp.user_id = p.id and lp.status = 'completed' and l.is_published) / total_lessons) else 0 end as progress,
          (select max(lp.last_viewed_at) from public.lesson_progress lp where lp.user_id = p.id) as last_activity,
          (select count(*) from public.attempts t where t.user_id = p.id and t.status = 'submitted' and public.is_scored_attempt(t.assessment_id)) as attempts,
          (select count(*) from public.attempts t where t.user_id = p.id and t.status = 'submitted' and t.passed and public.is_scored_attempt(t.assessment_id)) as passed_attempts,
          (select count(*) from public.attempts t where t.user_id = p.id and t.status = 'submitted' and not t.passed and public.is_scored_attempt(t.assessment_id)) as failed_attempts,
          (select round(avg(t.score), 1) from public.attempts t where t.user_id = p.id and t.status = 'submitted' and public.is_scored_attempt(t.assessment_id)) as average_score,
          (select c.code from public.certificates c where c.user_id = p.id limit 1) as certificate_code
        from public.profiles p
        where p.role = 'student' and (public.is_admin() or public.is_teacher_of(p.id))
      ) s), '[]'::jsonb)
  );
end $$;

-- Résultats, questions difficiles et dernières activités, dans le périmètre de l'appelant.
create function public.staff_insights()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_staff() then
    raise exception 'Accès réservé' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'attempts', (select count(*) from public.attempts t
                 where t.status = 'submitted' and public.is_scored_attempt(t.assessment_id)
                   and (public.is_admin() or public.is_teacher_of(t.user_id))),
    'pass_rate', (select round(100.0 * avg(case when t.passed then 1 else 0 end), 1) from public.attempts t
                  where t.status = 'submitted' and public.is_scored_attempt(t.assessment_id)
                    and (public.is_admin() or public.is_teacher_of(t.user_id))),
    'assessments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'title', x.title, 'kind', x.kind, 'attempts', x.attempts,
        'average_score', x.average_score, 'pass_rate', x.pass_rate) order by x.attempts desc, x.title)
      from (
        select a.id, a.title, a.kind, count(*) as attempts,
               round(avg(t.score), 1) as average_score,
               round(100.0 * avg(case when t.passed then 1 else 0 end), 1) as pass_rate
        from public.attempts t join public.assessments a on a.id = t.assessment_id
        where t.status = 'submitted' and a.kind <> 'lesson_check'
          and (public.is_admin() or public.is_teacher_of(t.user_id))
        group by a.id
        limit 50
      ) x), '[]'::jsonb),
    'hardest_questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'prompt', x.prompt, 'lesson', x.lesson, 'answers', x.answers, 'error_rate', x.error_rate)
        order by x.error_rate desc, x.answers desc)
      from (
        select q.prompt, l.title as lesson, count(*) as answers,
               round(100.0 * avg(case when aa.is_correct then 0 else 1 end), 1) as error_rate
        from public.attempt_answers aa
        join public.attempts t on t.id = aa.attempt_id
        join public.questions q on q.id = aa.question_id
        left join public.lessons l on l.id = q.lesson_id
        where t.status = 'submitted' and public.is_scored_attempt(t.assessment_id)
          and (public.is_admin() or public.is_teacher_of(t.user_id))
        group by q.id, l.title
        having avg(case when aa.is_correct then 0 else 1 end) > 0
        order by 4 desc, 3 desc
        limit 8
      ) x), '[]'::jsonb),
    'recent_activities', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'user_id', x.user_id, 'student', x.student, 'type', x.type, 'label', x.label,
        'details', x.details, 'created_at', x.created_at) order by x.created_at desc)
      from (
        select ac.id, ac.user_id, coalesce(nullif(p.full_name, ''), p.email) as student,
               ac.type, ac.label, ac.details, ac.created_at
        from public.activities ac
        join public.profiles p on p.id = ac.user_id
        where public.is_admin() or public.is_teacher_of(ac.user_id)
        order by ac.created_at desc
        limit 12
      ) x), '[]'::jsonb)
  );
end $$;

-- ─── Statistiques globales (administrateur) ──────────────────────────────
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  total_lessons integer;
begin
  if not public.is_admin() then
    raise exception 'Accès réservé aux administrateurs' using errcode = '42501';
  end if;

  select count(*) into total_lessons
  from public.lessons l where l.is_published and public.lesson_is_visible(l.chapter_id);

  return jsonb_build_object(
    'generated_at', now(),
    'total_lessons', total_lessons,
    'users', (select jsonb_build_object(
        'total', count(*),
        'students', count(*) filter (where role = 'student'),
        'teachers', count(*) filter (where role = 'teacher'),
        'admins', count(*) filter (where role = 'admin'),
        'inactive', count(*) filter (where not is_active)) from public.profiles),
    'catalog', jsonb_build_object(
      'formations', (select count(*) from public.formations),
      'modules', (select count(*) from public.modules),
      'lessons', (select count(*) from public.lessons),
      'exercises', (select count(*) from public.exercises),
      'questions', (select count(*) from public.questions),
      'quizzes', (select count(*) from public.assessments where kind in ('quiz', 'lesson_check')),
      'evaluations', (select count(*) from public.assessments where kind in ('module_exam', 'intermediate', 'final_exam'))),
    'active_7d', (select count(distinct user_id) from public.lesson_progress where last_viewed_at > now() - interval '7 days'),
    'active_30d', (select count(distinct user_id) from public.lesson_progress where last_viewed_at > now() - interval '30 days'),
    'lessons_completed', (select count(*) from public.lesson_progress where status = 'completed'),
    'attempts_submitted', (select count(*) from public.attempts t where t.status = 'submitted' and public.is_scored_attempt(t.assessment_id)),
    'average_score', (select round(avg(t.score), 1) from public.attempts t where t.status = 'submitted' and public.is_scored_attempt(t.assessment_id)),
    'pass_rate', (select round(100.0 * avg(case when t.passed then 1 else 0 end), 1) from public.attempts t where t.status = 'submitted' and public.is_scored_attempt(t.assessment_id)),
    'global_progress', (
      select round(avg(x.pct), 1) from (
        select case when total_lessons > 0 then 100.0 * (
          select count(*) from public.lesson_progress lp where lp.user_id = p.id and lp.status = 'completed') / total_lessons
          else 0 end as pct
        from public.profiles p where p.role = 'student') x),
    'certificates', (select count(*) from public.certificates),
    'unread_messages', (select count(*) from public.contact_messages where not handled),
    'signups_by_week', (
      select jsonb_agg(jsonb_build_object('week', to_char(w, 'YYYY-MM-DD'), 'count', (
        select count(*) from public.profiles p
        where p.created_at >= w and p.created_at < w + interval '1 week')) order by w)
      from generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '1 week') w),
    'activity_by_day', (
      select jsonb_agg(jsonb_build_object('day', to_char(d, 'YYYY-MM-DD'), 'learners', (
        select count(distinct lp.user_id) from public.lesson_progress lp
        where lp.last_viewed_at >= d and lp.last_viewed_at < d + interval '1 day')) order by d)
      from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d),
    'modules', coalesce((
      select jsonb_agg(jsonb_build_object(
        'title', m.title, 'position', m.position,
        'lessons', (select count(*) from public.lessons l join public.chapters c on c.id = l.chapter_id
                    where c.module_id = m.id and l.is_published),
        'completions', (select count(*) from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
                        join public.chapters c on c.id = l.chapter_id
                        where c.module_id = m.id and lp.status = 'completed')
      ) order by m.position)
      from public.modules m where m.is_published), '[]'::jsonb),
    'assessments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', a.id, 'title', a.title, 'kind', a.kind,
        'attempts', (select count(*) from public.attempts t where t.assessment_id = a.id and t.status = 'submitted'),
        'average_score', (select round(avg(t.score), 1) from public.attempts t where t.assessment_id = a.id and t.status = 'submitted'),
        'pass_rate', (select round(100.0 * avg(case when t.passed then 1 else 0 end), 1) from public.attempts t
                      where t.assessment_id = a.id and t.status = 'submitted')
      ) order by a.position)
      from public.assessments a where a.kind <> 'lesson_check'), '[]'::jsonb),
    'progress_distribution', (
      select jsonb_build_object(
        '0', count(*) filter (where pct = 0),
        '1-25', count(*) filter (where pct > 0 and pct <= 25),
        '26-50', count(*) filter (where pct > 25 and pct <= 50),
        '51-75', count(*) filter (where pct > 50 and pct <= 75),
        '76-99', count(*) filter (where pct > 75 and pct < 100),
        '100', count(*) filter (where pct >= 100))
      from (
        select case when total_lessons > 0 then 100.0 * (
          select count(*) from public.lesson_progress lp where lp.user_id = p.id and lp.status = 'completed') / total_lessons
          else 0 end as pct
        from public.profiles p where p.role = 'student'
      ) x),
    'recent_activities', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'user_id', x.user_id, 'student', x.student, 'type', x.type, 'label', x.label,
        'details', x.details, 'created_at', x.created_at) order by x.created_at desc)
      from (
        select ac.id, ac.user_id, coalesce(nullif(p.full_name, ''), p.email) as student,
               ac.type, ac.label, ac.details, ac.created_at
        from public.activities ac join public.profiles p on p.id = ac.user_id
        order by ac.created_at desc limit 10
      ) x), '[]'::jsonb)
  );
end $$;

-- ─── Droits d'exécution ──────────────────────────────────────────────────
revoke execute on function public.try_issue_certificate(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.finalize_attempt(uuid) from public, anon, authenticated;
revoke execute on function public.is_scored_attempt(uuid) from public, anon;
grant execute on function public.is_scored_attempt(uuid) to authenticated;
revoke execute on function public.staff_insights() from public, anon;
grant execute on function public.staff_insights() to authenticated;
