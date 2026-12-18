-- GNOSIS 020 : effacer les données d'un établissement (ex. sortir de la démonstration).
-- Réservé à un administrateur actif, confirmé par le sigle de l'établissement.
-- Conservés : l'établissement, ses modules et rôles, les comptes du personnel (personne + fiche),
-- les contenus de la plateforme d'apprentissage et, au choix, la structure (années, classes, matières, frais…).

create function public.purge_establishment(p_est uuid, p_confirm text, p_keep_structure boolean default true, p_wipe_audit boolean default false)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  e establishments;
  v_keep text[] := array['establishments', 'establishment_modules', 'establishment_role_capabilities', 'role_limits', 'memberships', 'staff_roles', 'audit_logs', 'formations'];
  v_structure text[] := array['academic_years', 'terms', 'calendar_days', 'campuses', 'departments', 'cycles', 'levels', 'programs', 'program_subjects', 'classes',
    'subjects', 'rooms', 'bell_slots', 'grading_schemes', 'fee_types', 'fee_plans', 'fee_plan_lines', 'ledger_accounts', 'cost_centers', 'custom_fields',
    'message_templates', 'payroll_components', 'payment_gateways', 'webhook_endpoints', 'api_keys'];
  v_persons uuid[]; v_pending text[]; v_next text[]; t text; r record; v_rows bigint; v_total bigint := 0; v_pass integer := 0;
  v_errors jsonb := '{}'; v_sql text;
begin
  select * into e from establishments where id = p_est;
  if e.id is null then perform app_private.fail('Établissement introuvable'); end if;
  if not exists (select 1 from memberships where profile_id = auth.uid() and establishment_id = p_est and role = 'admin' and status = 'active') then
    raise exception 'Réservé à un administrateur de l''établissement' using errcode = '42501';
  end if;
  if upper(trim(coalesce(p_confirm, ''))) <> upper(e.code) then perform app_private.fail('Saisissez exactement le sigle de l''établissement pour confirmer'); end if;
  if p_keep_structure then v_keep := v_keep || v_structure; end if;

  perform set_config('app.skip_audit', 'on', true);
  -- Personnes gardées : celles qui ont un compte du personnel dans l'établissement.
  v_persons := array(select p.id from persons p where p.establishment_id = p_est
    and p.profile_id in (select m.profile_id from memberships m where m.establishment_id = p_est));

  -- Liens tenus par des lignes conservées vers des lignes effacées : remis à vide.
  for r in
    select cl.relname as src, a.attname as col, rf.relname as dst
    from pg_constraint con
    join pg_class cl on cl.oid = con.conrelid join pg_namespace n on n.oid = cl.relnamespace
    join pg_class rf on rf.oid = con.confrelid
    join pg_attribute a on a.attrelid = con.conrelid and a.attnum = con.conkey[1]
    where con.contype = 'f' and n.nspname = 'public' and array_length(con.conkey, 1) = 1 and not a.attnotnull
      and (cl.relname = any(v_keep) or cl.relname in ('persons', 'staff_records'))
      and rf.relname <> all(v_keep)
      and exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = cl.relname and c.column_name = 'establishment_id')
      and exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = rf.relname and c.column_name = 'establishment_id')
  loop
    if r.dst = 'persons' then
      execute format('update public.%I set %I = null where establishment_id = $1 and %I is not null and not (%I = any($2))', r.src, r.col, r.col, r.col) using p_est, v_persons;
    elsif r.dst = 'staff_records' then
      execute format('update public.%I set %I = null where establishment_id = $1 and %I is not null and %I not in (select id from public.staff_records where person_id = any($2))', r.src, r.col, r.col, r.col) using p_est, v_persons;
    else
      execute format('update public.%I set %I = null where establishment_id = $1 and %I is not null', r.src, r.col, r.col) using p_est;
    end if;
  end loop;
  if not p_keep_structure then
    delete from formation_classes where class_id in (select id from classes where establishment_id = p_est);
  end if;

  -- Effacement, table par table ; une table encore référencée est reprise au tour suivant.
  v_pending := array(select c.table_name::text from information_schema.columns c join information_schema.tables tb on tb.table_schema = c.table_schema and tb.table_name = c.table_name
    where c.table_schema = 'public' and c.column_name = 'establishment_id' and tb.table_type = 'BASE TABLE' and c.table_name <> all(v_keep) order by 1);
  while coalesce(array_length(v_pending, 1), 0) > 0 and v_pass < 30 loop
    v_pass := v_pass + 1; v_next := '{}';
    foreach t in array v_pending loop
      v_sql := case t
        when 'persons' then 'delete from public.persons where establishment_id = $1 and not (id = any($2))'
        when 'staff_records' then 'delete from public.staff_records where establishment_id = $1 and not (person_id = any($2))'
        else format('delete from public.%I where establishment_id = $1', t) end;
      begin
        execute v_sql using p_est, v_persons;
        get diagnostics v_rows = row_count;
        v_total := v_total + v_rows;
        v_errors := v_errors - t;
      exception when others then
        v_next := v_next || t;
        v_errors := v_errors || jsonb_build_object(t, sqlerrm);
      end;
    end loop;
    exit when v_next = v_pending;
    v_pending := v_next;
  end loop;

  if p_wipe_audit then delete from audit_logs where establishment_id = p_est; end if;
  update establishments set is_demo = false where id = p_est;
  perform set_config('app.skip_audit', 'off', true);
  insert into audit_logs (establishment_id, actor_id, action, entity, entity_id, details)
  values (p_est, auth.uid(), 'purge', 'establishments', p_est::text, jsonb_build_object('lignes', v_total, 'structure_conservee', p_keep_structure, 'journal_efface', p_wipe_audit));
  return jsonb_build_object('rows', v_total, 'passes', v_pass, 'left', coalesce(to_jsonb(v_pending), '[]'), 'errors', case when coalesce(array_length(v_pending, 1), 0) > 0 then v_errors else '{}' end);
end $$;

revoke execute on function public.purge_establishment(uuid, text, boolean, boolean) from public, anon;
grant execute on function public.purge_establishment(uuid, text, boolean, boolean) to authenticated;
