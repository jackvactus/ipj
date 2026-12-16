-- ═══════════════════════════════════════════════════════════════════════════
-- GNOSIS — opérations financières, paie, bibliothèque.
-- Une pièce comptable par opération, équilibrée, jamais rejouée.
-- ═══════════════════════════════════════════════════════════════════════════

-- lines : [{"code":"411","name":"Clients","kind":"asset","debit":1000,"credit":0,"student":"uuid","center":"uuid"}]
create function app_private.post(p_est uuid, p_journal text, p_label text, p_source text, p_source_id uuid, p_lines jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_entry uuid; l jsonb; v_account uuid; y integer := extract(year from current_date);
begin
  insert into journal_entries (establishment_id, number, journal, label, source_type, source_id)
  values (p_est, p_journal || '-' || y || '-' || lpad(app_private.next_number(p_est, 'ecriture_' || p_journal, y)::text, 6, '0'), p_journal, p_label, p_source, p_source_id) returning id into v_entry;
  for l in select * from jsonb_array_elements(p_lines) loop
    if coalesce((l ->> 'debit')::bigint, 0) = 0 and coalesce((l ->> 'credit')::bigint, 0) = 0 then continue; end if;
    select id into v_account from ledger_accounts where establishment_id = p_est and code = l ->> 'code';
    if v_account is null then
      insert into ledger_accounts (establishment_id, code, name, kind) values (p_est, l ->> 'code', coalesce(l ->> 'name', 'Compte ' || (l ->> 'code')), coalesce(l ->> 'kind', 'asset')) returning id into v_account;
    end if;
    insert into journal_lines (establishment_id, entry_id, account_id, student_record_id, cost_center_id, debit, credit)
    values (p_est, v_entry, v_account, (l ->> 'student')::uuid, (l ->> 'center')::uuid, coalesce((l ->> 'debit')::bigint, 0), coalesce((l ->> 'credit')::bigint, 0));
  end loop;
end $$;

create function app_private.treasury(p_method text) returns jsonb language sql immutable as $$
  select case p_method when 'cash' then '{"code":"571","name":"Caisse","kind":"asset"}'::jsonb
    when 'mobile_money' then '{"code":"552","name":"Portefeuille Mobile Money","kind":"asset"}' else '{"code":"521","name":"Banque","kind":"asset"}' end;
$$;

create function app_private.refresh_invoice(p_invoice uuid) returns void
language sql security definer set search_path = public, pg_temp as $$
  update invoices i set paid = s.paid,
    status = case when i.total - s.paid - i.credited <= 0 then case when s.paid = 0 and i.credited > 0 then 'cancelled' else 'paid' end when s.paid > 0 then 'partial' else 'issued' end
  from (select coalesce(sum(a.amount), 0)::bigint as paid from payment_allocations a where a.invoice_id = p_invoice) s where i.id = p_invoice;
$$;

-- ─── Facturation ──────────────────────────────────────────────────────────
create function app_private.issue_invoice(p_student uuid, p_fee uuid, p_label text, p_amount bigint, p_due date, p_year uuid, p_plan uuid) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare s student_records; f fee_types; v_ex bigint := 0; v_di bigint := 0; v_sc bigint := 0; v_net bigint; v_id uuid; y integer := extract(year from current_date); v_cur text; r record;
begin
  select * into s from student_records where id = p_student;
  select * into f from fee_types where id = p_fee and establishment_id = s.establishment_id;
  if f.id is null then perform app_private.fail('Type de frais introuvable'); end if;
  select currency into v_cur from establishments where id = s.establishment_id;
  for r in select kind, least(sum(rate), 100) as rate from scholarships where student_record_id = s.id and status = 'active' and current_date between starts_on and coalesce(ends_on, 'infinity') and (fee_type_id is null or fee_type_id = f.id) group by kind loop
    if r.kind = 'exemption' then v_ex := round(p_amount * r.rate / 100); elsif r.kind = 'discount' then v_di := round(p_amount * r.rate / 100); else v_sc := round(p_amount * r.rate / 100); end if;
  end loop;
  v_ex := least(v_ex, p_amount); v_di := least(v_di, p_amount - v_ex); v_sc := least(v_sc, p_amount - v_ex - v_di);
  v_net := p_amount - v_ex - v_di - v_sc;
  insert into invoices (establishment_id, student_record_id, academic_year_id, fee_plan_id, number, label, due_on, currency, total, status)
  values (s.establishment_id, s.id, p_year, p_plan, 'FAC-' || y || '-' || lpad(app_private.next_number(s.establishment_id, 'facture', y)::text, 6, '0'), p_label, p_due, v_cur, v_net, case when v_net = 0 then 'paid' else 'issued' end) returning id into v_id;
  insert into invoice_lines (establishment_id, invoice_id, fee_type_id, label, unit_amount, exemption_amount, discount_amount, scholarship_amount, net_amount)
  values (s.establishment_id, v_id, f.id, p_label, p_amount, v_ex, v_di, v_sc, v_net);
  if p_amount - v_ex - v_di > 0 then
    perform app_private.post(s.establishment_id, 'VTE', p_label || ' — ' || s.full_name, 'invoice', v_id, jsonb_build_array(
      jsonb_build_object('code', '411', 'name', 'Clients — familles', 'kind', 'asset', 'debit', v_net, 'student', s.id),
      jsonb_build_object('code', '4118', 'name', 'Organismes boursiers', 'kind', 'asset', 'debit', v_sc, 'student', s.id),
      jsonb_build_object('code', f.revenue_account, 'name', 'Produits — ' || f.name, 'kind', 'income', 'credit', p_amount - v_ex - v_di)));
  end if;
  return v_id;
end $$;

create function public.create_invoice(p_student uuid, p_fee uuid, p_label text, p_amount bigint, p_due date) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid;
begin
  select establishment_id into v_est from student_records where id = p_student;
  perform app_private.require(v_est, 'finance.invoice');
  if p_amount is null or p_amount <= 0 then perform app_private.fail('Le montant doit être supérieur à zéro'); end if;
  return app_private.issue_invoice(p_student, p_fee, trim(p_label), p_amount, p_due, (select id from academic_years where establishment_id = v_est and status = 'current'), null);
end $$;

-- Facture toute une classe selon un échéancier, sans jamais facturer deux fois la même échéance.
create function public.generate_invoices(p_plan uuid, p_classes uuid[]) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare p fee_plans; r record; n integer := 0;
begin
  select * into p from fee_plans where id = p_plan;
  perform app_private.require(p.establishment_id, 'finance.invoice');
  for r in
    select e.student_record_id, l.fee_type_id, l.label, l.amount, l.due_on
    from enrollments e join classes c on c.id = e.class_id join fee_plan_lines l on l.fee_plan_id = p.id and l.archived_at is null
    where e.class_id = any (p_classes) and e.status = 'enrolled' and e.establishment_id = p.establishment_id and e.academic_year_id = p.academic_year_id
      and (p.program_id is null or p.program_id = c.program_id) and (p.level_id is null or p.level_id = c.level_id)
      and not exists (select 1 from invoices i where i.student_record_id = e.student_record_id and i.fee_plan_id = p.id and i.label = l.label and i.status <> 'cancelled')
    order by l.due_on, e.student_record_id
  loop
    perform app_private.issue_invoice(r.student_record_id, r.fee_type_id, r.label, r.amount, r.due_on, p.academic_year_id, p.id);
    n := n + 1;
  end loop;
  return n;
end $$;

create function public.credit_invoice(p_invoice uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare i invoices; v_rest bigint; v_id uuid; y integer := extract(year from current_date); v_account text;
begin
  select * into i from invoices where id = p_invoice for update;
  perform app_private.require(i.establishment_id, 'finance.invoice');
  if char_length(coalesce(trim(p_reason), '')) < 5 then perform app_private.fail('Le motif de l''avoir est obligatoire'); end if;
  v_rest := i.balance;
  if i.kind <> 'invoice' or v_rest <= 0 then perform app_private.fail('Cette facture n''a plus de solde à annuler'); end if;
  insert into invoices (establishment_id, student_record_id, academic_year_id, number, kind, credited_invoice_id, label, due_on, currency, total, status)
  values (i.establishment_id, i.student_record_id, i.academic_year_id, 'AV-' || y || '-' || lpad(app_private.next_number(i.establishment_id, 'avoir', y)::text, 6, '0'), 'credit_note', i.id, 'Avoir sur ' || i.number || ' — ' || trim(p_reason), current_date, i.currency, v_rest, 'paid') returning id into v_id;
  update invoices set credited = credited + v_rest where id = i.id;
  perform app_private.refresh_invoice(i.id);
  select coalesce(f.revenue_account, '706') into v_account from invoice_lines l left join fee_types f on f.id = l.fee_type_id where l.invoice_id = i.id limit 1;
  perform app_private.post(i.establishment_id, 'VTE', 'Avoir sur ' || i.number, 'credit_note', v_id, jsonb_build_array(
    jsonb_build_object('code', coalesce(v_account, '706'), 'kind', 'income', 'debit', v_rest),
    jsonb_build_object('code', '411', 'name', 'Clients — familles', 'kind', 'asset', 'credit', v_rest, 'student', i.student_record_id)));
  return v_id;
end $$;

-- ─── Encaissement ─────────────────────────────────────────────────────────
create function app_private.queue_webhook(p_est uuid, p_event text, p_payload jsonb) returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into webhook_deliveries (establishment_id, endpoint_id, event, payload)
  select p_est, id, p_event, jsonb_build_object('event', p_event, 'sent_at', now(), 'data', p_payload) from webhook_endpoints where establishment_id = p_est and status = 'active' and p_event = any (events);
$$;

create function app_private.confirm(p_payment uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare y payments; r record; v_left bigint; v_take bigint; v_name text; v_year integer := extract(year from current_date);
begin
  select * into y from payments where id = p_payment for update;
  if y.status = 'confirmed' then return; end if;
  if y.status <> 'pending' then perform app_private.fail('Ce paiement ne peut plus être confirmé'); end if;
  if y.method = 'cash' then
    select id into y.cash_session_id from cash_sessions where establishment_id = y.establishment_id and cashier_id = auth.uid() and status = 'open' for update;
    if y.cash_session_id is null then perform app_private.fail('Ouvrez d''abord votre caisse'); end if;
  end if;
  update payments set status = 'confirmed', confirmed_at = now(), cash_session_id = y.cash_session_id,
    number = 'REC-' || v_year || '-' || lpad(app_private.next_number(y.establishment_id, 'recu', v_year)::text, 6, '0') where id = y.id;
  v_left := y.amount;
  -- La facture choisie d'abord, puis la plus ancienne échéance du même élève.
  for r in select id, balance from invoices where student_record_id = y.student_record_id and kind = 'invoice' and status in ('issued', 'partial') order by (id = y.requested_invoice_id) desc nulls last, due_on, issued_on, number for update loop
    exit when v_left <= 0;
    v_take := least(v_left, r.balance);
    if v_take > 0 then
      insert into payment_allocations (establishment_id, payment_id, invoice_id, amount) values (y.establishment_id, y.id, r.id, v_take);
      perform app_private.refresh_invoice(r.id);
      v_left := v_left - v_take;
    end if;
  end loop;
  select full_name into v_name from student_records where id = y.student_record_id;
  if y.method = 'cash' then
    insert into cash_movements (establishment_id, session_id, payment_id, direction, amount, label) values (y.establishment_id, y.cash_session_id, y.id, 'in', y.amount, 'Encaissement ' || v_name);
  end if;
  perform app_private.post(y.establishment_id, case when y.method = 'cash' then 'CAI' else 'BNQ' end, 'Règlement ' || v_name, 'payment', y.id, jsonb_build_array(
    app_private.treasury(y.method) || jsonb_build_object('debit', y.amount),
    jsonb_build_object('code', '411', 'name', 'Clients — familles', 'kind', 'asset', 'credit', y.amount, 'student', y.student_record_id)));
  perform app_private.notify_family(y.student_record_id, 'paiement', 'Paiement reçu', format('Nous avons bien reçu %s F pour %s. Le reçu est disponible dans votre espace.', replace(to_char(y.amount, 'FM999G999G999G999'), ',', ' '), v_name));
  perform app_private.queue_webhook(y.establishment_id, 'payment.confirmed', jsonb_build_object('payment_id', y.id, 'amount', y.amount, 'method', y.method, 'student_id', y.student_record_id));
end $$;

create function public.record_payment(p_student uuid, p_amount bigint, p_method text, p_key text, p_provider text default null, p_ref text default null, p_payer text default null, p_invoice uuid default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid; v_id uuid;
begin
  select establishment_id into v_est from student_records where id = p_student;
  perform app_private.require(v_est, 'finance.collect');
  -- Un double clic ou un renvoi réseau retrouve le même paiement.
  select id into v_id from payments where idempotency_key = p_key and establishment_id = v_est;
  if v_id is not null then return v_id; end if;
  if coalesce(p_amount, 0) <= 0 then perform app_private.fail('Le montant doit être supérieur à zéro'); end if;
  if p_method <> 'cash' and char_length(coalesce(trim(p_ref), '')) < 3 then perform app_private.fail('La référence de l''opération est obligatoire'); end if;
  insert into payments (establishment_id, student_record_id, amount, method, provider, provider_ref, payer_name, idempotency_key, requested_invoice_id, received_by)
  values (v_est, p_student, p_amount, p_method, nullif(p_provider, ''), nullif(trim(p_ref), ''), nullif(trim(p_payer), ''), p_key, p_invoice, auth.uid()) returning id into v_id;
  perform app_private.confirm(v_id);
  return v_id;
end $$;

-- Demande de la famille : rien n'est encaissé tant que l'opérateur n'a pas confirmé.
create function public.request_payment(p_student uuid, p_amount bigint, p_provider text, p_phone text, p_key text, p_invoice uuid default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_est uuid; v_id uuid;
begin
  if p_student not in (select my_students()) then raise exception 'Élève introuvable' using errcode = '42501'; end if;
  select establishment_id into v_est from student_records where id = p_student;
  select id into v_id from payments where idempotency_key = p_key and student_record_id = p_student;
  if v_id is not null then return v_id; end if;
  if coalesce(p_amount, 0) < 100 then perform app_private.fail('Le montant minimum est de 100 F'); end if;
  if p_amount > (select coalesce(sum(balance), 0) from invoices where student_record_id = p_student) then perform app_private.fail('Le montant dépasse ce qui reste à payer'); end if;
  if char_length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 8 then perform app_private.fail('Numéro de téléphone invalide'); end if;
  if p_invoice is not null and not exists (select 1 from invoices where id = p_invoice and student_record_id = p_student) then perform app_private.fail('Facture introuvable'); end if;
  insert into payments (establishment_id, student_record_id, amount, method, provider, payer_phone, payer_name, idempotency_key, requested_invoice_id)
  values (v_est, p_student, p_amount, 'mobile_money', p_provider, p_phone, (select full_name from profiles where id = auth.uid()), p_key, p_invoice) returning id into v_id;
  return v_id;
end $$;

create function public.settle_pending_payment(p_payment uuid, p_ref text, p_accept boolean default true) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare y payments;
begin
  select * into y from payments where id = p_payment for update;
  perform app_private.require(y.establishment_id, 'finance.collect');
  if y.status <> 'pending' then perform app_private.fail('Ce paiement est déjà traité'); end if;
  if char_length(coalesce(trim(p_ref), '')) < 3 then perform app_private.fail('Indiquez la référence de l''opérateur, ou le motif du refus'); end if;
  if p_accept then
    update payments set provider_ref = trim(p_ref), received_by = auth.uid() where id = y.id;
    perform app_private.confirm(y.id);
  else update payments set status = 'failed', failure_reason = trim(p_ref) where id = y.id; end if;
end $$;

-- HMAC-SHA256 écrit avec les fonctions natives : aucune extension requise.
create function app_private.hmac_sha256(p_message text, p_key text) returns text
language plpgsql immutable as $$
declare k bytea := convert_to(p_key, 'UTF8'); ipad bytea := decode(repeat('36', 64), 'hex'); opad bytea := decode(repeat('5c', 64), 'hex'); i integer;
begin
  if length(k) > 64 then k := sha256(k); end if;
  for i in 0 .. length(k) - 1 loop
    ipad := set_byte(ipad, i, get_byte(ipad, i) # get_byte(k, i));
    opad := set_byte(opad, i, get_byte(opad, i) # get_byte(k, i));
  end loop;
  return encode(sha256(opad || sha256(ipad || convert_to(p_message, 'UTF8'))), 'hex');
end $$;

create function public.save_gateway(p_est uuid, p_provider text, p_label text, p_secret text, p_status text default 'active') returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  perform app_private.require(p_est, 'integrations.manage');
  select id into v_id from payment_gateways where establishment_id = p_est and provider = p_provider;
  if v_id is null and char_length(coalesce(p_secret, '')) < 16 then perform app_private.fail('Le secret doit contenir au moins 16 caractères'); end if;
  insert into payment_gateways (establishment_id, provider, merchant_label, secret, status) values (p_est, p_provider, p_label, coalesce(p_secret, ''), p_status)
  on conflict (establishment_id, provider) do update set merchant_label = excluded.merchant_label, status = excluded.status, secret = case when char_length(excluded.secret) >= 16 then excluded.secret else payment_gateways.secret end
  returning id into v_id;
  return v_id;
end $$;

-- Retour d'un opérateur. Seule une signature valide agit. Corps attendu :
-- {"idempotency_key":"…","amount":25000,"status":"success","reference":"…"}
create function public.gateway_callback(p_gateway uuid, p_body text, p_signature text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare g payment_gateways; b jsonb; y payments;
begin
  select * into g from payment_gateways where id = p_gateway and status = 'active';
  if g.id is null or app_private.hmac_sha256(p_body, g.secret) <> lower(coalesce(p_signature, '')) then return jsonb_build_object('ok', false, 'error', 'signature'); end if;
  b := p_body::jsonb;
  select * into y from payments where idempotency_key = b ->> 'idempotency_key' and establishment_id = g.establishment_id and provider = g.provider for update;
  if y.id is null then return jsonb_build_object('ok', false, 'error', 'unknown_payment'); end if;
  if y.status <> 'pending' then return jsonb_build_object('ok', true, 'status', y.status); end if;
  if b ->> 'status' <> 'success' then
    update payments set status = 'failed', failure_reason = coalesce(b ->> 'reason', 'Refusé par l''opérateur'), provider_ref = b ->> 'reference' where id = y.id;
    return jsonb_build_object('ok', true, 'status', 'failed');
  end if;
  if (b ->> 'amount')::bigint is distinct from y.amount then
    update payments set status = 'failed', failure_reason = format('Écart de montant : %s attendu, %s reçu', y.amount, b ->> 'amount'), provider_ref = b ->> 'reference' where id = y.id;
    return jsonb_build_object('ok', true, 'status', 'failed');
  end if;
  update payments set provider_ref = b ->> 'reference' where id = y.id;
  perform app_private.confirm(y.id);
  return jsonb_build_object('ok', true, 'status', 'confirmed');
end $$;

create function public.refund_payment(p_payment uuid, p_amount bigint, p_reason text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare y payments; v_done bigint; v_free bigint; v_need bigint; r record; v_take bigint; v_session uuid; v_id uuid; v_label text;
begin
  select * into y from payments where id = p_payment for update;
  perform app_private.require(y.establishment_id, 'finance.refund');
  if y.status <> 'confirmed' then perform app_private.fail('Seul un paiement confirmé se rembourse'); end if;
  if char_length(coalesce(trim(p_reason), '')) < 5 then perform app_private.fail('Le motif du remboursement est obligatoire'); end if;
  select coalesce(sum(amount), 0) into v_done from refunds where payment_id = y.id;
  if coalesce(p_amount, 0) <= 0 or p_amount > y.amount - v_done then perform app_private.fail(format('Montant remboursable : %s F', y.amount - v_done)); end if;
  if y.method = 'cash' then
    select id into v_session from cash_sessions where establishment_id = y.establishment_id and cashier_id = auth.uid() and status = 'open' for update;
    if v_session is null then perform app_private.fail('Ouvrez d''abord votre caisse'); end if;
  end if;
  insert into refunds (establishment_id, payment_id, amount, reason) values (y.establishment_id, y.id, p_amount, trim(p_reason)) returning id into v_id;
  select y.amount - v_done - coalesce(sum(amount), 0) into v_free from payment_allocations where payment_id = y.id;
  v_need := greatest(p_amount - greatest(v_free, 0), 0);
  for r in select invoice_id, sum(amount) as amount from payment_allocations where payment_id = y.id group by invoice_id having sum(amount) > 0 loop
    exit when v_need <= 0;
    v_take := least(v_need, r.amount);
    insert into payment_allocations (establishment_id, payment_id, invoice_id, amount) values (y.establishment_id, y.id, r.invoice_id, -v_take);
    perform app_private.refresh_invoice(r.invoice_id);
    v_need := v_need - v_take;
  end loop;
  if v_done + p_amount = y.amount then update payments set status = 'reversed' where id = y.id; end if;
  v_label := 'Remboursement ' || coalesce(y.number, '');
  if v_session is not null then insert into cash_movements (establishment_id, session_id, payment_id, direction, amount, label) values (y.establishment_id, v_session, y.id, 'out', p_amount, v_label); end if;
  perform app_private.post(y.establishment_id, case when y.method = 'cash' then 'CAI' else 'BNQ' end, v_label, 'refund', v_id, jsonb_build_array(
    jsonb_build_object('code', '411', 'name', 'Clients — familles', 'kind', 'asset', 'debit', p_amount, 'student', y.student_record_id),
    app_private.treasury(y.method) || jsonb_build_object('credit', p_amount)));
  return v_id;
end $$;

-- ─── Caisse ───────────────────────────────────────────────────────────────
create function public.open_cash_session(p_est uuid, p_amount bigint) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  perform app_private.require(p_est, 'finance.collect');
  if exists (select 1 from cash_sessions where establishment_id = p_est and cashier_id = auth.uid() and status = 'open') then perform app_private.fail('Votre caisse est déjà ouverte'); end if;
  insert into cash_sessions (establishment_id, cashier_id, opening_amount) values (p_est, auth.uid(), coalesce(p_amount, 0)) returning id into v_id;
  return v_id;
end $$;

create function public.close_cash_session(p_session uuid, p_counted bigint, p_reason text default null) returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare s cash_sessions; v_expected bigint; v_gap bigint;
begin
  select * into s from cash_sessions where id = p_session for update;
  if s.id is null or s.cashier_id <> auth.uid() then raise exception 'Un caissier ne clôture que sa propre caisse' using errcode = '42501'; end if;
  if s.status = 'closed' then perform app_private.fail('Cette caisse est déjà clôturée'); end if;
  select s.opening_amount + coalesce(sum(case direction when 'in' then amount else -amount end), 0) into v_expected from cash_movements where session_id = s.id;
  v_gap := p_counted - v_expected;
  if v_gap <> 0 and char_length(coalesce(trim(p_reason), '')) < 5 then perform app_private.fail(format('Écart de %s F : justifiez-le pour clôturer', v_gap)); end if;
  update cash_sessions set status = 'closed', closed_at = now(), expected_amount = v_expected, counted_amount = p_counted, variance = v_gap, variance_reason = nullif(trim(p_reason), '') where id = s.id;
  if v_gap <> 0 then
    perform app_private.post(s.establishment_id, 'CAI', 'Écart de caisse', 'cash_session', s.id, jsonb_build_array(
      jsonb_build_object('code', '571', 'name', 'Caisse', 'kind', 'asset', 'debit', greatest(v_gap, 0), 'credit', greatest(-v_gap, 0)),
      jsonb_build_object('code', case when v_gap > 0 then '758' else '658' end, 'name', 'Écarts de caisse', 'kind', case when v_gap > 0 then 'income' else 'expense' end, 'debit', greatest(-v_gap, 0), 'credit', greatest(v_gap, 0))));
  end if;
  return v_gap;
end $$;

-- ─── Dépenses : une dépense payée s'écrit une seule fois ──────────────────
create function app_private.expense_flow() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' then
    if old.status = 'paid' then raise exception 'Une dépense payée ne se modifie plus' using errcode = 'P0001'; end if;
    if new.status = 'paid' and old.status <> 'approved' then raise exception 'Une dépense s''approuve avant d''être payée' using errcode = 'P0001'; end if;
    if new.status = 'paid' then
      perform app_private.post(new.establishment_id, 'ACH', new.label, 'expense', new.id, jsonb_build_array(
        jsonb_build_object('code', new.account_code, 'name', 'Charges ' || new.account_code, 'kind', 'expense', 'debit', new.amount, 'center', new.cost_center_id),
        app_private.treasury(new.method) || jsonb_build_object('credit', new.amount)));
    end if;
  elsif new.status <> 'submitted' and auth.uid() is not null then new.status := 'submitted'; end if;
  return new;
end $$;
create trigger c_depense before insert or update on public.expenses for each row execute function app_private.expense_flow();

-- ─── Relances ─────────────────────────────────────────────────────────────
create function public.run_reminders(p_est uuid) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare r record; n integer := 0;
begin
  perform app_private.require(p_est, 'finance.invoice');
  for r in
    select i.id, i.number, i.label, i.balance, i.due_on, i.student_record_id, s.full_name, max(x.step) as step
    from invoices i join establishments e on e.id = i.establishment_id join student_records s on s.id = i.student_record_id
    cross join lateral unnest(e.reminder_steps) as x (step)
    where i.establishment_id = p_est and i.balance > 0 and i.kind = 'invoice' and current_date >= i.due_on + x.step
    group by i.id, s.full_name
    having not exists (select 1 from reminders m where m.invoice_id = i.id and m.step >= max(x.step))
  loop
    insert into reminders (establishment_id, invoice_id, step, channel) values (p_est, r.id, r.step, 'famille');
    perform app_private.notify_family(r.student_record_id, 'relance', 'Échéance dépassée : ' || r.label, format('Il reste %s F à régler pour %s (facture %s, échéance du %s). Si vous avez déjà payé, ne tenez pas compte de ce message.', replace(to_char(r.balance, 'FM999G999G999G999'), ',', ' '), r.full_name, r.number, to_char(r.due_on, 'DD/MM/YYYY')));
    n := n + 1;
  end loop;
  return n;
end $$;

create function public.trial_balance(p_est uuid, p_from date default null, p_to date default null)
returns table (code text, name text, kind text, debit bigint, credit bigint)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform app_private.require(p_est, 'finance.accounting');
  return query select a.code, a.name, a.kind, coalesce(sum(l.debit), 0)::bigint, coalesce(sum(l.credit), 0)::bigint
  from ledger_accounts a join journal_lines l on l.account_id = a.id join journal_entries e on e.id = l.entry_id
  where a.establishment_id = p_est and (p_from is null or e.entry_date >= p_from) and (p_to is null or e.entry_date <= p_to) group by a.id order by a.code;
end $$;

create function public.budget_tracking(p_est uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not (can(p_est, 'finance.accounting') or can(p_est, 'analytics.view')) then raise exception 'Droit insuffisant' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'label', b.label, 'kind', b.kind, 'account', b.account_code, 'center', c.name, 'planned', b.planned,
    'actual', coalesce((select sum(case b.kind when 'expense' then l.debit - l.credit else l.credit - l.debit end) from journal_lines l join journal_entries e on e.id = l.entry_id join ledger_accounts a on a.id = l.account_id
      where e.establishment_id = p_est and a.code like b.account_code || '%' and e.entry_date between y.starts_on and y.ends_on and (b.cost_center_id is null or l.cost_center_id = b.cost_center_id)), 0)) order by b.kind, b.label), '[]')
    from budgets b join academic_years y on y.id = b.academic_year_id and y.status = 'current' left join cost_centers c on c.id = b.cost_center_id where b.establishment_id = p_est and b.archived_at is null);
end $$;

-- ─── Paie ─────────────────────────────────────────────────────────────────
create function public.prepare_payroll(p_est uuid, p_period date) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare r payroll_runs; s record; c record; v_slip uuid; v_month date := date_trunc('month', p_period)::date; v_end date; v_gross bigint; v_ded bigint; v_emp bigint; v_amount bigint; v_base bigint; v_hours numeric; v_pos integer;
begin
  perform app_private.require(p_est, 'payroll.manage');
  v_end := (v_month + interval '1 month - 1 day')::date;
  insert into payroll_runs (establishment_id, period) values (p_est, v_month) on conflict (establishment_id, period) do nothing;
  select * into r from payroll_runs where establishment_id = p_est and period = v_month for update;
  if r.status <> 'draft' then perform app_private.fail('Cette paie est déjà validée'); end if;
  delete from payslips where run_id = r.id;
  for s in select st.id, st.staff_number, k.base_salary, k.hourly_rate from staff_records st join contracts k on k.staff_id = st.id and k.status = 'active' where st.establishment_id = p_est and st.status in ('active', 'on_leave') and k.starts_on <= v_end and coalesce(k.ends_on, 'infinity') >= v_month order by st.staff_number loop
    v_pos := 0; v_gross := 0; v_ded := 0; v_emp := 0;
    insert into payslips (establishment_id, run_id, staff_id, number, gross, deductions, net) values (p_est, r.id, s.id, 'BP-' || to_char(v_month, 'YYYYMM') || '-' || s.staff_number, 0, 0, 0) returning id into v_slip;
    if s.base_salary > 0 then
      insert into payslip_lines (establishment_id, payslip_id, label, kind, amount, position) values (p_est, v_slip, 'Salaire de base', 'earning', s.base_salary, 0); v_gross := s.base_salary;
    end if;
    select coalesce(sum(extra_hours), 0) into v_hours from staff_attendance where staff_id = s.id and on_date between v_month and v_end;
    if v_hours > 0 and coalesce(s.hourly_rate, 0) > 0 then
      v_amount := round(v_hours * s.hourly_rate);
      insert into payslip_lines (establishment_id, payslip_id, label, kind, base, amount, position) values (p_est, v_slip, format('Heures complémentaires (%s h)', replace(trim_scale(v_hours)::text, '.', ',')), 'earning', s.hourly_rate, v_amount, 1); v_gross := v_gross + v_amount;
    end if;
    for c in select label, kind, amount from staff_pay_items where staff_id = s.id and archived_at is null and starts_on <= v_end and coalesce(ends_on, 'infinity') >= v_month order by kind desc loop
      v_pos := v_pos + 1;
      insert into payslip_lines (establishment_id, payslip_id, label, kind, amount, position) values (p_est, v_slip, c.label, c.kind, c.amount, case c.kind when 'earning' then 10 else 60 end + v_pos);
      if c.kind = 'earning' then v_gross := v_gross + c.amount; else v_ded := v_ded + c.amount; end if;
    end loop;
    for c in select * from payroll_components where establishment_id = p_est and archived_at is null and applies_from <= v_end order by position loop
      v_base := least(v_gross, coalesce(c.ceiling, v_gross));
      v_amount := coalesce(c.amount, round(v_base * c.rate / 100));
      if v_amount = 0 then continue; end if;
      insert into payslip_lines (establishment_id, payslip_id, label, kind, base, rate, amount, position) values (p_est, v_slip, c.name, c.kind, v_base, c.rate, v_amount, 30 + c.position);
      if c.kind = 'earning' then v_gross := v_gross + v_amount; elsif c.kind = 'deduction' then v_ded := v_ded + v_amount; else v_emp := v_emp + v_amount; end if;
    end loop;
    for c in select id, amount from salary_advances where staff_id = s.id and status = 'approved' and granted_on <= v_end loop
      insert into payslip_lines (establishment_id, payslip_id, label, kind, amount, position) values (p_est, v_slip, 'Avance sur salaire', 'deduction', c.amount, 90); v_ded := v_ded + c.amount;
    end loop;
    if v_ded > v_gross then perform app_private.fail(format('Les retenues dépassent le brut pour le matricule %s', s.staff_number)); end if;
    update payslips set gross = v_gross, deductions = v_ded, net = v_gross - v_ded, employer_charges = v_emp where id = v_slip;
  end loop;
  update payroll_runs set gross_total = x.g, net_total = x.n, employer_total = x.e from (select coalesce(sum(gross), 0) g, coalesce(sum(net), 0) n, coalesce(sum(employer_charges), 0) e from payslips where run_id = r.id) x where id = r.id;
  return r.id;
end $$;

create function public.advance_payroll(p_run uuid) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare r payroll_runs; v_label text; v_adv bigint;
begin
  select * into r from payroll_runs where id = p_run for update;
  perform app_private.require(r.establishment_id, 'payroll.manage');
  v_label := 'Paie ' || to_char(r.period, 'MM/YYYY');
  if r.status = 'draft' then
    if r.gross_total = 0 then perform app_private.fail('Aucun bulletin à valider'); end if;
    select coalesce(sum(l.amount), 0) into v_adv from payslip_lines l join payslips p on p.id = l.payslip_id where p.run_id = r.id and l.label = 'Avance sur salaire';
    perform app_private.post(r.establishment_id, 'PAI', v_label, 'payroll', r.id, jsonb_build_array(
      '{"code":"661","name":"Rémunérations du personnel","kind":"expense"}'::jsonb || jsonb_build_object('debit', r.gross_total),
      '{"code":"664","name":"Charges sociales","kind":"expense"}'::jsonb || jsonb_build_object('debit', r.employer_total),
      '{"code":"421","name":"Personnel, avances","kind":"asset"}'::jsonb || jsonb_build_object('credit', v_adv),
      '{"code":"422","name":"Personnel, rémunérations dues","kind":"liability"}'::jsonb || jsonb_build_object('credit', r.net_total),
      '{"code":"431","name":"Organismes sociaux et fiscaux","kind":"liability"}'::jsonb || jsonb_build_object('credit', r.gross_total - r.net_total - v_adv + r.employer_total)));
    update salary_advances a set status = 'recovered', payslip_id = p.id from payslips p where p.run_id = r.id and p.staff_id = a.staff_id and a.status = 'approved' and a.granted_on < r.period + interval '1 month';
    update payroll_runs set status = 'validated' where id = r.id; return 'validated';
  elsif r.status = 'validated' then
    perform app_private.post(r.establishment_id, 'BNQ', v_label || ' — virement', 'payroll_payment', r.id, jsonb_build_array(
      '{"code":"422","name":"Personnel, rémunérations dues","kind":"liability"}'::jsonb || jsonb_build_object('debit', r.net_total),
      '{"code":"521","name":"Banque","kind":"asset"}'::jsonb || jsonb_build_object('credit', r.net_total)));
    update payroll_runs set status = 'paid' where id = r.id; return 'paid';
  end if;
  perform app_private.fail('Cette paie est déjà réglée'); return null;
end $$;

-- ─── Bibliothèque ─────────────────────────────────────────────────────────
create function public.lend_copy(p_copy uuid, p_student uuid, p_staff uuid, p_due date) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare c copies; e establishments; v_id uuid;
begin
  select * into c from copies where id = p_copy for update;
  perform app_private.require(c.establishment_id, 'library.manage');
  select * into e from establishments where id = c.establishment_id;
  if c.status <> 'available' then perform app_private.fail('Cet exemplaire n''est pas disponible'); end if;
  if p_due < current_date then perform app_private.fail('La date de retour est passée'); end if;
  if p_student is not null and (select count(*) from loans where student_record_id = p_student and returned_on is null) >= e.library_max_loans then perform app_private.fail(format('Cet élève a déjà %s livres', e.library_max_loans)); end if;
  insert into loans (establishment_id, copy_id, student_record_id, staff_id, due_on) values (c.establishment_id, c.id, p_student, p_staff, p_due) returning id into v_id;
  update copies set status = 'loaned' where id = c.id;
  update holds set status = 'fulfilled' where work_id = c.work_id and student_record_id = p_student and status in ('waiting', 'ready');
  return v_id;
end $$;

create function public.return_loan(p_loan uuid, p_outcome text default 'rendu') returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare l loans; v_penalty bigint; v_rate bigint; v_next uuid; v_work uuid;
begin
  select * into l from loans where id = p_loan for update;
  perform app_private.require(l.establishment_id, 'library.manage');
  if l.returned_on is not null then perform app_private.fail('Ce livre est déjà rendu'); end if;
  select library_penalty_per_day into v_rate from establishments where id = l.establishment_id;
  v_penalty := greatest(current_date - l.due_on, 0) * v_rate;
  update loans set returned_on = current_date, penalty = v_penalty, outcome = p_outcome where id = l.id;
  update copies set status = case p_outcome when 'perdu' then 'lost' else 'available' end, condition = case p_outcome when 'abime' then 'abime' else condition end where id = l.copy_id returning work_id into v_work;
  if p_outcome <> 'perdu' then
    select id into v_next from holds where work_id = v_work and status = 'waiting' order by created_at limit 1;
    update holds set status = 'ready' where id = v_next;
  end if;
  return v_penalty;
end $$;
