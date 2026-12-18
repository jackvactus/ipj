-- GNOSIS 019 : un tableau de bord par rôle, calculé en une seule requête.
-- Forme commune : { kpis: [...], charts: [...], lists: [...] }, lue par un seul composant.

create function app_private.kpi(p_label text, p_value numeric, p_format text default 'int', p_hint text default null, p_href text default null, p_tone text default null)
returns jsonb language sql immutable as $$
  select jsonb_strip_nulls(jsonb_build_object('label', p_label, 'value', coalesce(p_value, 0), 'format', p_format, 'hint', p_hint, 'href', p_href, 'tone', p_tone));
$$;

create function public.role_dashboard(p_est uuid, p_role text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  k jsonb := '[]'; c jsonb := '[]'; l jsonb := '[]';
  v_staff uuid; v_year uuid; v_term uuid; v_dow integer := extract(isodow from current_date)::integer;
  v_cap text := case p_role
    when 'director_of_studies' then 'pedagogy.manage' when 'secretary' then 'admissions.manage' when 'accountant' then 'finance.accounting'
    when 'cashier' then 'finance.collect' when 'hr' then 'hr.manage' when 'payroll' then 'payroll.manage' when 'librarian' then 'library.manage'
    when 'nurse' then 'health.access' when 'security_officer' then 'access.manage' when 'service_staff' then 'inventory.manage' else null end;
  v_n numeric; v_m numeric; v_x numeric;
begin
  if p_role = 'teacher' then
    select sr.id into v_staff from staff_records sr join persons p on p.id = sr.person_id where p.profile_id = auth.uid() and sr.establishment_id = p_est limit 1;
    if v_staff is null then perform app_private.require(p_est, 'pedagogy.manage');
      select ta.teacher_id into v_staff from teaching_assignments ta where ta.establishment_id = p_est group by 1 order by count(*) desc limit 1; end if;
  elsif v_cap is null then perform app_private.fail('Tableau de bord inconnu');
  elsif p_role = 'service_staff' then
    if not (can(p_est, 'inventory.manage') or can(p_est, 'canteen.manage') or can(p_est, 'transport.manage') or can(p_est, 'boarding.manage')) then perform app_private.require(p_est, 'inventory.manage'); end if;
  else perform app_private.require(p_est, v_cap);
  end if;
  select id into v_year from academic_years where establishment_id = p_est and status = 'current';
  select id into v_term from terms where academic_year_id = v_year and starts_on <= current_date order by starts_on desc limit 1;

  -- ─── Directeur des études ───
  if p_role = 'director_of_studies' then
    select count(*) into v_n from classes where establishment_id = p_est and academic_year_id = v_year and archived_at is null;
    select count(*) into v_m from enrollments where establishment_id = p_est and academic_year_id = v_year and status = 'enrolled';
    select round(100.0 * count(*) filter (where e.mark <> 'absent') / nullif(count(*), 0), 1) into v_x
      from attendance_entries e join attendance_sheets s on s.id = e.sheet_id where s.establishment_id = p_est and s.on_date > current_date - 30;
    k := jsonb_build_array(app_private.kpi('Classes', v_n, 'int', 'année en cours', '/erp/scolarite/classes'),
      app_private.kpi('Élèves inscrits', v_m, 'int', null, '/erp/scolarite/eleves'),
      app_private.kpi('Présence', v_x, 'pct', '30 derniers jours', '/erp/presences', case when v_x < 90 then 'warn' end),
      app_private.kpi('Évaluations à valider', (select count(*) from grade_items where establishment_id = p_est and status = 'closed'), 'int', 'closes, en attente', '/erp/notes'),
      app_private.kpi('Bulletins publiés', (select count(*) from report_cards where establishment_id = p_est and term_id = v_term and status = 'published'), 'int', 'trimestre en cours', '/erp/notes/bulletins'));
    c := jsonb_build_array(
      jsonb_build_object('title', 'Moyenne générale par classe', 'kind', 'bar', 'format', 'dec', 'series', jsonb_build_array('Moyenne'),
        'data', (select coalesce(jsonb_agg(jsonb_build_object('label', z.name, 'values', jsonb_build_array(z.avg)) order by z.pos, z.name), '[]') from (
          select cl.name, lv.position as pos, round(avg(r.general_average), 2) as avg from report_cards r join classes cl on cl.id = r.class_id join levels lv on lv.id = cl.level_id
          where r.establishment_id = p_est and r.status = 'published' and r.term_id = (select term_id from report_cards where establishment_id = p_est and status = 'published' order by published_at desc limit 1)
          group by cl.name, lv.position) z)),
      jsonb_build_object('title', 'Taux de présence, 15 derniers jours de classe', 'kind', 'line', 'format', 'pct', 'series', jsonb_build_array('Présence'),
        'data', (select coalesce(jsonb_agg(jsonb_build_object('label', to_char(z.d, 'DD/MM'), 'values', jsonb_build_array(z.rate)) order by z.d), '[]') from (
          select s.on_date as d, round(100.0 * count(*) filter (where e.mark <> 'absent') / nullif(count(*), 0), 1) as rate
          from attendance_sheets s join attendance_entries e on e.sheet_id = s.id where s.establishment_id = p_est group by 1 order by 1 desc limit 15) z)));
    l := jsonb_build_array(
      jsonb_build_object('title', 'Évaluations closes à valider', 'href', '/erp/notes', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', g.title, 'sub', cl.name || ' · ' || sj.name, 'value', to_char(g.held_on, 'DD/MM')) order by g.held_on), '[]')
        from (select * from grade_items where establishment_id = p_est and status = 'closed' order by held_on limit 6) g join classes cl on cl.id = g.class_id join subjects sj on sj.id = g.subject_id)),
      jsonb_build_object('title', 'Élèves sous 10 de moyenne', 'href', '/erp/notes/bulletins', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', z.full_name, 'sub', z.name, 'value', to_char(z.general_average, 'FM90.00'), 'tone', 'bad', 'href', '/erp/eleves/' || z.sid) order by z.general_average), '[]') from (
        select sr.full_name, cl.name, r.general_average, sr.id as sid from report_cards r join student_records sr on sr.id = r.student_record_id join classes cl on cl.id = r.class_id
        where r.establishment_id = p_est and r.status = 'published' and r.general_average < 10 order by r.general_average limit 7) z)));

  -- ─── Secrétariat ───
  elsif p_role = 'secretary' then
    k := jsonb_build_array(
      app_private.kpi('Candidatures à traiter', (select count(*) from applications where establishment_id = p_est and status in ('submitted', 'in_review', 'incomplete')), 'int', null, '/erp/admissions', 'accent'),
      app_private.kpi('Élèves inscrits', (select count(*) from enrollments where establishment_id = p_est and academic_year_id = v_year and status = 'enrolled'), 'int', null, '/erp/scolarite/eleves'),
      app_private.kpi('Documents demandés', (select count(*) from document_requests where establishment_id = p_est and status = 'requested'), 'int', 'par les familles', '/erp/documents/demandes'),
      app_private.kpi('Justificatifs reçus', (select count(*) from absence_justifications where establishment_id = p_est and status = 'submitted'), 'int', 'à examiner', '/erp/presences/justificatifs'),
      app_private.kpi('Rendez-vous demandés', (select count(*) from appointments where establishment_id = p_est and status = 'requested'), 'int', null, '/erp/communication/rendez-vous'));
    c := jsonb_build_array(
      jsonb_build_object('title', 'Candidatures par étape', 'kind', 'hbar', 'format', 'int', 'series', jsonb_build_array('Dossiers'),
        'data', (select coalesce(jsonb_agg(jsonb_build_object('label', z.label, 'values', jsonb_build_array(z.n)) order by z.o), '[]') from (
          select s.label, s.o, (select count(*) from applications a where a.establishment_id = p_est and a.status = s.code) as n
          from (values ('submitted', 'Reçues', 1), ('incomplete', 'Incomplètes', 2), ('in_review', 'En étude', 3), ('waitlisted', 'Liste d''attente', 4), ('accepted', 'Acceptées', 5), ('rejected', 'Refusées', 6), ('enrolled', 'Inscrites', 7)) as s (code, label, o)) z)),
      jsonb_build_object('title', 'Élèves par niveau', 'kind', 'bar', 'format', 'int', 'series', jsonb_build_array('Filles', 'Garçons'),
        'data', (select coalesce(jsonb_agg(jsonb_build_object('label', z.name, 'values', jsonb_build_array(z.f, z.g)) order by z.pos), '[]') from (
          select lv.name, lv.position as pos, count(*) filter (where p.sex = 'F') as f, count(*) filter (where p.sex = 'M') as g
          from enrollments en join classes cl on cl.id = en.class_id join levels lv on lv.id = cl.level_id join student_records sr on sr.id = en.student_record_id join persons p on p.id = sr.person_id
          where en.establishment_id = p_est and en.academic_year_id = v_year and en.status = 'enrolled' group by lv.name, lv.position) z)));
    l := jsonb_build_array(
      jsonb_build_object('title', 'Dernières candidatures', 'href', '/erp/admissions', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', a.family_name || ' ' || a.given_names, 'sub', a.number, 'value', a.status, 'tone', case a.status when 'incomplete' then 'warn' when 'accepted' then 'good' end) order by a.submitted_at desc nulls last), '[]')
        from (select * from applications where establishment_id = p_est order by submitted_at desc nulls last limit 6) a)),
      jsonb_build_object('title', 'Documents à émettre', 'href', '/erp/documents/demandes', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', sr.full_name, 'sub', replace(d.kind, '_', ' '), 'value', to_char(d.created_at, 'DD/MM'))), '[]')
        from (select * from document_requests where establishment_id = p_est and status = 'requested' order by created_at limit 6) d join student_records sr on sr.id = d.student_record_id)));

  -- ─── Enseignant ───
  elsif p_role = 'teacher' then
    k := jsonb_build_array(
      app_private.kpi('Mes classes', (select count(distinct class_id) from teaching_assignments where teacher_id = v_staff), 'int', null, '/erp/enseignant'),
      app_private.kpi('Mes élèves', (select count(distinct en.student_record_id) from enrollments en where en.status = 'enrolled' and en.class_id in (select class_id from teaching_assignments where teacher_id = v_staff)), 'int'),
      app_private.kpi('Heures par semaine', (select count(*) from timetable_entries where teacher_id = v_staff and academic_year_id = v_year), 'int', 'à l''emploi du temps', '/erp/emplois-du-temps'),
      app_private.kpi('Cours aujourd''hui', (select count(*) from timetable_entries where teacher_id = v_staff and weekday = v_dow and academic_year_id = v_year), 'int', null, null, 'accent'),
      app_private.kpi('Évaluations ouvertes', (select count(*) from grade_items g where g.status = 'open' and (g.class_id, g.subject_id) in (select class_id, subject_id from teaching_assignments where teacher_id = v_staff)), 'int', 'notes à saisir', '/erp/notes'));
    c := jsonb_build_array(
      jsonb_build_object('title', 'Moyenne de mes évaluations, par classe', 'kind', 'bar', 'format', 'dec', 'series', jsonb_build_array('Moyenne'),
        'data', (select coalesce(jsonb_agg(jsonb_build_object('label', z.label, 'values', jsonb_build_array(z.avg)) order by z.label), '[]') from (
          select cl.name || ' · ' || sj.code as label, round(avg(ge.raw_value), 2) as avg
          from grade_entries ge join grade_items g on g.id = ge.grade_item_id join classes cl on cl.id = g.class_id join subjects sj on sj.id = g.subject_id
          where (g.class_id, g.subject_id) in (select class_id, subject_id from teaching_assignments where teacher_id = v_staff) and ge.raw_value is not null group by 1) z)));
    l := jsonb_build_array(
      jsonb_build_object('title', 'Mes cours aujourd''hui', 'href', '/erp/emplois-du-temps', 'empty', 'Pas de cours aujourd''hui.', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', sj.name, 'sub', cl.name || coalesce(' · ' || r.name, ''), 'value', to_char(b.starts_at, 'HH24:MI'), 'href', '/erp/presences/appel?classe=' || cl.id) order by b.position), '[]')
        from timetable_entries t join bell_slots b on b.id = t.slot_id join classes cl on cl.id = t.class_id join subjects sj on sj.id = t.subject_id left join rooms r on r.id = t.room_id
        where t.teacher_id = v_staff and t.weekday = v_dow and t.academic_year_id = v_year)),
      jsonb_build_object('title', 'Évaluations ouvertes', 'href', '/erp/notes', 'empty', 'Aucune évaluation ouverte.', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', g.title, 'sub', cl.name || ' · ' || sj.name, 'value', to_char(g.held_on, 'DD/MM'), 'href', '/erp/notes/' || g.id)), '[]')
        from grade_items g join classes cl on cl.id = g.class_id join subjects sj on sj.id = g.subject_id
        where g.status = 'open' and (g.class_id, g.subject_id) in (select class_id, subject_id from teaching_assignments where teacher_id = v_staff))));

  -- ─── Comptable ───
  elsif p_role = 'accountant' then
    select coalesce(sum(total), 0), coalesce(sum(paid), 0) into v_n, v_m from invoices where establishment_id = p_est and kind = 'invoice' and status <> 'cancelled';
    k := jsonb_build_array(
      app_private.kpi('Facturé', v_n, 'xof', 'année en cours', '/erp/finances/factures'),
      app_private.kpi('Encaissé', v_m, 'xof', null, '/erp/finances/paiements', 'good'),
      app_private.kpi('Recouvrement', round(100.0 * v_m / nullif(v_n, 0), 1), 'pct', 'encaissé / facturé'),
      app_private.kpi('Impayés échus', (select coalesce(sum(balance), 0) from invoices where establishment_id = p_est and balance > 0 and due_on < current_date and status <> 'cancelled'), 'xof', null, '/erp/finances/relances', 'bad'),
      app_private.kpi('Dépenses du mois', (select coalesce(sum(amount), 0) from expenses where establishment_id = p_est and status in ('approved', 'paid') and date_trunc('month', spent_on) = date_trunc('month', current_date)), 'xof', null, '/erp/finances/depenses'),
      app_private.kpi('Paiements en attente', (select count(*) from payments where establishment_id = p_est and status = 'pending'), 'int', 'Mobile Money', '/erp/finances/paiements'));
    c := jsonb_build_array(
      jsonb_build_object('title', 'Encaissements et dépenses par mois', 'kind', 'bar', 'format', 'xof', 'series', jsonb_build_array('Encaissé', 'Dépensé'),
        'data', (select coalesce(jsonb_agg(jsonb_build_object('label', to_char(z.mo, 'TMMon YY'), 'values', jsonb_build_array(z.inn, z.outt)) order by z.mo), '[]') from (
          select mo, (select coalesce(sum(amount), 0) from payments where establishment_id = p_est and status = 'confirmed' and date_trunc('month', confirmed_at) = mo) as inn,
                 (select coalesce(sum(amount), 0) from expenses where establishment_id = p_est and status in ('approved', 'paid') and date_trunc('month', spent_on) = mo) as outt
          from generate_series(date_trunc('month', current_date) - interval '5 months', date_trunc('month', current_date), interval '1 month') mo) z)),
      jsonb_build_object('title', 'Encaissements par moyen de paiement', 'kind', 'donut', 'format', 'xof', 'series', jsonb_build_array('Montant'),
        'data', (select coalesce(jsonb_agg(jsonb_build_object('label', case method when 'cash' then 'Espèces' when 'mobile_money' then 'Mobile Money' when 'bank' then 'Virement' when 'cheque' then 'Chèque' else 'Carte' end, 'values', jsonb_build_array(s)) order by s desc), '[]')
          from (select method, sum(amount) as s from payments where establishment_id = p_est and status = 'confirmed' group by 1) z)));
    l := jsonb_build_array(
      jsonb_build_object('title', 'Plus gros soldes échus', 'href', '/erp/finances/relances', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', z.full_name, 'sub', z.cnt || ' échéance(s)', 'value', z.s, 'format', 'xof', 'tone', 'bad', 'href', '/erp/eleves/' || z.id) order by z.s desc), '[]') from (
        select sr.id, sr.full_name, sum(i.balance) as s, count(*) as cnt from invoices i join student_records sr on sr.id = i.student_record_id
        where i.establishment_id = p_est and i.balance > 0 and i.due_on < current_date and i.status <> 'cancelled' group by sr.id, sr.full_name order by 3 desc limit 7) z)),
      jsonb_build_object('title', 'Dépenses à approuver', 'href', '/erp/finances/depenses', 'empty', 'Rien à approuver.', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', e.label, 'sub', to_char(e.spent_on, 'DD/MM/YYYY'), 'value', e.amount, 'format', 'xof')), '[]')
        from (select * from expenses where establishment_id = p_est and status = 'submitted' order by spent_on limit 6) e)));

  -- ─── Caisse ───
  elsif p_role = 'cashier' then
    select s.opening_amount + coalesce((select sum(case when direction = 'in' then amount else -amount end) from cash_movements where session_id = s.id), 0) into v_x
      from cash_sessions s where s.establishment_id = p_est and s.cashier_id = auth.uid() and s.status = 'open' limit 1;
    k := jsonb_build_array(
      app_private.kpi('Caisse attendue', v_x, 'xof', case when v_x is null then 'aucune caisse ouverte' else 'session ouverte' end, '/erp/finances/caisse', case when v_x is null then 'warn' else 'good' end),
      app_private.kpi('Encaissé aujourd''hui', (select coalesce(sum(amount), 0) from payments where establishment_id = p_est and status = 'confirmed' and confirmed_at::date = current_date), 'xof', null, '/erp/finances/paiements'),
      app_private.kpi('Reçus du jour', (select count(*) from payments where establishment_id = p_est and status = 'confirmed' and confirmed_at::date = current_date), 'int'),
      app_private.kpi('Mobile Money en attente', (select count(*) from payments where establishment_id = p_est and status = 'pending'), 'int', 'à rapprocher', '/erp/finances/paiements'));
    c := jsonb_build_array(jsonb_build_object('title', 'Encaissements, 14 derniers jours', 'kind', 'bar', 'format', 'xof', 'series', jsonb_build_array('Encaissé'),
      'data', (select coalesce(jsonb_agg(jsonb_build_object('label', to_char(d, 'DD/MM'), 'values', jsonb_build_array((select coalesce(sum(amount), 0) from payments where establishment_id = p_est and status = 'confirmed' and confirmed_at::date = d::date))) order by d), '[]')
        from generate_series(current_date - 13, current_date, interval '1 day') d)));
    l := jsonb_build_array(jsonb_build_object('title', 'Derniers encaissements', 'href', '/erp/finances/paiements', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', sr.full_name, 'sub', coalesce(p.number, '') || ' · ' || to_char(p.confirmed_at, 'DD/MM HH24:MI'), 'value', p.amount, 'format', 'xof', 'href', '/erp/finances/recu/' || p.id) order by p.confirmed_at desc), '[]')
      from (select * from payments where establishment_id = p_est and status = 'confirmed' order by confirmed_at desc limit 8) p join student_records sr on sr.id = p.student_record_id)));

  -- ─── Ressources humaines ───
  elsif p_role = 'hr' then
    k := jsonb_build_array(
      app_private.kpi('Personnel actif', (select count(*) from staff_records where establishment_id = p_est and status = 'active'), 'int', null, '/erp/rh/personnel'),
      app_private.kpi('Enseignants', (select count(*) from staff_records where establishment_id = p_est and status = 'active' and is_teacher), 'int'),
      app_private.kpi('Congés à décider', (select count(*) from leave_requests where establishment_id = p_est and status = 'submitted'), 'int', null, '/erp/rh/conges', 'accent'),
      app_private.kpi('Contrats à échéance', (select count(*) from contracts where establishment_id = p_est and status = 'active' and ends_on between current_date and current_date + 60), 'int', 'dans 60 jours', '/erp/rh/contrats'),
      app_private.kpi('Retards et absences', (select count(*) from staff_attendance where establishment_id = p_est and mark in ('late', 'absent') and on_date > current_date - 30), 'int', '30 derniers jours'));
    c := jsonb_build_array(jsonb_build_object('title', 'Masse salariale de base par catégorie', 'kind', 'hbar', 'format', 'xof', 'series', jsonb_build_array('Salaires de base'),
      'data', (select coalesce(jsonb_agg(jsonb_build_object('label', coalesce(category, 'Autre'), 'values', jsonb_build_array(s)) order by s desc), '[]')
        from (select category, sum(base_salary) as s from contracts where establishment_id = p_est and status = 'active' group by 1) z)));
    l := jsonb_build_array(jsonb_build_object('title', 'Demandes de congé', 'href', '/erp/rh/conges', 'empty', 'Aucune demande en attente.', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', sr.full_name, 'sub', to_char(q.starts_on, 'DD/MM') || ' → ' || to_char(q.ends_on, 'DD/MM') || coalesce(' · ' || q.reason, ''), 'value', q.kind)), '[]')
      from (select * from leave_requests where establishment_id = p_est and status = 'submitted' order by starts_on limit 6) q join staff_records sr on sr.id = q.staff_id)));

  -- ─── Paie ───
  elsif p_role = 'payroll' then
    k := (select jsonb_build_array(
      app_private.kpi('Dernière paie', r.gross_total, 'xof', coalesce(to_char(r.period, 'TMMonth YYYY'), 'aucune'), '/erp/paie'),
      app_private.kpi('Net versé', r.net_total, 'xof'),
      app_private.kpi('Charges patronales', r.employer_total, 'xof'),
      app_private.kpi('Bulletins', (select count(*) from payslips where run_id = r.id), 'int'),
      app_private.kpi('Avances demandées', (select count(*) from salary_advances where establishment_id = p_est and status = 'requested'), 'int', null, '/erp/paie/avances'))
      from (select null::int) d left join lateral (select * from payroll_runs where establishment_id = p_est order by period desc limit 1) r on true);
    c := jsonb_build_array(jsonb_build_object('title', 'Brut et net par période', 'kind', 'bar', 'format', 'xof', 'series', jsonb_build_array('Brut', 'Net'),
      'data', (select coalesce(jsonb_agg(jsonb_build_object('label', to_char(period, 'TMMon YY'), 'values', jsonb_build_array(gross_total, net_total)) order by period), '[]')
        from (select * from payroll_runs where establishment_id = p_est order by period desc limit 6) z)));

  -- ─── Bibliothèque ───
  elsif p_role = 'librarian' then
    k := jsonb_build_array(
      app_private.kpi('Ouvrages', (select count(*) from works where establishment_id = p_est and archived_at is null), 'int', null, '/erp/bibliotheque/ouvrages'),
      app_private.kpi('Exemplaires', (select count(*) from copies where establishment_id = p_est and status <> 'withdrawn'), 'int'),
      app_private.kpi('Prêts en cours', (select count(*) from loans where establishment_id = p_est and returned_on is null), 'int', null, '/erp/bibliotheque/prets', 'accent'),
      app_private.kpi('En retard', (select count(*) from loans where establishment_id = p_est and returned_on is null and due_on < current_date), 'int', null, '/erp/bibliotheque/prets', 'bad'),
      app_private.kpi('Réservations', (select count(*) from holds where establishment_id = p_est and status in ('waiting', 'ready')), 'int'));
    c := jsonb_build_array(jsonb_build_object('title', 'Prêts par catégorie', 'kind', 'hbar', 'format', 'int', 'series', jsonb_build_array('Prêts'),
      'data', (select coalesce(jsonb_agg(jsonb_build_object('label', coalesce(z.category, 'Autre'), 'values', jsonb_build_array(z.n)) order by z.n desc), '[]')
        from (select w.category, count(*) as n from loans lo join copies cp on cp.id = lo.copy_id join works w on w.id = cp.work_id where lo.establishment_id = p_est group by 1) z)));
    l := jsonb_build_array(jsonb_build_object('title', 'Retards', 'href', '/erp/bibliotheque/prets', 'empty', 'Aucun retard.', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', w.title, 'sub', coalesce(sr.full_name, st.full_name) || ' · ' || cp.barcode, 'value', (current_date - lo.due_on) || ' j', 'tone', 'bad') order by lo.due_on), '[]')
      from loans lo join copies cp on cp.id = lo.copy_id join works w on w.id = cp.work_id left join student_records sr on sr.id = lo.student_record_id left join staff_records st on st.id = lo.staff_id
      where lo.establishment_id = p_est and lo.returned_on is null and lo.due_on < current_date)));

  -- ─── Infirmerie ───
  elsif p_role = 'nurse' then
    k := jsonb_build_array(
      app_private.kpi('Passages', (select count(*) from infirmary_visits where establishment_id = p_est and visited_at > now() - interval '30 days'), 'int', '30 derniers jours', '/erp/sante/passages'),
      app_private.kpi('Accidents', (select count(*) from infirmary_visits where establishment_id = p_est and is_accident and visited_at > now() - interval '30 days'), 'int', '30 derniers jours', null, 'bad'),
      app_private.kpi('Élèves signalés', (select count(*) from medical_records where establishment_id = p_est and staff_alert), 'int', 'alerte au personnel', '/erp/sante/dossiers', 'accent'),
      app_private.kpi('Vaccins à prévoir', (select count(*) from vaccinations where establishment_id = p_est and next_due_on between current_date and current_date + 30), 'int', 'dans 30 jours'),
      app_private.kpi('Certificats en cours', (select count(*) from medical_certificates where establishment_id = p_est and coalesce(ends_on, current_date) >= current_date), 'int'));
    c := jsonb_build_array(jsonb_build_object('title', 'Motifs de passage', 'kind', 'hbar', 'format', 'int', 'series', jsonb_build_array('Passages'),
      'data', (select coalesce(jsonb_agg(jsonb_build_object('label', complaint, 'values', jsonb_build_array(n)) order by n desc), '[]')
        from (select complaint, count(*) as n from infirmary_visits where establishment_id = p_est group by 1 order by 2 desc limit 8) z)));
    l := jsonb_build_array(jsonb_build_object('title', 'Derniers passages', 'href', '/erp/sante/passages', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', sr.full_name, 'sub', v.complaint || coalesce(' · ' || v.care, ''), 'value', to_char(v.visited_at, 'DD/MM HH24:MI'), 'tone', case when v.is_accident then 'bad' end) order by v.visited_at desc), '[]')
      from (select * from infirmary_visits where establishment_id = p_est order by visited_at desc limit 8) v join student_records sr on sr.id = v.student_record_id)));

  -- ─── Sécurité ───
  elsif p_role = 'security_officer' then
    k := jsonb_build_array(
      app_private.kpi('Passages aujourd''hui', (select count(*) from access_events where establishment_id = p_est and happened_at::date = current_date and granted), 'int', null, '/erp/securite/scan'),
      app_private.kpi('Refus', (select count(*) from access_events where establishment_id = p_est and happened_at::date = current_date and not granted), 'int', 'aujourd''hui', null, 'bad'),
      app_private.kpi('Visiteurs présents', (select count(*) from visitors where establishment_id = p_est and status = 'inside'), 'int', null, '/erp/securite/visiteurs', 'accent'),
      app_private.kpi('Incidents ouverts', (select count(*) from security_incidents where establishment_id = p_est and status <> 'closed'), 'int', null, '/erp/securite/incidents'),
      app_private.kpi('Badges actifs', (select count(*) from badges where establishment_id = p_est and status = 'active'), 'int'));
    c := jsonb_build_array(jsonb_build_object('title', 'Passages par heure, aujourd''hui', 'kind', 'bar', 'format', 'int', 'series', jsonb_build_array('Entrées', 'Sorties'),
      'data', (select coalesce(jsonb_agg(jsonb_build_object('label', h || ' h', 'values', jsonb_build_array(
          (select count(*) from access_events where establishment_id = p_est and happened_at::date = current_date and direction = 'in' and extract(hour from happened_at) = h),
          (select count(*) from access_events where establishment_id = p_est and happened_at::date = current_date and direction = 'out' and extract(hour from happened_at) = h))) order by h), '[]')
        from generate_series(6, 18) h)));
    l := jsonb_build_array(jsonb_build_object('title', 'Visiteurs présents', 'href', '/erp/securite/visiteurs', 'empty', 'Personne en ce moment.', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', v.name, 'sub', v.purpose || coalesce(' · ' || v.visiting, ''), 'value', to_char(v.arrived_at, 'HH24:MI'))), '[]')
      from visitors v where v.establishment_id = p_est and v.status = 'inside')));

  -- ─── Services : transport, internat, cantine, stocks ───
  else
    k := jsonb_build_array(
      app_private.kpi('Élèves transportés', (select count(*) from route_students where establishment_id = p_est and status = 'active'), 'int', null, '/erp/transport/affectations'),
      app_private.kpi('Internes', (select count(*) from bed_assignments where establishment_id = p_est and status = 'active'), 'int', null, '/erp/internat/lits'),
      app_private.kpi('Sorties à valider', (select count(*) from outing_requests where establishment_id = p_est and status in ('submitted', 'guardian_approved')), 'int', null, '/erp/internat/sorties', 'accent'),
      app_private.kpi('Abonnés cantine', (select count(*) from meal_subscriptions where establishment_id = p_est and status = 'active'), 'int', null, '/erp/cantine/abonnements'),
      app_private.kpi('Articles sous le seuil', (select count(*) from stock_items where establishment_id = p_est and quantity <= alert_below), 'int', null, '/erp/patrimoine/stocks', 'bad'));
    c := jsonb_build_array(jsonb_build_object('title', 'Stock et seuil d''alerte', 'kind', 'hbar', 'format', 'dec', 'series', jsonb_build_array('En stock', 'Seuil'),
      'data', (select coalesce(jsonb_agg(jsonb_build_object('label', name, 'values', jsonb_build_array(quantity, alert_below)) order by quantity / nullif(alert_below, 0)), '[]')
        from (select * from stock_items where establishment_id = p_est and archived_at is null order by quantity / nullif(alert_below, 0) limit 8) z)));
    l := jsonb_build_array(
      jsonb_build_object('title', 'Échéances des véhicules', 'href', '/erp/transport/vehicules', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', v.plate, 'sub', coalesce(v.model, '') || ' · assurance ' || to_char(v.insurance_until, 'DD/MM/YYYY'), 'value', (least(v.insurance_until, v.inspection_until) - current_date) || ' j', 'tone', case when least(v.insurance_until, v.inspection_until) - current_date < 30 then 'bad' end)), '[]')
        from vehicles v where v.establishment_id = p_est and v.status <> 'retired')),
      jsonb_build_object('title', 'Menus à venir', 'href', '/erp/cantine/menus', 'rows', (select coalesce(jsonb_agg(jsonb_build_object('title', mn.main, 'sub', to_char(mn.on_date, 'TMDay DD/MM') || coalesce(' · allergènes : ' || mn.allergens, ''), 'value', mn.cost_per_meal, 'format', 'xof') order by mn.on_date), '[]')
        from (select * from menus where establishment_id = p_est and on_date >= current_date order by on_date limit 5) mn)));
  end if;
  return jsonb_build_object('role', p_role, 'kpis', k, 'charts', c, 'lists', l);
end $$;

revoke execute on function public.role_dashboard(uuid, text) from public, anon;
grant execute on function public.role_dashboard(uuid, text) to authenticated;
revoke execute on function app_private.kpi(text, numeric, text, text, text, text) from public, anon, authenticated;
