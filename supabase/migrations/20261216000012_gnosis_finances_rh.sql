-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — finances, comptabilité, ressources humaines, paie.
-- Montants en entiers, dans la plus petite unité utilisée (franc CFA).
-- ═══════════════════════════════════════════════════════════════════════════

create table public.ledger_accounts (
  like app_private.base including all,
  code text not null check (code ~ '^[0-9]{2,8}$'), name text not null,
  kind text not null check (kind in ('asset', 'liability', 'income', 'expense')),
  unique (establishment_id, code)
);

create table public.cost_centers (like app_private.base including all, code text not null, name text not null, unique (establishment_id, code));

create table public.fee_types (
  like app_private.base including all,
  code text not null, name text not null,
  category text not null default 'tuition' check (category in ('tuition', 'registration', 'transport', 'canteen', 'boarding', 'exam', 'other')),
  revenue_account text not null default '706', tax_rate numeric(5, 2) not null default 0 check (tax_rate between 0 and 100),
  unique (establishment_id, code)
);

create table public.fee_plans (
  like app_private.base including all,
  academic_year_id uuid not null references public.academic_years (id),
  program_id uuid references public.programs (id), level_id uuid references public.levels (id),
  name text not null
);

create table public.fee_plan_lines (
  like app_private.base including all,
  fee_plan_id uuid not null references public.fee_plans (id),
  fee_type_id uuid not null references public.fee_types (id),
  label text not null, amount bigint not null check (amount > 0), due_on date not null
);

create table public.scholarships (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  kind text not null default 'scholarship' check (kind in ('scholarship', 'discount', 'exemption')),
  sponsor_name text not null, fee_type_id uuid references public.fee_types (id),
  rate numeric(5, 2) not null check (rate > 0 and rate <= 100),
  starts_on date not null default current_date, ends_on date, motive text,
  status text not null default 'active' check (status in ('active', 'ended'))
);

create table public.invoices (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  academic_year_id uuid references public.academic_years (id),
  fee_plan_id uuid references public.fee_plans (id),
  number text not null, kind text not null default 'invoice' check (kind in ('invoice', 'credit_note')),
  credited_invoice_id uuid references public.invoices (id),
  status text not null default 'issued' check (status in ('issued', 'partial', 'paid', 'cancelled')),
  label text not null, issued_on date not null default current_date, due_on date not null,
  currency text not null default 'XOF',
  total bigint not null check (total >= 0), paid bigint not null default 0 check (paid >= 0), credited bigint not null default 0 check (credited >= 0),
  balance bigint generated always as (case when kind = 'credit_note' or status = 'cancelled' then 0 else total - paid - credited end) stored,
  check (paid + credited <= total),
  unique (establishment_id, number)
);
create index invoices_open_idx on public.invoices (establishment_id, due_on) where status in ('issued', 'partial');

create table public.invoice_lines (
  like app_private.base including all,
  invoice_id uuid not null references public.invoices (id),
  fee_type_id uuid references public.fee_types (id),
  label text not null, quantity integer not null default 1 check (quantity > 0),
  unit_amount bigint not null check (unit_amount >= 0),
  exemption_amount bigint not null default 0, discount_amount bigint not null default 0, scholarship_amount bigint not null default 0,
  net_amount bigint not null check (net_amount >= 0),
  check (net_amount = quantity * unit_amount - exemption_amount - discount_amount - scholarship_amount)
);

create table public.cash_sessions (
  like app_private.base including all,
  cashier_id uuid not null references public.profiles (id),
  opened_at timestamptz not null default now(), opening_amount bigint not null check (opening_amount >= 0),
  closed_at timestamptz, expected_amount bigint, counted_amount bigint check (counted_amount >= 0),
  variance bigint, variance_reason text,
  status text not null default 'open' check (status in ('open', 'closed'))
);
create unique index cash_sessions_open_idx on public.cash_sessions (establishment_id, cashier_id) where status = 'open';

create table public.payments (
  like app_private.base including all,
  student_record_id uuid not null references public.student_records (id),
  number text, amount bigint not null check (amount > 0),
  method text not null check (method in ('cash', 'bank', 'cheque', 'mobile_money', 'card')),
  provider text check (provider in ('yas', 'moov', 'orange', 'wave', 'mtn', 'autre')),
  provider_ref text, payer_name text, payer_phone text,
  idempotency_key text not null unique check (char_length(idempotency_key) between 8 and 120),
  requested_invoice_id uuid references public.invoices (id),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'failed', 'reversed')),
  failure_reason text, received_by uuid, cash_session_id uuid references public.cash_sessions (id),
  confirmed_at timestamptz,
  verify_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  unique (establishment_id, number)
);
create index payments_date_idx on public.payments (establishment_id, confirmed_at desc);

create table public.payment_allocations (
  like app_private.base including all,
  payment_id uuid not null references public.payments (id),
  invoice_id uuid not null references public.invoices (id),
  amount bigint not null check (amount <> 0)
);

create table public.refunds (
  like app_private.base including all,
  payment_id uuid not null references public.payments (id),
  amount bigint not null check (amount > 0), reason text not null check (char_length(reason) >= 5)
);

create table public.cash_movements (
  like app_private.base including all,
  session_id uuid not null references public.cash_sessions (id),
  payment_id uuid references public.payments (id),
  direction text not null check (direction in ('in', 'out')),
  amount bigint not null check (amount > 0), label text not null
);

create table public.reminders (
  like app_private.base including all,
  invoice_id uuid not null references public.invoices (id),
  step integer not null, channel text not null default 'email',
  status text not null default 'queued', unique (invoice_id, step, channel)
);

-- ─── Comptabilité ─────────────────────────────────────────────────────────
create table public.journal_entries (
  like app_private.base including all,
  number text not null, journal text not null check (journal in ('VTE', 'CAI', 'BNQ', 'ACH', 'PAI', 'OD')),
  entry_date date not null default current_date, label text not null,
  source_type text, source_id uuid,
  unique (establishment_id, number), unique (source_type, source_id)
);
create table public.journal_lines (
  like app_private.base including all,
  entry_id uuid not null references public.journal_entries (id),
  account_id uuid not null references public.ledger_accounts (id),
  student_record_id uuid references public.student_records (id),
  cost_center_id uuid references public.cost_centers (id),
  debit bigint not null default 0 check (debit >= 0), credit bigint not null default 0 check (credit >= 0),
  check ((debit = 0) <> (credit = 0))
);

-- Équilibre vérifié à la validation de la transaction, pas ligne par ligne.
create function app_private.check_balance() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (select sum(debit) - sum(credit) from journal_lines where entry_id = new.entry_id) <> 0 then
    raise exception 'Écriture déséquilibrée' using errcode = 'P0001';
  end if;
  return null;
end $$;
create constraint trigger journal_equilibre after insert or update on public.journal_lines
  deferrable initially deferred for each row execute function app_private.check_balance();

create table public.suppliers (
  like app_private.base including all,
  name text not null, category text, contact_name text, phone text, email text, address text, tax_id text
);
create table public.purchase_orders (
  like app_private.base including all,
  supplier_id uuid not null references public.suppliers (id),
  number text not null, label text not null, ordered_on date not null default current_date, expected_on date,
  amount bigint not null check (amount > 0),
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'received', 'cancelled')),
  unique (establishment_id, number)
);
create table public.expenses (
  like app_private.base including all,
  supplier_id uuid references public.suppliers (id), purchase_order_id uuid references public.purchase_orders (id),
  cost_center_id uuid references public.cost_centers (id),
  label text not null, reference text, account_code text not null default '605',
  spent_on date not null default current_date, due_on date,
  amount bigint not null check (amount > 0), method text not null default 'bank' check (method in ('cash', 'bank', 'cheque', 'mobile_money')),
  status text not null default 'submitted' check (status in ('submitted', 'approved', 'paid', 'rejected')), file_path text
);
create table public.budgets (
  like app_private.base including all,
  academic_year_id uuid not null references public.academic_years (id),
  cost_center_id uuid references public.cost_centers (id),
  label text not null, kind text not null default 'expense' check (kind in ('income', 'expense')),
  account_code text not null, planned bigint not null check (planned >= 0)
);

-- ─── Ressources humaines ──────────────────────────────────────────────────
create table public.contracts (
  like app_private.base including all,
  staff_id uuid not null references public.staff_records (id),
  kind text not null check (kind in ('cdi', 'cdd', 'vacataire', 'stage', 'prestation')),
  category text, grade text, echelon text, starts_on date not null, ends_on date check (ends_on > starts_on),
  base_salary bigint not null default 0 check (base_salary >= 0), hourly_rate bigint check (hourly_rate >= 0),
  status text not null default 'active' check (status in ('draft', 'active', 'ended'))
);
create unique index contracts_active_idx on public.contracts (staff_id) where status = 'active';

create table public.leave_requests (
  like app_private.base including all,
  staff_id uuid not null references public.staff_records (id),
  kind text not null default 'annual' check (kind in ('annual', 'sick', 'maternity', 'permission', 'unpaid', 'training')),
  starts_on date not null, ends_on date not null check (ends_on >= starts_on),
  days integer generated always as (ends_on - starts_on + 1) stored,
  reason text, status text not null default 'submitted' check (status in ('submitted', 'approved', 'rejected', 'cancelled')),
  reviewed_by uuid, review_note text
);
create table public.staff_attendance (
  like app_private.base including all,
  staff_id uuid not null references public.staff_records (id),
  on_date date not null default current_date, arrived_at time, left_at time,
  mark text not null default 'present' check (mark in ('present', 'late', 'absent', 'excused')),
  extra_hours numeric(4, 1) not null default 0 check (extra_hours >= 0), note text,
  unique (staff_id, on_date)
);
create table public.staff_evaluations (
  like app_private.base including all,
  staff_id uuid not null references public.staff_records (id),
  evaluated_on date not null default current_date, title text not null,
  score numeric(4, 1) check (score between 0 and 20), strengths text, improvements text
);
create table public.staff_trainings (
  like app_private.base including all,
  staff_id uuid not null references public.staff_records (id),
  title text not null, provider text, starts_on date not null, ends_on date, skills text,
  status text not null default 'planned' check (status in ('planned', 'done', 'cancelled'))
);
create table public.staff_sanctions (
  like app_private.base including all,
  staff_id uuid not null references public.staff_records (id),
  kind text not null check (kind in ('observation', 'avertissement', 'blame', 'mise_a_pied')),
  on_date date not null default current_date, motive text not null
);

-- ─── Paie ─────────────────────────────────────────────────────────────────
-- Les taux sont des paramètres datés, validés par l'établissement et son
-- comptable : le logiciel ne code aucune règle fiscale en dur.
create table public.payroll_components (
  like app_private.base including all,
  code text not null, name text not null,
  kind text not null check (kind in ('earning', 'deduction', 'employer')),
  rate numeric(6, 3) check (rate between 0 and 100), amount bigint check (amount >= 0),
  ceiling bigint check (ceiling > 0), applies_from date not null default '2026-01-01',
  position smallint not null default 0,
  check ((rate is null) <> (amount is null)), unique (establishment_id, code)
);
create table public.staff_pay_items (
  like app_private.base including all,
  staff_id uuid not null references public.staff_records (id),
  label text not null, kind text not null check (kind in ('earning', 'deduction')),
  amount bigint not null check (amount > 0), starts_on date not null default current_date, ends_on date
);
create table public.salary_advances (
  like app_private.base including all,
  staff_id uuid not null references public.staff_records (id),
  amount bigint not null check (amount > 0), granted_on date not null default current_date, reason text,
  status text not null default 'requested' check (status in ('requested', 'approved', 'rejected', 'recovered')),
  payslip_id uuid
);
create table public.payroll_runs (
  like app_private.base including all,
  period date not null check (extract(day from period) = 1),
  status text not null default 'draft' check (status in ('draft', 'validated', 'paid')),
  gross_total bigint not null default 0, net_total bigint not null default 0, employer_total bigint not null default 0,
  unique (establishment_id, period)
);
create table public.payslips (
  like app_private.base including all,
  run_id uuid not null references public.payroll_runs (id),
  staff_id uuid not null references public.staff_records (id),
  number text not null, gross bigint not null, deductions bigint not null, net bigint not null check (net >= 0),
  employer_charges bigint not null default 0,
  unique (run_id, staff_id), unique (establishment_id, number)
);
create table public.payslip_lines (
  like app_private.base including all,
  payslip_id uuid not null references public.payslips (id) on delete cascade,
  label text not null, kind text not null check (kind in ('earning', 'deduction', 'employer')),
  base bigint, rate numeric(6, 3), amount bigint not null, position smallint not null default 0
);
