import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { seedDemo } from "../lib/demo/seed";
import { createDb, type Db } from "./helpers/db";

describe("GNOSIS : devis, factures détaillées et écritures", () => {
  let db: Db;
  let est: string;
  let other: string;
  let student: string;
  let uid: Record<string, string>;

  before(async () => {
    db = await createDb();
    await db.root("begin");
    const r = await seedDemo((sql, params) => db.root(sql, params), { password: "motdepasse-demo", small: true });
    await db.root("commit");
    est = r.establishmentId;
    uid = r.uid;
    const [o] = await db.root<{ id: string }>(`select id from public.establishments where id <> $1 limit 1`, [est]);
    other = o.id;
    const [s] = await db.root<{ id: string }>(`select id from public.student_records where establishment_id = $1 limit 1`, [est]);
    student = s.id;
  });

  const lines = JSON.stringify([
    { label: "Frais de scolarité", quantity: 1, unit: 150000, discount: 10000 },
    { label: "Tenue scolaire", quantity: 2, unit: 7500 },
  ]);
  const balanced = async (invoice: string) => {
    const [b] = await db.root<{ d: string; c: string }>(
      `select sum(l.debit)::text d, sum(l.credit)::text c from public.journal_lines l join public.journal_entries e on e.id = l.entry_id where e.source_type = 'invoice' and e.source_id = $1`, [invoice]);
    return [Number(b.d), Number(b.c)];
  };

  it("le comptable établit un devis numéroté dont le total suit les lignes", async () => {
    const [q] = await db.as<{ id: string }>(uid.accountant, `select public.save_quote($1, null, $2::jsonb, $3::jsonb) as id`,
      [est, JSON.stringify({ student, label: "Rentrée 2027" }), lines]);
    const [row] = await db.as<{ number: string; total: string; client_name: string; valid_until: string; issued_on: string }>(uid.accountant,
      `select number, total::text, client_name, valid_until::text, issued_on::text from public.quotes where id = $1`, [q.id]);
    assert.match(row.number, /^DEV-\d{4}-\d{6}$/);
    assert.equal(Number(row.total), 155000);
    assert.ok(row.client_name.length > 1);
    assert.ok(row.valid_until > row.issued_on);
  });

  it("un devis accepté devient une facture équilibrée, une seule fois", async () => {
    const [q] = await db.as<{ id: string }>(uid.accountant, `select public.save_quote($1, null, $2::jsonb, $3::jsonb) as id`,
      [est, JSON.stringify({ student, label: "Fournitures" }), lines]);
    await db.as(uid.accountant, `select public.set_quote_status($1, 'accepted')`, [q.id]);
    const [inv] = await db.as<{ id: string }>(uid.accountant, `select public.convert_quote($1, current_date + 10) as id`, [q.id]);
    const [i] = await db.root<{ total: string; n: string; status: string }>(
      `select i.total::text, (select count(*) from public.invoice_lines where invoice_id = i.id)::text n, q.status from public.invoices i join public.quotes q on q.invoice_id = i.id where i.id = $1`, [inv.id]);
    assert.equal(Number(i.total), 155000);
    assert.equal(Number(i.n), 2);
    assert.equal(i.status, "invoiced");
    assert.deepEqual(await balanced(inv.id), [155000, 155000]);
    await assert.rejects(db.as(uid.accountant, `select public.convert_quote($1)`, [q.id]), /déjà facturé/);
    await assert.rejects(db.as(uid.accountant, `select public.save_quote($1, $2, $3::jsonb, $4::jsonb)`, [est, q.id, JSON.stringify({ student, label: "Autre" }), lines]), /ne se modifie plus/);
  });

  it("une facture sur plusieurs lignes refuse les lignes incohérentes", async () => {
    const [inv] = await db.as<{ id: string }>(uid.accountant, `select public.create_invoice_lines($1, 'Activités', current_date + 30, $2::jsonb) as id`, [student, lines]);
    assert.deepEqual(await balanced(inv.id), [155000, 155000]);
    await assert.rejects(db.as(uid.accountant, `select public.create_invoice_lines($1, 'Vide', current_date, '[]'::jsonb)`, [student]), /au moins une ligne/);
    await assert.rejects(db.as(uid.accountant, `select public.create_invoice_lines($1, 'Remise', current_date, $2::jsonb)`,
      [student, JSON.stringify([{ label: "x", quantity: 1, unit: 100, discount: 500 }])]), /remise dépasse/);
  });

  it("les autres rôles ne voient ni n'établissent de devis", async () => {
    await assert.rejects(db.as(uid.teacher, `select public.save_quote($1, null, $2::jsonb, $3::jsonb)`, [est, JSON.stringify({ student, label: "Test" }), lines]), /droit/);
    for (const who of [uid.teacher, uid.parent, uid.student]) assert.equal((await db.as(who, `select 1 from public.quotes`)).length, 0);
    await assert.rejects(db.as(uid.accountant, `insert into public.quotes (establishment_id, number, client_name, label, valid_until) values ($1, 'X', 'Famille', 'Objet', current_date)`, [est]), /permission|policy|security/i);
    await assert.rejects(db.as(uid.accountant, `select public.save_quote($1, null, $2::jsonb, $3::jsonb)`, [other, JSON.stringify({ client_name: "Famille", label: "Test" }), lines]), /droit/);
  });

  it("une écriture manuelle doit être équilibrée et utiliser des comptes existants", async () => {
    await db.root(`insert into public.ledger_accounts (establishment_id, code, name, kind) values ($1, '6051', 'Fournitures', 'expense'), ($1, '5211', 'Banque test', 'asset') on conflict do nothing`, [est]);
    const ok = JSON.stringify([{ code: "6051", debit: 25000 }, { code: "5211", credit: 25000 }]);
    const [e] = await db.as<{ id: string }>(uid.accountant, `select public.post_manual_entry($1, 'OD', current_date, 'Achat de craies', $2::jsonb) as id`, [est, ok]);
    const [row] = await db.root<{ number: string; source_type: string }>(`select number, source_type from public.journal_entries where id = $1`, [e.id]);
    assert.match(row.number, /^OD-\d{4}-\d{6}$/);
    assert.equal(row.source_type, "manual");
    await assert.rejects(db.as(uid.accountant, `select public.post_manual_entry($1, 'OD', current_date, 'Déséquilibre', $2::jsonb)`,
      [est, JSON.stringify([{ code: "6051", debit: 100 }, { code: "5211", credit: 90 }])]), /déséquilibrée/);
    await assert.rejects(db.as(uid.accountant, `select public.post_manual_entry($1, 'OD', current_date, 'Compte absent', $2::jsonb)`,
      [est, JSON.stringify([{ code: "999999", debit: 100 }, { code: "5211", credit: 100 }])]), /absent du plan/);
    await assert.rejects(db.as(uid.teacher, `select public.post_manual_entry($1, 'OD', current_date, 'Sans droit', $2::jsonb)`, [est, ok]), /droit/);
  });

  it("seule la direction dépose le logo de l'école", async () => {
    await db.as(uid.director, `insert into storage.objects (bucket_id, name) values ('establishment-branding', $1)`, [`${est}/logo-1.png`]);
    await db.as(uid.director, `update public.establishments set logo_path = $2, legal_id = 'NIF 1000', document_style = 'moderne' where id = $1`, [est, `${est}/logo-1.png`]);
    const [e] = await db.as<{ logo_path: string }>(uid.teacher, `select logo_path from public.establishments where id = $1`, [est]);
    assert.equal(e.logo_path, `${est}/logo-1.png`);
    // La comptable n'a pas la gestion de l'établissement : ni ici, ni ailleurs.
    await assert.rejects(db.as(uid.accountant, `insert into storage.objects (bucket_id, name) values ('establishment-branding', $1)`, [`${other}/logo.png`]), /row-level security|policy/i);
    await assert.rejects(db.as(uid.teacher, `insert into storage.objects (bucket_id, name) values ('establishment-branding', $1)`, [`${est}/x.png`]), /row-level security|policy/i);
    await assert.rejects(db.as(uid.director, `update public.establishments set logo_path = 'pas un chemin' where id = $1`, [est]), /check|violates/i);
  });
});
