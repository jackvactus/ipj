-- ═══════════════════════════════════════════════════════════════════════════
-- Fonctions métier (RPC). La notation est entièrement calculée ici : le
-- navigateur ne reçoit jamais les bonnes réponses avant la soumission.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Programme public (page d'accueil / programme, accessible sans compte) ─
create function public.get_public_program(p_slug text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', f.id, 'slug', f.slug, 'title', f.title, 'subtitle', f.subtitle,
    'description', f.description, 'level', f.level, 'estimated_hours', f.estimated_hours,
    'modules', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', m.slug, 'title', m.title, 'description', m.description,
        'objectives', m.objectives, 'illustration', m.illustration, 'position', m.position,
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
    'assessment_count', (select count(*) from public.assessments a where a.formation_id = f.id and a.is_published)
  )
  from public.formations f
  where f.slug = p_slug and f.is_published;
$$;

-- ─── Notation d'une tentative (interne, jamais exposée aux clients) ──────
create function public.finalize_attempt(p_attempt uuid)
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

  if asmt.kind = 'final_exam' and v_passed then
    insert into public.certificates (user_id, formation_id, attempt_id, code, score)
    values (
      a.user_id, asmt.formation_id, p_attempt,
      'II-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
      v_score
    )
    on conflict (user_id, formation_id) do update
      set score = excluded.score, attempt_id = excluded.attempt_id
      where excluded.score > public.certificates.score;
  end if;

  perform public.write_audit('attempt.submit', 'attempts', p_attempt::text, jsonb_build_object(
    'assessment', asmt.title, 'user_id', a.user_id, 'score', v_score, 'passed', v_passed));
end $$;

-- ─── Démarrer (ou reprendre) une tentative ───────────────────────────────
create function public.start_attempt(p_assessment uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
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
  if not found or (not asmt.is_published and not public.can_manage_content()) then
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

  select count(*) into used from public.attempts
  where user_id = uid and assessment_id = p_assessment and status = 'submitted';
  if asmt.max_attempts is not null and used >= asmt.max_attempts then
    raise exception 'Nombre maximal de tentatives atteint' using errcode = 'P0001', hint = 'MAX_ATTEMPTS';
  end if;

  insert into public.attempts (user_id, assessment_id, expires_at)
  values (uid, p_assessment,
          case when asmt.duration_minutes is null then null
               else now() + make_interval(mins => asmt.duration_minutes) end)
  returning id into new_id;

  insert into public.attempt_questions (attempt_id, question_id, position)
  select new_id, s.id, s.ord
  from (
    select q.id,
           row_number() over (order by case when asmt.shuffle_questions then random() else 0 end, q.position, q.id) as ord
    from public.questions q where q.assessment_id = p_assessment
  ) s
  where asmt.question_count is null or s.ord <= asmt.question_count;

  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'Cette évaluation ne contient encore aucune question' using errcode = 'P0001';
  end if;

  return new_id;
end $$;

-- ─── Lire une tentative (sans les bonnes réponses) ───────────────────────
create function public.get_attempt(p_attempt uuid)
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
          select jsonb_agg(jsonb_build_object('id', o.id, 'label', o.label) order by o.position)
          from public.question_options o where o.question_id = q.id), '[]'::jsonb),
        'selected', coalesce((
          select to_jsonb(aa.selected_option_ids) from public.attempt_answers aa
          where aa.attempt_id = a.id and aa.question_id = q.id), '[]'::jsonb)
      ) order by aq.position)
      from public.attempt_questions aq join public.questions q on q.id = aq.question_id
      where aq.attempt_id = a.id), '[]'::jsonb)
  );
end $$;

-- ─── Enregistrer une réponse (sauvegarde automatique) ────────────────────
create function public.save_answer(p_attempt uuid, p_question uuid, p_options uuid[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  a public.attempts;
  q public.questions;
  opts uuid[] := coalesce(p_options, '{}'::uuid[]);
begin
  select * into a from public.attempts where id = p_attempt;
  if not found or a.user_id is distinct from auth.uid() then
    raise exception 'Tentative introuvable' using errcode = 'P0002';
  end if;
  if a.status <> 'in_progress' then
    raise exception 'Cette tentative est déjà soumise' using errcode = 'P0001', hint = 'SUBMITTED';
  end if;
  if a.expires_at is not null and now() > a.expires_at + interval '15 seconds' then
    raise exception 'Le temps imparti est écoulé' using errcode = 'P0001', hint = 'EXPIRED';
  end if;
  if not exists (select 1 from public.attempt_questions aq where aq.attempt_id = p_attempt and aq.question_id = p_question) then
    raise exception 'Question hors de cette tentative' using errcode = '22023';
  end if;
  if cardinality(opts) > 20 then
    raise exception 'Trop de réponses' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(opts) x where not exists (
      select 1 from public.question_options o where o.id = x and o.question_id = p_question)) then
    raise exception 'Réponse invalide' using errcode = '22023';
  end if;

  select * into q from public.questions where id = p_question;
  if q.type in ('single', 'true_false') and cardinality(opts) > 1 then
    raise exception 'Une seule réponse attendue' using errcode = '22023';
  end if;

  insert into public.attempt_answers (attempt_id, question_id, selected_option_ids, answered_at)
  values (p_attempt, p_question, (select coalesce(array_agg(distinct x), '{}'::uuid[]) from unnest(opts) x), now())
  on conflict (attempt_id, question_id) do update
    set selected_option_ids = excluded.selected_option_ids, answered_at = now();
end $$;

-- ─── Soumettre une tentative ─────────────────────────────────────────────
create function public.submit_attempt(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  a public.attempts;
begin
  select * into a from public.attempts where id = p_attempt;
  if not found or a.user_id is distinct from auth.uid() then
    raise exception 'Tentative introuvable' using errcode = 'P0002';
  end if;
  perform public.finalize_attempt(p_attempt);
  select * into a from public.attempts where id = p_attempt;
  return jsonb_build_object('id', a.id, 'score', a.score, 'passed', a.passed,
                            'points_earned', a.points_earned, 'points_total', a.points_total);
end $$;

-- ─── Correction détaillée (uniquement après soumission) ──────────────────
create function public.get_attempt_review(p_attempt uuid)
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
    'assessment', jsonb_build_object('id', asmt.id, 'title', asmt.title, 'kind', asmt.kind,
                                     'pass_score', asmt.pass_score, 'module_id', asmt.module_id,
                                     'max_attempts', asmt.max_attempts),
    'certificate_code', (select c.code from public.certificates c where c.attempt_id = a.id),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'type', q.type, 'prompt', q.prompt, 'illustration', q.illustration,
        'points', q.points, 'position', aq.position,
        'explanation', case when reveal then q.explanation end,
        'is_correct', aa.is_correct, 'points_earned', aa.points_earned,
        'selected', coalesce(to_jsonb(aa.selected_option_ids), '[]'::jsonb),
        'options', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', o.id, 'label', o.label,
            'is_correct', case when reveal then o.is_correct end) order by o.position)
          from public.question_options o where o.question_id = q.id), '[]'::jsonb)
      ) order by aq.position)
      from public.attempt_questions aq
      join public.questions q on q.id = aq.question_id
      left join public.attempt_answers aa on aa.attempt_id = aq.attempt_id and aa.question_id = aq.question_id
      where aq.attempt_id = a.id), '[]'::jsonb)
  );
end $$;

-- ─── Vérification publique d'une attestation ─────────────────────────────
create function public.verify_certificate(p_code text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'code', c.code, 'full_name', p.full_name, 'formation', f.title,
    'score', c.score, 'issued_at', c.issued_at)
  from public.certificates c
  join public.profiles p on p.id = c.user_id
  join public.formations f on f.id = c.formation_id
  where c.code = upper(trim(p_code));
$$;

-- ─── Suivi des étudiants (enseignant : ses étudiants ; admin : tous) ─────
create function public.student_overview()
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
          (select count(*) from public.attempts t where t.user_id = p.id and t.status = 'submitted') as attempts,
          (select round(avg(t.score), 1) from public.attempts t where t.user_id = p.id and t.status = 'submitted') as average_score,
          (select c.code from public.certificates c where c.user_id = p.id limit 1) as certificate_code
        from public.profiles p
        where p.role = 'student' and (public.is_admin() or public.is_teacher_of(p.id))
      ) s), '[]'::jsonb)
  );
end $$;

-- ─── Statistiques globales (administrateur) ──────────────────────────────
create function public.admin_stats()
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
        'students', count(*) filter (where role = 'student'),
        'teachers', count(*) filter (where role = 'teacher'),
        'admins', count(*) filter (where role = 'admin'),
        'inactive', count(*) filter (where not is_active)) from public.profiles),
    'active_7d', (select count(distinct user_id) from public.lesson_progress where last_viewed_at > now() - interval '7 days'),
    'active_30d', (select count(distinct user_id) from public.lesson_progress where last_viewed_at > now() - interval '30 days'),
    'lessons_completed', (select count(*) from public.lesson_progress where status = 'completed'),
    'attempts_submitted', (select count(*) from public.attempts where status = 'submitted'),
    'average_score', (select round(avg(score), 1) from public.attempts where status = 'submitted'),
    'pass_rate', (select round(100.0 * avg(case when passed then 1 else 0 end), 1) from public.attempts where status = 'submitted'),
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
      from public.assessments a), '[]'::jsonb),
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
      ) x)
  );
end $$;

-- ─── Droits d'exécution ──────────────────────────────────────────────────
revoke execute on function public.finalize_attempt(uuid) from public, anon, authenticated;
revoke execute on function public.write_audit(text, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_user_email() from public, anon, authenticated;
revoke execute on function public.protect_profile() from public, anon, authenticated;
revoke execute on function public.audit_profile_change() from public, anon, authenticated;
revoke execute on function public.audit_assignment() from public, anon, authenticated;
revoke execute on function public.audit_content_change() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

revoke execute on function public.start_attempt(uuid) from public, anon;
revoke execute on function public.get_attempt(uuid) from public, anon;
revoke execute on function public.save_answer(uuid, uuid, uuid[]) from public, anon;
revoke execute on function public.submit_attempt(uuid) from public, anon;
revoke execute on function public.get_attempt_review(uuid) from public, anon;
revoke execute on function public.student_overview() from public, anon;
revoke execute on function public.admin_stats() from public, anon;

grant execute on function public.start_attempt(uuid) to authenticated;
grant execute on function public.get_attempt(uuid) to authenticated;
grant execute on function public.save_answer(uuid, uuid, uuid[]) to authenticated;
grant execute on function public.submit_attempt(uuid) to authenticated;
grant execute on function public.get_attempt_review(uuid) to authenticated;
grant execute on function public.student_overview() to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.get_public_program(text) to anon, authenticated;
grant execute on function public.verify_certificate(text) to anon, authenticated;
