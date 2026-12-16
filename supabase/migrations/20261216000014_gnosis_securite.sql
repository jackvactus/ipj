-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — qui lit et qui écrit quoi. Chaque table métier passe par
-- app_private.secure : aucune ne reste sans politique.
-- ═══════════════════════════════════════════════════════════════════════════

insert into public.erp_modules (code, label, phase, position) values
  ('admissions', 'Admissions', 1, 1), ('scolarite', 'Scolarité', 1, 2), ('pedagogie', 'Pédagogie', 1, 3),
  ('emplois-du-temps', 'Emplois du temps', 2, 4), ('presences', 'Présences', 1, 5), ('notes', 'Examens et notes', 1, 6),
  ('finances', 'Finances', 1, 7), ('rh', 'Ressources humaines', 2, 8), ('paie', 'Paie', 3, 9),
  ('vie-scolaire', 'Vie scolaire', 2, 10), ('sante', 'Infirmerie', 2, 11), ('bibliotheque', 'Bibliothèque', 3, 12),
  ('transport', 'Transport', 3, 13), ('internat', 'Internat', 3, 14), ('cantine', 'Cantine', 3, 15),
  ('patrimoine', 'Stocks et patrimoine', 3, 16), ('communication', 'Communication', 1, 17), ('documents', 'Documents', 1, 18),
  ('evenements', 'Événements et clubs', 3, 19), ('anciens', 'Anciens et stages', 3, 20), ('securite', 'Accès et sécurité', 3, 21),
  ('analytique', 'Analytique', 2, 22), ('integrations', 'Intégrations', 2, 23), ('ia', 'Assistant', 4, 24), ('lms', 'Apprentissage en ligne', 0, 25);

insert into public.staff_roles (code, label, description, position) values
  ('admin', 'Administrateur', 'Tous les droits sur l''établissement', 0),
  ('director', 'Direction', 'Pilotage, validation finale, audit', 1),
  ('director_of_studies', 'Directeur des études', 'Structure, admissions, notes, conseils', 2),
  ('secretary', 'Secrétariat', 'Dossiers, pièces, attestations', 3),
  ('teacher', 'Enseignant', 'Appel, notes et cours de ses classes', 4),
  ('accountant', 'Comptable', 'Frais, factures, journaux, budgets', 5),
  ('cashier', 'Caissier', 'Encaissement et caisse du jour', 6),
  ('hr', 'Ressources humaines', 'Contrats, congés, présences du personnel', 7),
  ('payroll', 'Gestionnaire de paie', 'Éléments et bulletins de paie', 8),
  ('librarian', 'Bibliothécaire', 'Catalogue et prêts', 9),
  ('nurse', 'Infirmier', 'Dossier médical', 10),
  ('security_officer', 'Agent de sécurité', 'Accès et visiteurs', 11),
  ('service_staff', 'Services', 'Cantine, transport, internat', 12);

insert into public.capabilities (code, label, domain) values
  ('establishment.manage', 'Modifier la fiche établissement, les années et les modules', 'Paramètres'),
  ('settings.manage', 'Comptes, rôles, barèmes et modèles', 'Paramètres'),
  ('integrations.manage', 'Clés API, webhooks et passerelles de paiement', 'Paramètres'),
  ('audit.view', 'Lire le journal d''audit', 'Paramètres'),
  ('analytics.view', 'Voir les indicateurs de l''établissement', 'Pilotage'),
  ('academic.structure', 'Cycles, niveaux, classes, matières, salles', 'Scolarité'),
  ('admissions.manage', 'Candidatures, pièces et inscriptions', 'Scolarité'),
  ('students.manage', 'Dossiers élèves et affectations', 'Scolarité'),
  ('pedagogy.manage', 'Programmes, progressions et conseils', 'Scolarité'),
  ('timetable.manage', 'Emplois du temps, remplacements, réservations', 'Scolarité'),
  ('attendance.take', 'Faire l''appel de ses classes', 'Présences'),
  ('attendance.correct', 'Corriger un appel et traiter les justificatifs', 'Présences'),
  ('grades.enter', 'Saisir les notes de ses matières', 'Notes'),
  ('grades.validate', 'Valider les notes d''une classe', 'Notes'),
  ('grades.publish', 'Publier les bulletins', 'Notes'),
  ('documents.issue', 'Émettre attestations, certificats et cartes', 'Documents'),
  ('finance.configure', 'Types de frais, échéanciers, bourses', 'Finances'),
  ('finance.invoice', 'Émettre et annuler par avoir', 'Finances'),
  ('finance.collect', 'Encaisser et éditer un reçu', 'Finances'),
  ('finance.refund', 'Rembourser', 'Finances'),
  ('finance.accounting', 'Journaux, budgets, dépenses', 'Finances'),
  ('hr.manage', 'Personnel, contrats, congés', 'Ressources humaines'),
  ('payroll.manage', 'Paie', 'Ressources humaines'),
  ('health.access', 'Dossier médical', 'Services'),
  ('discipline.manage', 'Incidents, sanctions, convocations', 'Services'),
  ('library.manage', 'Catalogue et prêts', 'Services'),
  ('transport.manage', 'Lignes, véhicules, affectations', 'Services'),
  ('boarding.manage', 'Chambres et sorties', 'Services'),
  ('canteen.manage', 'Menus et abonnements', 'Services'),
  ('inventory.manage', 'Stocks, achats, patrimoine', 'Services'),
  ('events.manage', 'Événements, clubs et activités', 'Services'),
  ('alumni.manage', 'Anciens, entreprises et stages', 'Services'),
  ('access.manage', 'Badges, entrées et visiteurs', 'Services'),
  ('communications.send', 'Circulaires, messages et campagnes', 'Communication');

insert into public.role_capabilities (role, capability)
select r.role, c.capability from (values
  ('director', '{establishment.manage,settings.manage,audit.view,analytics.view,academic.structure,admissions.manage,students.manage,pedagogy.manage,timetable.manage,attendance.correct,grades.validate,grades.publish,documents.issue,finance.configure,finance.accounting,hr.manage,discipline.manage,events.manage,alumni.manage,communications.send,inventory.manage}'::text[]),
  ('director_of_studies', '{analytics.view,academic.structure,admissions.manage,students.manage,pedagogy.manage,timetable.manage,attendance.take,attendance.correct,grades.enter,grades.validate,grades.publish,documents.issue,discipline.manage,events.manage,communications.send}'),
  ('secretary', '{admissions.manage,students.manage,attendance.correct,documents.issue,communications.send,alumni.manage,events.manage}'),
  ('teacher', '{attendance.take,grades.enter}'),
  ('accountant', '{finance.configure,finance.invoice,finance.collect,finance.refund,finance.accounting,inventory.manage}'),
  ('cashier', '{finance.collect}'),
  ('hr', '{hr.manage}'), ('payroll', '{payroll.manage}'), ('librarian', '{library.manage}'), ('nurse', '{health.access}'),
  ('security_officer', '{access.manage}'), ('service_staff', '{transport.manage,boarding.manage,canteen.manage,inventory.manage}')
) as r (role, caps) cross join lateral unnest(r.caps) as c (capability);

-- ─── Liens personnels ─────────────────────────────────────────────────────
create function public.my_students() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select s.id from student_records s join persons p on p.id = s.person_id
  where p.profile_id = auth.uid() and s.establishment_id in (select my_establishments())
  union
  select g.student_record_id from guardian_links g join persons p on p.id = g.guardian_person_id
  where p.profile_id = auth.uid() and g.archived_at is null and g.establishment_id in (select my_establishments());
$$;

create function public.my_persons() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select p.id from persons p where p.profile_id = auth.uid()
  union select s.person_id from student_records s where s.id in (select my_students());
$$;

create function public.my_staff_ids() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select s.id from staff_records s join persons p on p.id = s.person_id
  where p.profile_id = auth.uid() and s.status in ('active', 'on_leave') and s.establishment_id in (select my_staff_establishments());
$$;

-- Couples classe et matière enseignés par l'utilisateur.
create function public.my_teaching() returns table (class_id uuid, subject_id uuid)
language sql stable security definer set search_path = public, pg_temp as $$
  select a.class_id, a.subject_id from teaching_assignments a where a.archived_at is null and a.teacher_id in (select my_staff_ids());
$$;

create function public.my_homerooms() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select c.id from classes c where c.homeroom_teacher_id in (select my_staff_ids());
$$;

create function public.my_taught_classes() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select t.class_id from my_teaching() t union select my_homerooms();
$$;

create function public.my_taught_students() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select e.student_record_id from enrollments e where e.class_id in (select my_taught_classes()) and e.status in ('enrolled', 'suspended');
$$;

create function public.my_family_classes() returns setof uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select e.class_id from enrollments e where e.student_record_id in (select my_students());
$$;

create function public.payslip_is_final(p_run uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from payroll_runs where id = p_run and status <> 'draft');
$$;

do $$
declare f text;
begin
  foreach f in array array['my_students()','my_persons()','my_staff_ids()','my_teaching()','my_homerooms()','my_taught_classes()','my_taught_students()','my_family_classes()','payslip_is_final(uuid)'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ─── Tables ───────────────────────────────────────────────────────────────
do $$
declare
  eleve text := 'student_record_id in (select public.my_students())';
  t text;
  who_students text[] := '{students.manage,admissions.manage,grades.validate,grades.publish,finance.invoice,finance.collect,health.access,discipline.manage,library.manage,transport.manage,boarding.manage,canteen.manage,access.manage,documents.issue,analytics.view,events.manage,alumni.manage}';
  fin_read text[] := '{finance.invoice,finance.collect,finance.accounting,analytics.view}';
begin
  -- Structure : visible par tous les comptes de l'établissement.
  foreach t in array array['campuses','academic_years','cycles','levels','terms','departments','programs','rooms','subjects','classes'] loop
    perform app_private.secure(t, null, '{academic.structure}');
  end loop;
  foreach t in array array['program_subjects','teaching_assignments'] loop
    perform app_private.secure(t, null, '{academic.structure}', null, false, true);
  end loop;
  perform app_private.secure('grading_schemes', null, '{settings.manage,academic.structure}');
  perform app_private.secure('calendar_days', null, '{academic.structure,events.manage}', null, false, true);
  perform app_private.secure('syllabus_units', null, '{pedagogy.manage}', null, false, true);
  foreach t in array array['bell_slots','timetable_entries','substitutions'] loop
    perform app_private.secure(t, null, '{timetable.manage}', null, false, true);
  end loop;
  perform app_private.secure('teacher_unavailabilities', '{timetable.manage,hr.manage}', '{timetable.manage}', 'teacher_id in (select public.my_staff_ids())', false, true);
  perform app_private.secure('room_bookings', '{staff}', '{timetable.manage,events.manage}');

  -- Personnes et élèves.
  perform app_private.secure('persons', '{students.manage,admissions.manage,hr.manage,finance.invoice,communications.send,access.manage,documents.issue}',
    '{students.manage,hr.manage}', 'id in (select public.my_persons())');
  perform app_private.secure('staff_records', '{staff}', '{hr.manage}');
  perform app_private.secure('student_records', who_students, '{students.manage}',
    'id in (select public.my_students()) or id in (select public.my_taught_students())');
  perform app_private.secure('enrollments', who_students, null, eleve || ' or class_id in (select public.my_taught_classes())');
  perform app_private.secure('enrollment_events', '{students.manage,analytics.view}');
  perform app_private.secure('guardian_links', '{students.manage,admissions.manage,finance.invoice,discipline.manage,communications.send,access.manage,boarding.manage}', '{students.manage}', eleve, false, true);
  perform app_private.secure('emergency_contacts', '{students.manage,health.access,access.manage,boarding.manage}', '{students.manage}', eleve, false, true);
  perform app_private.secure('student_needs', '{students.manage,pedagogy.manage}', '{students.manage}', eleve || ' or (visible_to_teachers and student_record_id in (select public.my_taught_students()))', true);
  perform app_private.secure('student_files', '{students.manage}', '{students.manage}', eleve);

  -- Admissions.
  perform app_private.secure('admission_campaigns', '{staff}', '{admissions.manage}');
  perform app_private.secure('applications', '{admissions.manage}', '{admissions.manage}');
  perform app_private.secure('application_documents', '{admissions.manage}', '{admissions.manage}');
  perform app_private.secure('application_events', '{admissions.manage}');

  -- Pédagogie. L'enseignant tient le cahier de texte de ses cours.
  perform app_private.secure('lesson_logs', '{pedagogy.manage,analytics.view}', '{pedagogy.manage}',
    'class_id in (select public.my_family_classes()) or class_id in (select public.my_taught_classes())');
  perform app_private.secure('class_councils', '{pedagogy.manage,grades.validate}', '{pedagogy.manage}', 'class_id in (select public.my_homerooms())');
  perform app_private.secure('council_decisions', '{pedagogy.manage,grades.validate}', '{pedagogy.manage}');

  -- Présences et notes : écriture par fonctions transactionnelles seulement.
  perform app_private.secure('attendance_sheets', '{attendance.correct,students.manage,analytics.view}', null,
    'class_id in (select public.my_taught_classes()) or (status = ''closed'' and class_id in (select public.my_family_classes()))');
  perform app_private.secure('attendance_entries', '{attendance.correct,students.manage,analytics.view}', null,
    'exists (select 1 from public.attendance_sheets s where s.id = sheet_id and (s.class_id in (select public.my_taught_classes()) or (s.status = ''closed'' and student_record_id in (select public.my_students()))))');
  perform app_private.secure('absence_justifications', '{attendance.correct,students.manage}', null, eleve);
  perform app_private.secure('grade_items', '{grades.validate,grades.publish}', null,
    '(class_id, subject_id) in (select t.class_id, t.subject_id from public.my_teaching() t) or class_id in (select public.my_homerooms()) or (status = ''validated'' and class_id in (select public.my_family_classes()))');
  perform app_private.secure('grade_entries', '{grades.validate,grades.publish}', null,
    'exists (select 1 from public.grade_items i where i.id = grade_item_id and ((i.class_id, i.subject_id) in (select t.class_id, t.subject_id from public.my_teaching() t) or i.class_id in (select public.my_homerooms()) or (i.status = ''validated'' and student_record_id in (select public.my_students()))))');
  perform app_private.secure('grade_revisions', '{grades.validate,audit.view}');
  perform app_private.secure('subject_remarks', '{grades.validate,grades.publish}', null,
    '(class_id, subject_id) in (select t.class_id, t.subject_id from public.my_teaching() t) or class_id in (select public.my_homerooms())');
  perform app_private.secure('report_cards', '{grades.validate,grades.publish,students.manage,documents.issue,analytics.view}', null,
    eleve || ' or class_id in (select public.my_homerooms())');

  -- Finances.
  perform app_private.secure('ledger_accounts', '{finance.accounting,finance.configure}', '{finance.accounting}');
  perform app_private.secure('cost_centers', '{staff}', '{finance.accounting}');
  perform app_private.secure('fee_types', '{staff}', '{finance.configure}');
  perform app_private.secure('fee_plans', '{staff}', '{finance.configure}');
  perform app_private.secure('fee_plan_lines', '{staff}', '{finance.configure}', null, false, true);
  perform app_private.secure('scholarships', '{finance.configure,finance.invoice,students.manage}', '{finance.configure}', eleve);
  foreach t in array array['invoices','payments'] loop perform app_private.secure(t, fin_read, null, eleve); end loop;
  perform app_private.secure('invoice_lines', fin_read, null, 'exists (select 1 from public.invoices i where i.id = invoice_id and i.student_record_id in (select public.my_students()))');
  perform app_private.secure('payment_allocations', fin_read, null, 'exists (select 1 from public.payments p where p.id = payment_id and p.student_record_id in (select public.my_students()))');
  perform app_private.secure('refunds', '{finance.refund,finance.accounting}');
  perform app_private.secure('cash_sessions', '{finance.accounting}', null, 'cashier_id = (select auth.uid())');
  perform app_private.secure('cash_movements', '{finance.accounting}', null, 'exists (select 1 from public.cash_sessions s where s.id = session_id and s.cashier_id = (select auth.uid()))');
  perform app_private.secure('reminders', fin_read);
  perform app_private.secure('journal_entries', '{finance.accounting}');
  perform app_private.secure('journal_lines', '{finance.accounting}');
  perform app_private.secure('suppliers', '{finance.accounting,inventory.manage}', '{finance.accounting,inventory.manage}');
  perform app_private.secure('purchase_orders', '{finance.accounting,inventory.manage}', '{finance.accounting,inventory.manage}');
  perform app_private.secure('expenses', '{finance.accounting}', '{finance.accounting}');
  perform app_private.secure('budgets', '{finance.accounting,analytics.view}', '{finance.accounting}');

  -- Personnel et paie.
  perform app_private.secure('contracts', '{hr.manage,payroll.manage}', '{hr.manage}', 'staff_id in (select public.my_staff_ids())', true);
  perform app_private.secure('leave_requests', '{hr.manage,timetable.manage}', '{hr.manage}', 'staff_id in (select public.my_staff_ids())');
  perform app_private.secure('staff_attendance', '{hr.manage,payroll.manage}', '{hr.manage}', 'staff_id in (select public.my_staff_ids())');
  perform app_private.secure('staff_evaluations', '{hr.manage}', '{hr.manage}', 'staff_id in (select public.my_staff_ids())', true);
  perform app_private.secure('staff_trainings', '{hr.manage}', '{hr.manage}', 'staff_id in (select public.my_staff_ids())');
  perform app_private.secure('staff_sanctions', '{hr.manage}', '{hr.manage}', null, true);
  perform app_private.secure('payroll_components', '{payroll.manage}', '{payroll.manage}');
  perform app_private.secure('staff_pay_items', '{payroll.manage}', '{payroll.manage}', null, true);
  perform app_private.secure('salary_advances', '{payroll.manage}', '{payroll.manage}', 'staff_id in (select public.my_staff_ids())');
  perform app_private.secure('payroll_runs', '{payroll.manage}');
  perform app_private.secure('payslips', '{payroll.manage}', null, 'staff_id in (select public.my_staff_ids()) and public.payslip_is_final(run_id)', true);
  perform app_private.secure('payslip_lines', '{payroll.manage}', null, 'exists (select 1 from public.payslips p where p.id = payslip_id)', true);

  -- Vie scolaire.
  perform app_private.secure('behavior_events', '{discipline.manage}', '{discipline.manage}', '(visible_to_family and ' || eleve || ') or student_record_id in (select public.my_taught_students())');
  perform app_private.secure('summons', '{discipline.manage}', '{discipline.manage}', eleve);
  perform app_private.secure('complaints', '{discipline.manage}', '{discipline.manage}');

  -- Santé : journal sans valeurs, aucun autre rôle que l'infirmerie.
  foreach t in array array['medical_records','infirmary_visits','vaccinations','medical_certificates'] loop
    perform app_private.secure(t, '{health.access}', '{health.access}', null, true);
  end loop;

  -- Services.
  perform app_private.secure('works', null, '{library.manage}');
  perform app_private.secure('copies', null, '{library.manage}');
  perform app_private.secure('loans', '{library.manage}', null, eleve || ' or staff_id in (select public.my_staff_ids())');
  perform app_private.secure('holds', '{library.manage}', '{library.manage}', eleve);
  foreach t in array array['vehicles','transport_routes','route_stops'] loop perform app_private.secure(t, null, '{transport.manage}'); end loop;
  perform app_private.secure('route_students', '{transport.manage}', '{transport.manage}', eleve);
  perform app_private.secure('vehicle_logs', '{transport.manage,finance.accounting}', '{transport.manage}');
  perform app_private.secure('dorm_rooms', '{staff}', '{boarding.manage}');
  perform app_private.secure('bed_assignments', '{boarding.manage}', '{boarding.manage}', eleve);
  perform app_private.secure('outing_requests', '{boarding.manage,access.manage}', '{boarding.manage}', eleve);
  perform app_private.secure('stock_items', '{inventory.manage,canteen.manage}', '{inventory.manage,canteen.manage}');
  perform app_private.secure('stock_moves', '{inventory.manage,canteen.manage}', '{inventory.manage,canteen.manage}');
  perform app_private.secure('assets', '{inventory.manage,finance.accounting}', '{inventory.manage}');
  perform app_private.secure('purchase_requests', '{staff}', '{inventory.manage,finance.accounting}');
  perform app_private.secure('menus', null, '{canteen.manage}');
  perform app_private.secure('meal_subscriptions', '{canteen.manage}', '{canteen.manage}', eleve);
  perform app_private.secure('meal_servings', '{canteen.manage}', '{canteen.manage}', eleve);

  -- Communication et documents.
  perform app_private.secure('message_templates', '{communications.send,settings.manage}', '{communications.send,settings.manage}');
  perform app_private.secure('notification_jobs', '{communications.send}', null, 'person_id in (select public.my_persons())');
  perform app_private.secure('circulars', '{communications.send}', '{communications.send}',
    'status = ''published'' and ((audience <> ''personnel'' and establishment_id in (select public.my_establishments())) or establishment_id in (select public.my_staff_establishments()))');
  perform app_private.secure('appointments', '{communications.send,students.manage}', '{communications.send,students.manage}', 'person_id in (select public.my_persons())');
  perform app_private.secure('polls', '{staff}', '{communications.send}', 'audience <> ''personnel'' and establishment_id in (select public.my_establishments())');
  perform app_private.secure('poll_votes', '{communications.send}', null, 'person_id in (select public.my_persons())');
  perform app_private.secure('issued_documents', '{documents.issue,audit.view}', null, eleve || ' or staff_id in (select public.my_staff_ids())');
  perform app_private.secure('document_requests', '{documents.issue}', '{documents.issue}', eleve);
  perform app_private.secure('archive_files', '{documents.issue,audit.view}', '{documents.issue}');

  -- Événements, anciens, accès.
  perform app_private.secure('events', '{staff}', '{events.manage}', 'open_to_families and status <> ''draft'' and establishment_id in (select public.my_establishments())');
  perform app_private.secure('event_registrations', '{events.manage}', '{events.manage}', eleve);
  perform app_private.secure('clubs', null, '{events.manage}');
  perform app_private.secure('club_members', '{events.manage}', '{events.manage}', eleve, false, true);
  perform app_private.secure('alumni_profiles', '{alumni.manage}', '{alumni.manage}');
  perform app_private.secure('companies', '{alumni.manage}', '{alumni.manage}');
  perform app_private.secure('internships', '{alumni.manage,pedagogy.manage}', '{alumni.manage}', eleve);
  perform app_private.secure('job_offers', null, '{alumni.manage}');
  foreach t in array array['badges','visitors','security_incidents'] loop perform app_private.secure(t, '{access.manage}', '{access.manage}'); end loop;
  perform app_private.secure('access_events', '{access.manage}', null, 'person_id in (select public.my_persons())');

  -- IA et intégrations.
  perform app_private.secure('ai_suggestions', '{grades.validate,analytics.view}', null, 'created_by = (select auth.uid())');
  perform app_private.secure('api_keys', '{integrations.manage}');
  perform app_private.secure('webhook_endpoints', '{integrations.manage}', '{integrations.manage}', null, true, true);
  perform app_private.secure('webhook_deliveries', '{integrations.manage}');
  perform app_private.secure('payment_gateways', '{integrations.manage}', null, null, true);
  perform app_private.secure('custom_fields', '{staff}', '{settings.manage}');
  perform app_private.secure('custom_values', '{students.manage,hr.manage,admissions.manage}', '{students.manage,hr.manage,admissions.manage}');
end $$;

-- L'empreinte d'une clé API ne sort jamais de la base, même pour un administrateur.
revoke select on public.api_keys from authenticated;
grant select (id, establishment_id, name, prefix, scopes, expires_on, last_used_at, status, created_at, updated_at, archived_at) on public.api_keys to authenticated;
revoke select on public.payment_gateways from authenticated;
grant select (id, establishment_id, provider, merchant_label, status, created_at, updated_at, archived_at) on public.payment_gateways to authenticated;

-- L'enseignant écrit le cahier de texte de ses propres cours.
create policy lesson_logs_enseignant_ajout on public.lesson_logs for insert to authenticated
  with check ((class_id, subject_id) in (select t.class_id, t.subject_id from public.my_teaching() t));
create policy lesson_logs_enseignant_maj on public.lesson_logs for update to authenticated
  using ((class_id, subject_id) in (select t.class_id, t.subject_id from public.my_teaching() t))
  with check ((class_id, subject_id) in (select t.class_id, t.subject_id from public.my_teaching() t));
-- Tout le personnel peut demander un achat ; l'approbation reste réservée.
create policy purchase_requests_personnel on public.purchase_requests for insert to authenticated
  with check (establishment_id in (select public.my_staff_establishments()) and status = 'submitted');

-- ─── LMS : rattachement facultatif à un établissement ─────────────────────
alter table public.formations
  add column establishment_id uuid references public.establishments (id),
  add column program_id uuid references public.programs (id),
  add column subject_id uuid references public.subjects (id);
create index formations_establishment_idx on public.formations (establishment_id);
create policy formations_cloison on public.formations as restrictive for select to authenticated
  using (establishment_id is null or public.is_admin() or establishment_id in (select public.my_establishments()));
create policy modules_cloison on public.modules as restrictive for select to authenticated
  using (formation_id in (select f.id from public.formations f));

create table public.formation_classes (
  formation_id uuid not null references public.formations (id) on delete cascade,
  class_id uuid not null references public.classes (id), primary key (formation_id, class_id)
);
create index formation_classes_class_idx on public.formation_classes (class_id);
alter table public.formation_classes enable row level security;
revoke all on public.formation_classes from anon;
create policy formation_classes_lecture on public.formation_classes for select to authenticated
  using (class_id in (select c.id from public.classes c));

-- ─── Fichiers : un dossier par établissement, l'infirmerie à part ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('student-files', 'student-files', false, 8388608, '{application/pdf,image/jpeg,image/png,image/webp}'),
  ('application-files', 'application-files', false, 5242880, '{application/pdf,image/jpeg,image/png}'),
  ('medical-files', 'medical-files', false, 8388608, '{application/pdf,image/jpeg,image/png}')
on conflict (id) do nothing;

create function public.file_establishment(p_name text) returns uuid language sql immutable set search_path = public, pg_temp as $$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then split_part(p_name, '/', 1)::uuid end;
$$;
create policy student_files_lecture on storage.objects for select to authenticated
  using (bucket_id = 'student-files' and (public.file_establishment(name) in (select public.est_with('{students.manage,admissions.manage,hr.manage,documents.issue}'))
    or split_part(name, '/', 2) in (select x::text from public.my_students() x)));
create policy student_files_ajout on storage.objects for insert to authenticated
  with check (bucket_id = 'student-files' and (public.file_establishment(name) in (select public.est_with('{students.manage,hr.manage,documents.issue,finance.accounting}'))
    or (split_part(name, '/', 2) in (select x::text from public.my_students() x) and public.file_establishment(name) in (select public.my_establishments()))));
create policy medical_files on storage.objects for all to authenticated
  using (bucket_id = 'medical-files' and public.file_establishment(name) in (select public.est_with('{health.access}')))
  with check (bucket_id = 'medical-files' and public.file_establishment(name) in (select public.est_with('{health.access}')));
