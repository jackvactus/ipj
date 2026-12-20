-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — documents financiers : en-tête de l'école (logo, mentions légales,
-- coordonnées bancaires), devis, factures sur plusieurs lignes et écritures
-- comptables saisies à la main. Montants en entiers (franc CFA).
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── En-tête des documents ────────────────────────────────────────────────
alter table public.establishments
  add column if not exists logo_path text check (logo_path is null or logo_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,200}$'),
  add column if not exists legal_id text check (legal_id is null or char_length(legal_id) <= 80),
  add column if not exists registration_id text check (registration_id is null or char_length(registration_id) <= 120),
  add column if not exists bank_details text check (bank_details is null or char_length(bank_details) <= 400),
  add column if not exists mobile_money text check (mobile_money is null or char_length(mobile_money) <= 300),
  add column if not exists payment_terms text check (payment_terms is null or char_length(payment_terms) <= 600),
  add column if not exists document_footer text check (document_footer is null or char_length(document_footer) <= 400),
  add column if not exists quote_validity_days smallint not null default 30 check (quote_validity_days between 1 and 365),
  add column if not exists document_style text not null default 'classique' check (document_style in ('classique', 'moderne', 'sobre'));

grant update (logo_path, legal_id, registration_id, bank_details, mobile_money, payment_terms, document_footer, quote_validity_days, document_style)
  on public.establishments to authenticated;

-- Logos des écoles : lisibles par tous (ils figurent sur des documents remis aux familles),
-- déposés seulement par la direction de l'établissement, dans son propre dossier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('establishment-branding', 'establishment-branding', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp'];

create policy ecole_logo_lecture on storage.objects for select to anon, authenticated
  using (bucket_id = 'establishment-branding');
create policy ecole_logo_ajout on storage.objects for insert to authenticated
  with check (bucket_id = 'establishment-branding' and (storage.foldername(name))[1] in (select x::text from public.est_with(array['establishment.manage']) x));
create policy ecole_logo_modification on storage.objects for update to authenticated
  using (bucket_id = 'establishment-branding' and (storage.foldername(name))[1] in (select x::text from public.est_with(array['establishment.manage']) x))
  with check (bucket_id = 'establishment-branding' and (storage.foldername(name))[1] in (select x::text from public.est_with(array['establishment.manage']) x));
create policy ecole_logo_suppression on storage.objects for delete to authenticated
  using (bucket_id = 'establishment-branding' and (storage.foldername(name))[1] in (select x::text from public.est_with(array['establishment.manage']) x));

-- ─── Devis ────────────────────────────────────────────────────────────────
create table public.quotes (
  like app_private.base including all,
  number text not null,
  student_record_id uuid references public.student_records (id),
  client_name text not null check (char_length(client_name) between 2 and 160),
  client_phone text check (client_phone is null or char_length(client_phone) <= 40),
  client_email text check (client_email is null or char_length(client_email) <= 160),
  client_address text check (client_address is null or char_length(client_address) <= 300),
  label text not null check (char_length(label) between 2 and 200),
  issued_on date not null default current_date,
  valid_until date not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'refused', 'invoiced')),
  currency text not null default 'XOF',
  total bigint not null default 0 check (total >= 0),
  notes text check (notes is null or char_length(notes) <= 1000),
  invoice_id uuid references public.invoices (id),
  check (valid_until >= issued_on),
  unique (establishment_id, number)
);

create table public.quote_lines (
  like app_private.base including all,
  quote_id uuid not null references public.quotes (id),
  fee_type_id uuid references public.fee_types (id),
  position smallint not null default 0,
  label text not null check (char_length(label) between 1 and 200),
  quantity integer not null default 1 check (quantity between 1 and 10000),
  unit_amount bigint not null check (unit_amount >= 0),
  discount_amount bigint not null default 0 check (discount_amount >= 0),
  net_amount bigint generated always as (quantity * unit_amount - discount_amount) stored,
  check (discount_amount <= quantity * unit_amount)
);

do $$
begin
  -- Écriture uniquement par les fonctions ci-dessous : totaux et numéros toujours justes.
  perform app_private.secure('quotes', '{finance.invoice,finance.accounting}');
  perform app_private.secure('quote_lines', '{finance.invoice,finance.accounting}');
end $$;

-- p_lines : [{"label":"Frais de scolarité","quantity":1,"unit":150000,"discount":0,"fee":"uuid"}]
create function app_private.clean_lines(p_est uuid, p_lines jsonb) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare l jsonb; v_out jsonb := '[]'; v_qty integer; v_unit bigint; v_disc bigint; v_fee uuid;
begin
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then perform app_private.fail('Ajoutez au moins une ligne'); end if;
  if jsonb_array_length(p_lines) > 100 then perform app_private.fail('100 lignes au maximum'); end if;
  for l in select * from jsonb_array_elements(p_lines) loop
    if char_length(coalesce(trim(l ->> 'label'), '')) = 0 then perform app_private.fail('Chaque ligne doit avoir un libellé'); end if;
    v_qty := coalesce((l ->> 'quantity')::integer, 1);
    v_unit := coalesce((l ->> 'unit')::bigint, -1);
    v_disc := coalesce((l ->> 'discount')::bigint, 0);
    if v_qty < 1 or v_qty > 10000 then perform app_private.fail('Quantité invalide'); end if;
    if v_unit < 0 then perform app_private.fail('Prix unitaire invalide'); end if;
    if v_disc < 0 or v_disc > v_qty * v_unit then perform app_private.fail('La remise dépasse le montant de la ligne'); end if;
    v_fee := nullif(l ->> 'fee', '')::uuid;
    if v_fee is not null and not exists (select 1 from fee_types where id = v_fee and establishment_id = p_est) then perform app_private.fail('Type de frais introuvable'); end if;
    v_out := v_out || jsonb_build_object('label', left(trim(l ->> 'label'), 200), 'quantity', v_qty, 'unit', v_unit, 'discount', v_disc, 'fee', v_fee);
  end loop;
  return v_out;
end $$;

create function public.save_quote(p_est uuid, p_id uuid, p_data jsonb, p_lines jsonb) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare q quotes; v_lines jsonb; v_id uuid; v_student uuid; v_name text; v_issued date; v_until date; y integer := extract(year from current_date); l jsonb; i integer := 0;
begin
  perform app_private.require(p_est, 'finance.invoice');
  v_lines := app_private.clean_lines(p_est, p_lines);
  v_student := nullif(p_data ->> 'student', '')::uuid;
  if v_student is not null then
    select full_name into v_name from student_records where id = v_student and establishment_id = p_est;
    if v_name is null then perform app_private.fail('Élève introuvable'); end if;
  end if;
  v_name := coalesce(nullif(trim(p_data ->> 'client_name'), ''), v_name);
  if char_length(coalesce(v_name, '')) < 2 then perform app_private.fail('Indiquez le destinataire du devis'); end if;
  if char_length(coalesce(trim(p_data ->> 'label'), '')) < 2 then perform app_private.fail('Indiquez l''objet du devis'); end if;
  v_issued := coalesce(nullif(p_data ->> 'issued_on', '')::date, current_date);
  v_until := coalesce(nullif(p_data ->> 'valid_until', '')::date, v_issued + (select quote_validity_days from establishments where id = p_est));
  if v_until < v_issued then perform app_private.fail('La date de validité précède la date du devis'); end if;

  if p_id is null then
    insert into quotes (establishment_id, number, student_record_id, client_name, client_phone, client_email, client_address, label, issued_on, valid_until, currency, notes)
    values (p_est, 'DEV-' || y || '-' || lpad(app_private.next_number(p_est, 'devis', y)::text, 6, '0'), v_student, v_name,
      nullif(trim(p_data ->> 'client_phone'), ''), nullif(trim(p_data ->> 'client_email'), ''), nullif(trim(p_data ->> 'client_address'), ''),
      trim(p_data ->> 'label'), v_issued, v_until, (select currency from establishments where id = p_est), nullif(trim(p_data ->> 'notes'), ''))
    returning id into v_id;
  else
    select * into q from quotes where id = p_id and establishment_id = p_est for update;
    if q.id is null then perform app_private.fail('Devis introuvable'); end if;
    if q.status not in ('draft', 'sent') then perform app_private.fail('Un devis accepté, refusé ou facturé ne se modifie plus'); end if;
    update quotes set student_record_id = v_student, client_name = v_name, client_phone = nullif(trim(p_data ->> 'client_phone'), ''),
      client_email = nullif(trim(p_data ->> 'client_email'), ''), client_address = nullif(trim(p_data ->> 'client_address'), ''),
      label = trim(p_data ->> 'label'), issued_on = v_issued, valid_until = v_until, notes = nullif(trim(p_data ->> 'notes'), '')
    where id = q.id;
    delete from quote_lines where quote_id = q.id;
    v_id := q.id;
  end if;

  for l in select * from jsonb_array_elements(v_lines) loop
    insert into quote_lines (establishment_id, quote_id, fee_type_id, position, label, quantity, unit_amount, discount_amount)
    values (p_est, v_id, (l ->> 'fee')::uuid, i, l ->> 'label', (l ->> 'quantity')::integer, (l ->> 'unit')::bigint, (l ->> 'discount')::bigint);
    i := i + 1;
  end loop;
  update quotes set total = (select coalesce(sum(net_amount), 0) from quote_lines where quote_id = v_id) where id = v_id;
  return v_id;
end $$;

create function public.set_quote_status(p_quote uuid, p_status text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare q quotes;
begin
  select * into q from quotes where id = p_quote for update;
  perform app_private.require(q.establishment_id, 'finance.invoice');
  if p_status not in ('draft', 'sent', 'accepted', 'refused') then perform app_private.fail('Statut inconnu'); end if;
  if q.status = 'invoiced' then perform app_private.fail('Ce devis est déjà facturé'); end if;
  update quotes set status = p_status where id = q.id;
end $$;

-- ─── Factures sur plusieurs lignes ────────────────────────────────────────
create function app_private.issue_invoice_lines(p_est uuid, p_student uuid, p_label text, p_due date, p_lines jsonb) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid; v_total bigint := 0; v_net bigint; l jsonb; y integer := extract(year from current_date); v_name text; v_post jsonb; r record;
begin
  select full_name into v_name from student_records where id = p_student and establishment_id = p_est;
  if v_name is null then perform app_private.fail('Élève introuvable'); end if;
  if p_due is null then perform app_private.fail('Indiquez la date d''échéance'); end if;
  for l in select * from jsonb_array_elements(p_lines) loop
    v_total := v_total + (l ->> 'quantity')::integer * (l ->> 'unit')::bigint - (l ->> 'discount')::bigint;
  end loop;
  insert into invoices (establishment_id, student_record_id, academic_year_id, number, label, due_on, currency, total, status)
  values (p_est, p_student, (select id from academic_years where establishment_id = p_est and status = 'current'),
    'FAC-' || y || '-' || lpad(app_private.next_number(p_est, 'facture', y)::text, 6, '0'), p_label, p_due,
    (select currency from establishments where id = p_est), v_total, case when v_total = 0 then 'paid' else 'issued' end)
  returning id into v_id;
  for l in select * from jsonb_array_elements(p_lines) loop
    v_net := (l ->> 'quantity')::integer * (l ->> 'unit')::bigint - (l ->> 'discount')::bigint;
    insert into invoice_lines (establishment_id, invoice_id, fee_type_id, label, quantity, unit_amount, discount_amount, net_amount)
    values (p_est, v_id, (l ->> 'fee')::uuid, l ->> 'label', (l ->> 'quantity')::integer, (l ->> 'unit')::bigint, (l ->> 'discount')::bigint, v_net);
  end loop;
  if v_total > 0 then
    -- Un produit par compte de recette, le client au débit pour le total.
    v_post := jsonb_build_array(jsonb_build_object('code', '411', 'name', 'Clients — familles', 'kind', 'asset', 'debit', v_total, 'student', p_student));
    for r in
      select coalesce(f.revenue_account, '706') as code, max(coalesce(f.name, 'Prestations')) as name, sum(il.net_amount)::bigint as amount
      from invoice_lines il left join fee_types f on f.id = il.fee_type_id
      where il.invoice_id = v_id group by 1
    loop
      if r.amount > 0 then v_post := v_post || jsonb_build_object('code', r.code, 'name', 'Produits — ' || r.name, 'kind', 'income', 'credit', r.amount); end if;
    end loop;
    perform app_private.post(p_est, 'VTE', p_label || ' — ' || v_name, 'invoice', v_id, v_post);
  end if;
  return v_id;
end $$;

create function public.create_invoice_lines(p_student uuid, p_label text, p_due date, p_lines jsonb) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid;
begin
  select establishment_id into v_est from student_records where id = p_student;
  perform app_private.require(v_est, 'finance.invoice');
  if char_length(coalesce(trim(p_label), '')) < 2 then perform app_private.fail('Indiquez l''objet de la facture'); end if;
  return app_private.issue_invoice_lines(v_est, p_student, left(trim(p_label), 200), p_due, app_private.clean_lines(v_est, p_lines));
end $$;

-- Un devis accepté devient une facture, une seule fois.
create function public.convert_quote(p_quote uuid, p_due date default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare q quotes; v_lines jsonb; v_id uuid;
begin
  select * into q from quotes where id = p_quote for update;
  perform app_private.require(q.establishment_id, 'finance.invoice');
  if q.status = 'invoiced' then perform app_private.fail('Ce devis est déjà facturé'); end if;
  if q.status = 'refused' then perform app_private.fail('Un devis refusé ne peut pas être facturé'); end if;
  if q.student_record_id is null then perform app_private.fail('Rattachez le devis à un élève avant de le facturer'); end if;
  select jsonb_agg(jsonb_build_object('label', label, 'quantity', quantity, 'unit', unit_amount, 'discount', discount_amount, 'fee', fee_type_id) order by position)
    into v_lines from quote_lines where quote_id = q.id;
  if v_lines is null then perform app_private.fail('Ce devis n''a aucune ligne'); end if;
  v_id := app_private.issue_invoice_lines(q.establishment_id, q.student_record_id, q.label, coalesce(p_due, current_date + 15), v_lines);
  update quotes set status = 'invoiced', invoice_id = v_id where id = q.id;
  return v_id;
end $$;

-- ─── Écritures comptables saisies à la main (opérations diverses) ─────────
-- p_lines : [{"code":"605","debit":10000,"credit":0,"center":"uuid"}]
create function public.post_manual_entry(p_est uuid, p_journal text, p_date date, p_label text, p_lines jsonb) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_entry uuid; l jsonb; v_account uuid; v_debit bigint := 0; v_credit bigint := 0; v_d bigint; v_c bigint; y integer; n integer := 0;
begin
  perform app_private.require(p_est, 'finance.accounting');
  if p_journal not in ('VTE', 'CAI', 'BNQ', 'ACH', 'PAI', 'OD') then perform app_private.fail('Journal inconnu'); end if;
  if char_length(coalesce(trim(p_label), '')) < 3 then perform app_private.fail('Indiquez le libellé de l''écriture'); end if;
  if p_date is null or p_date > current_date + 31 then perform app_private.fail('Date d''écriture invalide'); end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) < 2 then perform app_private.fail('Une écriture compte au moins deux lignes'); end if;
  y := extract(year from p_date);
  insert into journal_entries (establishment_id, number, journal, entry_date, label, source_type)
  values (p_est, p_journal || '-' || y || '-' || lpad(app_private.next_number(p_est, 'ecriture_' || p_journal, y)::text, 6, '0'), p_journal, p_date, left(trim(p_label), 200), 'manual')
  returning id into v_entry;
  for l in select * from jsonb_array_elements(p_lines) loop
    v_d := coalesce((l ->> 'debit')::bigint, 0); v_c := coalesce((l ->> 'credit')::bigint, 0);
    if v_d < 0 or v_c < 0 or (v_d = 0) = (v_c = 0) then perform app_private.fail('Chaque ligne porte soit un débit, soit un crédit'); end if;
    select id into v_account from ledger_accounts where establishment_id = p_est and code = l ->> 'code' and archived_at is null;
    if v_account is null then perform app_private.fail(format('Compte %s absent du plan comptable', l ->> 'code')); end if;
    insert into journal_lines (establishment_id, entry_id, account_id, cost_center_id, debit, credit)
    values (p_est, v_entry, v_account, nullif(l ->> 'center', '')::uuid, v_d, v_c);
    v_debit := v_debit + v_d; v_credit := v_credit + v_c; n := n + 1;
  end loop;
  if v_debit <> v_credit then perform app_private.fail(format('Écriture déséquilibrée : débit %s, crédit %s', v_debit, v_credit)); end if;
  return v_entry;
end $$;

revoke all on function app_private.clean_lines(uuid, jsonb), app_private.issue_invoice_lines(uuid, uuid, text, date, jsonb) from public;
grant execute on function public.save_quote(uuid, uuid, jsonb, jsonb), public.set_quote_status(uuid, text), public.create_invoice_lines(uuid, text, date, jsonb),
  public.convert_quote(uuid, date), public.post_manual_entry(uuid, text, date, text, jsonb) to authenticated;
