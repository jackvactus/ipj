-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — services de l'établissement : vie scolaire, santé, bibliothèque,
-- transport, internat, cantine, patrimoine, communication, documents,
-- événements, anciens, accès, intégrations, IA.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── Vie scolaire ─────────────────────────────────────────────────────────
create table public.behavior_events (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  kind text not null check (kind in ('observation', 'incident', 'avertissement', 'sanction', 'exclusion_temporaire', 'mediation', 'recompense')),
  title text not null, description text, happened_on date not null default current_date,
  points smallint not null default 0 check (points between -20 and 20),
  measure text, starts_on date, ends_on date check (ends_on >= starts_on),
  status text not null default 'open' check (status in ('open', 'in_progress', 'closed')),
  visible_to_family boolean not null default false
);
create table public.summons (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  title text not null, reason text not null, meets_at timestamptz not null, place text,
  kind text not null default 'parents' check (kind in ('parents', 'conseil_discipline', 'mediation')),
  outcome text, status text not null default 'sent' check (status in ('sent', 'attended', 'missed', 'cancelled'))
);
create table public.complaints (
  like app_private.base including all,
  title text not null, description text not null, author_name text, received_on date not null default current_date,
  answer text, status text not null default 'open' check (status in ('open', 'in_progress', 'closed'))
);

-- ─── Santé : confidentiel ─────────────────────────────────────────────────
create table public.medical_records (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  blood_group text check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  allergies text, history text, treatments text, doctor_name text, doctor_phone text,
  emergency_consent boolean not null default false,
  staff_alert boolean not null default false,
  unique (establishment_id, student_record_id)
);
create table public.infirmary_visits (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  visited_at timestamptz not null default now(), complaint text not null, care text, medication text,
  is_accident boolean not null default false,
  outcome text not null default 'retour_classe' check (outcome in ('retour_classe', 'repos', 'famille', 'hopital'))
);
create table public.vaccinations (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  vaccine text not null, given_on date not null, next_due_on date, batch text
);
create table public.medical_certificates (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  label text not null, starts_on date not null, ends_on date, restrictions text
);

-- ─── Bibliothèque ─────────────────────────────────────────────────────────
create table public.works (
  like app_private.base including all,
  title text not null, authors text not null, publisher text, published_year smallint,
  isbn text, category text not null default 'Manuel', language text not null default 'Français',
  shelf text, summary text, digital_url text check (digital_url ~ '^https://')
);
create table public.copies (
  like app_private.base including all,
  work_id uuid not null references public.works (id), barcode text not null,
  condition text not null default 'bon' check (condition in ('neuf', 'bon', 'use', 'abime')),
  status text not null default 'available' check (status in ('available', 'loaned', 'lost', 'withdrawn')),
  unique (establishment_id, barcode)
);
create table public.loans (
  like app_private.base including all,
  copy_id uuid not null references public.copies (id),
  student_record_id uuid references public.student_records (id), staff_id uuid references public.staff_records (id),
  loaned_on date not null default current_date, due_on date not null, returned_on date,
  penalty bigint not null default 0 check (penalty >= 0), outcome text check (outcome in ('rendu', 'abime', 'perdu')),
  check (num_nonnulls(student_record_id, staff_id) = 1)
);
create unique index loans_open_idx on public.loans (copy_id) where returned_on is null;
create table public.holds (
  like app_private.base including all,
  work_id uuid not null references public.works (id), student_record_id uuid not null references public.student_records (id),
  status text not null default 'waiting' check (status in ('waiting', 'ready', 'fulfilled', 'cancelled'))
);

-- ─── Transport ────────────────────────────────────────────────────────────
create table public.vehicles (
  like app_private.base including all,
  plate text not null, model text, seats integer not null check (seats > 0),
  driver_name text, driver_phone text, attendant_name text,
  insurance_until date, inspection_until date, last_latitude numeric(9, 6), last_longitude numeric(9, 6), last_seen_at timestamptz,
  status text not null default 'active' check (status in ('active', 'maintenance', 'retired')),
  unique (establishment_id, plate)
);
create table public.transport_routes (
  like app_private.base including all,
  vehicle_id uuid references public.vehicles (id), name text not null, departure time, return_at time,
  monthly_fee bigint not null default 0 check (monthly_fee >= 0)
);
create table public.route_stops (
  like app_private.base including all,
  route_id uuid not null references public.transport_routes (id), name text not null,
  pickup_at time, position smallint not null default 1
);
create table public.route_students (
  like app_private.base including all,
  route_id uuid not null references public.transport_routes (id), stop_id uuid references public.route_stops (id),
  student_record_id uuid not null references public.student_records (id),
  starts_on date not null default current_date, status text not null default 'active' check (status in ('active', 'ended'))
);
create unique index route_students_active_idx on public.route_students (student_record_id) where status = 'active';
create table public.vehicle_logs (
  like app_private.base including all,
  vehicle_id uuid not null references public.vehicles (id),
  kind text not null check (kind in ('carburant', 'entretien', 'assurance', 'incident', 'visite_technique')),
  on_date date not null default current_date, odometer integer, quantity numeric(8, 2),
  amount bigint not null default 0 check (amount >= 0), notes text
);

-- ─── Internat ─────────────────────────────────────────────────────────────
create table public.dorm_rooms (
  like app_private.base including all,
  building text not null, name text not null, floor smallint, gender text not null default 'M' check (gender in ('F', 'M')),
  beds integer not null check (beds between 1 and 60), supervisor_id uuid references public.staff_records (id),
  condition text not null default 'bon' check (condition in ('bon', 'a_reparer', 'hors_service')),
  unique (establishment_id, building, name)
);
create table public.bed_assignments (
  like app_private.base including all,
  dorm_room_id uuid not null references public.dorm_rooms (id), bed_number smallint not null check (bed_number > 0),
  student_record_id uuid not null references public.student_records (id),
  starts_on date not null default current_date, ends_on date,
  status text not null default 'active' check (status in ('active', 'ended'))
);
create unique index bed_assignments_bed_idx on public.bed_assignments (dorm_room_id, bed_number) where status = 'active';
create unique index bed_assignments_student_idx on public.bed_assignments (student_record_id) where status = 'active';
create table public.outing_requests (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  reason text not null, leaves_at timestamptz not null, returns_at timestamptz not null check (returns_at > leaves_at),
  escort_name text, guardian_approved_at timestamptz, left_at timestamptz, back_at timestamptz,
  status text not null default 'submitted' check (status in ('submitted', 'guardian_approved', 'approved', 'rejected', 'out', 'returned'))
);

-- Une ligne de bus ou une chambre pleine refuse l'affectation suivante.
create function app_private.check_capacity() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_max integer; v_now integer; v_sex text; v_gender text;
begin
  if new.status <> 'active' then return new; end if;
  if tg_table_name = 'route_students' then
    select v.seats into v_max from transport_routes r join vehicles v on v.id = r.vehicle_id where r.id = new.route_id for update of r;
    select count(*) into v_now from route_students where route_id = new.route_id and status = 'active' and id <> new.id;
    if v_max is not null and v_now >= v_max then raise exception 'Le véhicule de cette ligne est complet (% places)', v_max using errcode = 'P0001'; end if;
  else
    select beds, gender into v_max, v_gender from dorm_rooms where id = new.dorm_room_id for update;
    if new.bed_number > v_max then raise exception 'Cette chambre n''a que % lits', v_max using errcode = 'P0001'; end if;
    select p.sex into v_sex from student_records s join persons p on p.id = s.person_id where s.id = new.student_record_id;
    if v_sex is not null and v_sex <> v_gender then raise exception 'Cette chambre est réservée à l''autre internat' using errcode = 'P0001'; end if;
  end if;
  return new;
end $$;
create trigger c_capacite before insert or update on public.route_students for each row execute function app_private.check_capacity();
create trigger c_capacite before insert or update on public.bed_assignments for each row execute function app_private.check_capacity();

-- ─── Patrimoine et stocks ─────────────────────────────────────────────────
create table public.stock_items (
  like app_private.base including all,
  code text not null, name text not null,
  category text not null default 'fournitures' check (category in ('fournitures', 'bureau', 'informatique', 'pedagogique', 'laboratoire', 'sport', 'alimentaire', 'entretien')),
  unit text not null default 'unité', quantity numeric(12, 2) not null default 0 check (quantity >= 0),
  alert_below numeric(12, 2) not null default 0, unit_cost bigint not null default 0, storage text, supplier_id uuid references public.suppliers (id),
  unique (establishment_id, code)
);
create table public.stock_moves (
  like app_private.base including all,
  stock_item_id uuid not null references public.stock_items (id),
  direction text not null check (direction in ('entree', 'sortie', 'perte', 'inventaire')),
  quantity numeric(12, 2) not null check (quantity >= 0), on_date date not null default current_date,
  recipient text, reference text
);
-- Le stock n'est jamais saisi : il découle des mouvements, et ne passe pas sous zéro.
create function app_private.apply_stock_move() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v numeric;
begin
  if tg_op = 'UPDATE' then raise exception 'Un mouvement ne se modifie pas : saisissez un mouvement inverse' using errcode = 'P0001'; end if;
  select quantity into v from stock_items where id = new.stock_item_id for update;
  v := case new.direction when 'entree' then v + new.quantity when 'inventaire' then new.quantity else v - new.quantity end;
  if v < 0 then raise exception 'Stock insuffisant' using errcode = 'P0001'; end if;
  update stock_items set quantity = v where id = new.stock_item_id;
  return new;
end $$;
create trigger c_stock before insert or update on public.stock_moves for each row execute function app_private.apply_stock_move();

create table public.assets (
  like app_private.base including all,
  tag text not null, name text not null, serial_number text,
  category text not null default 'informatique' check (category in ('informatique', 'mobilier', 'laboratoire', 'sport', 'vehicule', 'batiment', 'autre')),
  acquired_on date, cost bigint check (cost >= 0), lifetime_years smallint check (lifetime_years between 1 and 50),
  room_id uuid references public.rooms (id), holder_id uuid references public.staff_records (id),
  condition text not null default 'bon' check (condition in ('neuf', 'bon', 'a_reparer', 'reforme')),
  unique (establishment_id, tag)
);
create table public.purchase_requests (
  like app_private.base including all,
  title text not null, details text, estimated_amount bigint check (estimated_amount >= 0), needed_on date,
  status text not null default 'submitted' check (status in ('submitted', 'approved', 'rejected', 'ordered')), review_note text
);

-- ─── Cantine ──────────────────────────────────────────────────────────────
create table public.menus (
  like app_private.base including all,
  on_date date not null, service text not null default 'dejeuner' check (service in ('petit_dejeuner', 'dejeuner', 'diner')),
  starter text, main text not null, dessert text, allergens text, cost_per_meal bigint check (cost_per_meal >= 0),
  unique (establishment_id, on_date, service)
);
create table public.meal_subscriptions (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  formula text not null default 'mensuel' check (formula in ('mensuel', 'trimestriel', 'ticket')),
  diet text not null default 'standard' check (diet in ('standard', 'sans_porc', 'vegetarien', 'sans_arachide', 'sans_lactose', 'autre')),
  starts_on date not null default current_date, ends_on date, status text not null default 'active' check (status in ('active', 'ended'))
);
create unique index meal_subscriptions_active_idx on public.meal_subscriptions (student_record_id) where status = 'active';
create table public.meal_servings (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id), on_date date not null default current_date,
  service text not null default 'dejeuner' check (service in ('petit_dejeuner', 'dejeuner', 'diner')),
  unique (student_record_id, on_date, service)
);

-- ─── Communication ────────────────────────────────────────────────────────
create table public.message_templates (
  like app_private.base including all,
  code text not null, name text not null, channel text not null default 'email' check (channel in ('email', 'sms', 'whatsapp', 'push')),
  subject text, body text not null, unique (establishment_id, code, channel)
);
create table public.notification_jobs (
  like app_private.base including all,
  person_id uuid not null references public.persons (id), student_record_id uuid references public.student_records (id),
  channel text not null default 'email' check (channel in ('email', 'sms', 'whatsapp', 'push', 'portail')),
  template text not null, subject text not null, body text not null,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'cancelled')),
  not_before timestamptz not null default now(), attempts smallint not null default 0, sent_at timestamptz, last_error text, read_at timestamptz
);
create index notification_jobs_queue_idx on public.notification_jobs (status, not_before);
create table public.circulars (
  like app_private.base including all,
  number text, title text not null, body text not null,
  kind text not null default 'circulaire' check (kind in ('annonce', 'circulaire', 'newsletter', 'note_service')),
  audience text not null default 'tous' check (audience in ('tous', 'familles', 'eleves', 'personnel')),
  class_id uuid references public.classes (id), published_at timestamptz, expires_on date,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived'))
);
create table public.appointments (
  like app_private.base including all,
  person_id uuid not null references public.persons (id), student_record_id uuid references public.student_records (id),
  subject text not null, wished_on date, scheduled_at timestamptz, with_whom text, notes text,
  status text not null default 'requested' check (status in ('requested', 'confirmed', 'done', 'declined'))
);
create table public.polls (
  like app_private.base including all,
  question text not null, options text[] not null check (array_length(options, 1) between 2 and 8),
  audience text not null default 'familles' check (audience in ('tous', 'familles', 'eleves', 'personnel')),
  closes_on date, status text not null default 'open' check (status in ('open', 'closed'))
);
create table public.poll_votes (
  like app_private.base including all,
  poll_id uuid not null references public.polls (id), person_id uuid not null references public.persons (id),
  choice smallint not null check (choice >= 1), unique (poll_id, person_id)
);

-- ─── Documents émis ───────────────────────────────────────────────────────
create table public.issued_documents (
  like app_private.base including all,
  kind text not null check (kind in ('certificat_scolarite', 'attestation_inscription', 'attestation_frequentation', 'attestation_reussite', 'certificat_transfert', 'carte_scolaire', 'diplome', 'attestation_travail', 'carte_personnel')),
  student_record_id uuid references public.student_records (id), staff_id uuid references public.staff_records (id),
  number text not null, snapshot jsonb not null, content_hash text not null,
  verify_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  signed_by uuid, signed_name text, issued_at timestamptz not null default now(),
  status text not null default 'issued' check (status in ('issued', 'revoked', 'superseded')), revoke_reason text,
  unique (establishment_id, number)
);
create table public.document_requests (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  kind text not null, motive text, issued_document_id uuid references public.issued_documents (id),
  status text not null default 'requested' check (status in ('requested', 'issued', 'declined'))
);
create table public.archive_files (
  like app_private.base including all,
  title text not null, category text not null default 'administratif', reference text, version smallint not null default 1,
  document_date date, retention_until date, file_path text, notes text
);

-- ─── Événements et activités ──────────────────────────────────────────────
create table public.events (
  like app_private.base including all,
  title text not null, kind text not null default 'ceremonie' check (kind in ('ceremonie', 'sortie', 'voyage', 'competition', 'reunion', 'culturel', 'activite')),
  description text, place text, starts_at timestamptz not null, ends_at timestamptz,
  seats integer check (seats > 0), fee bigint not null default 0, budget bigint not null default 0,
  needs_consent boolean not null default false, open_to_families boolean not null default true,
  status text not null default 'planned' check (status in ('draft', 'planned', 'done', 'cancelled'))
);
create table public.event_registrations (
  like app_private.base including all,
  event_id uuid not null references public.events (id), student_record_id uuid not null references public.student_records (id),
  consent_at timestamptz, consent_by uuid, status text not null default 'registered' check (status in ('registered', 'attended', 'cancelled')),
  unique (event_id, student_record_id)
);
create table public.clubs (
  like app_private.base including all,
  name text not null, description text, supervisor_id uuid references public.staff_records (id), schedule text, seats integer
);
create table public.club_members (
  like app_private.base including all,
  club_id uuid not null references public.clubs (id), student_record_id uuid not null references public.student_records (id),
  role text not null default 'membre' check (role in ('membre', 'bureau', 'president')), unique (club_id, student_record_id)
);

-- ─── Anciens, stages, insertion ───────────────────────────────────────────
create table public.alumni_profiles (
  like app_private.base including all,
  student_record_id uuid references public.student_records (id), name text not null, graduation_year smallint not null,
  program text, employer text, position text, city text, email text, phone text,
  situation text not null default 'inconnue' check (situation in ('emploi', 'etudes', 'entrepreneur', 'recherche', 'inconnue')),
  is_listed boolean not null default false
);
create table public.companies (
  like app_private.base including all,
  name text not null, sector text, city text, contact_name text, phone text, email text,
  partnership text not null default 'prospect' check (partnership in ('prospect', 'partenaire', 'inactif'))
);
create table public.internships (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id), company_id uuid not null references public.companies (id),
  title text not null, starts_on date not null, ends_on date not null check (ends_on > starts_on),
  tutor_name text, supervisor_id uuid references public.staff_records (id), agreement_signed boolean not null default false,
  score numeric(4, 2) check (score between 0 and 20), evaluation text,
  status text not null default 'planned' check (status in ('planned', 'running', 'done', 'cancelled'))
);
create table public.job_offers (
  like app_private.base including all,
  company_id uuid references public.companies (id), title text not null,
  kind text not null default 'emploi' check (kind in ('emploi', 'stage', 'alternance')),
  description text, city text, closes_on date, status text not null default 'open' check (status in ('open', 'closed'))
);

-- ─── Sécurité physique ────────────────────────────────────────────────────
create table public.badges (
  like app_private.base including all,
  person_id uuid not null references public.persons (id), code text not null,
  kind text not null default 'qr' check (kind in ('qr', 'rfid')), expires_on date,
  status text not null default 'active' check (status in ('active', 'lost', 'revoked')), unique (establishment_id, code)
);
create table public.access_events (
  like app_private.base including all,
  badge_id uuid references public.badges (id), person_id uuid references public.persons (id),
  direction text not null default 'in' check (direction in ('in', 'out')), gate text not null default 'Entrée principale',
  granted boolean not null default true, reason text, happened_at timestamptz not null default now()
);
create table public.visitors (
  like app_private.base including all,
  name text not null, phone text, company text, kind text not null default 'visiteur' check (kind in ('visiteur', 'parent', 'prestataire', 'livraison')),
  visiting text, purpose text not null, badge_number text,
  arrived_at timestamptz not null default now(), left_at timestamptz,
  status text not null default 'inside' check (status in ('expected', 'inside', 'left', 'refused'))
);
create table public.security_incidents (
  like app_private.base including all,
  title text not null, description text, place text, happened_at timestamptz not null default now(),
  severity text not null default 'moyenne' check (severity in ('faible', 'moyenne', 'haute')), agent_name text, follow_up text,
  status text not null default 'open' check (status in ('open', 'in_progress', 'closed'))
);

-- ─── IA : toujours une proposition, jamais une publication ────────────────
create table public.ai_suggestions (
  like app_private.base including all,
  kind text not null check (kind in ('appreciation', 'qcm', 'alerte', 'rapport', 'ocr')),
  student_record_id uuid references public.student_records (id), term_id uuid references public.terms (id),
  subject_ref uuid, content text not null, model text not null, context jsonb not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'accepted', 'rejected')), reviewed_by uuid, reviewed_at timestamptz
);

-- ─── Intégrations ─────────────────────────────────────────────────────────
create table public.api_keys (
  like app_private.base including all,
  name text not null, prefix text not null, key_hash text not null unique,
  scopes text[] not null default '{students.read}', expires_on date, last_used_at timestamptz,
  status text not null default 'active' check (status in ('active', 'revoked'))
);
create table public.webhook_endpoints (
  like app_private.base including all,
  url text not null check (url ~ '^https://'), events text[] not null default '{payment.confirmed}', secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  status text not null default 'active' check (status in ('active', 'paused'))
);
create table public.webhook_deliveries (
  like app_private.base including all,
  endpoint_id uuid not null references public.webhook_endpoints (id), event text not null, payload jsonb not null,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed')), attempts smallint not null default 0, response_code integer, last_error text, sent_at timestamptz
);
create table public.payment_gateways (
  like app_private.base including all,
  provider text not null check (provider in ('yas', 'moov', 'orange', 'wave', 'mtn', 'autre')),
  merchant_label text not null, secret text not null, status text not null default 'active' check (status in ('active', 'paused')),
  unique (establishment_id, provider)
);
create table public.custom_fields (
  like app_private.base including all,
  entity text not null check (entity in ('student', 'staff', 'application')), label text not null,
  kind text not null default 'text' check (kind in ('text', 'number', 'date', 'boolean', 'choice')), choices text[], required boolean not null default false,
  position smallint not null default 0, unique (establishment_id, entity, label)
);
create table public.custom_values (
  like app_private.base including all,
  field_id uuid not null references public.custom_fields (id), record_id uuid not null, value text, unique (field_id, record_id)
);
