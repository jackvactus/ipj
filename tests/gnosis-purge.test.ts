import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { seedDemo } from "../lib/demo/seed";
import { createDb, type Db } from "./helpers/db";

describe("GNOSIS : effacement des données d'un établissement", () => {
  let db: Db;
  let est: string;
  let director: string;
  let teacher: string;

  before(async () => {
    db = await createDb();
    await db.root("begin");
    const r = await seedDemo((sql, params) => db.root(sql, params), { password: "motdepasse-demo", small: true });
    await db.root("commit");
    est = r.establishmentId;
    director = r.uid.director;
    teacher = r.uid.teacher;
  });

  const count = async (table: string) => Number((await db.root<{ n: string }>(`select count(*) n from public.${table} where establishment_id = $1`, [est]))[0].n);

  it("refuse un non-administrateur et une confirmation erronée", async () => {
    await assert.rejects(db.as(teacher, `select public.purge_establishment($1, 'PALM')`, [est]), /administrateur/);
    await assert.rejects(db.as(director, `select public.purge_establishment($1, 'MAUVAIS')`, [est]), /sigle/);
    assert.ok((await count("student_records")) > 0);
  });

  it("efface les données, garde la structure, l'administrateur et les comptes du personnel", async () => {
    const classes = await count("classes");
    const [res] = await db.as<{ r: { rows: number; left: string[] } }>(director, `select public.purge_establishment($1, 'palm', true, false) as r`, [est]);
    assert.deepEqual(res.r.left, []);
    assert.ok(res.r.rows > 100);
    for (const t of ["student_records", "invoices", "payments", "attendance_sheets", "grade_items", "report_cards", "guardian_links", "journal_entries"]) assert.equal(await count(t), 0, t);
    assert.equal(await count("classes"), classes);
    assert.ok((await count("memberships")) > 0);
    const [me] = await db.root<{ n: string }>(`select count(*) n from public.persons where profile_id = $1 and establishment_id = $2`, [director, est]);
    assert.equal(Number(me.n), 1);
    const [e] = await db.root<{ is_demo: boolean }>(`select is_demo from public.establishments where id = $1`, [est]);
    assert.equal(e.is_demo, false);
    const ctx = await db.as<{ c: { establishments: { id: string; roles: string[] }[] } }>(director, `select public.erp_context() as c`);
    assert.ok(ctx[0].c.establishments.some((x) => x.id === est && x.roles.includes("admin")));
  });

  it("peut aussi effacer la structure", async () => {
    const [res] = await db.as<{ r: { left: string[] } }>(director, `select public.purge_establishment($1, 'PALM', false, true) as r`, [est]);
    assert.deepEqual(res.r.left, []);
    assert.equal(await count("classes"), 0);
    assert.equal(await count("academic_years"), 0);
    assert.equal(await count("audit_logs"), 1);
  });
});
