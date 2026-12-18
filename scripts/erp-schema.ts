/**
 * Décrit les tables GNOSIS (colonnes, types, valeurs permises, liens) dans
 * lib/erp/schema.json, d'après les migrations appliquées sur une base embarquée.
 * À relancer après toute migration : npm run erp:schema
 */
import { writeFileSync } from "node:fs";
import { createDb } from "../tests/helpers/db";

type Column = { name: string; type: string; required: boolean; options?: string[]; ref?: string; max?: number };

(async () => {
  const db = await createDb();
  const q = async <T,>(sql: string) => (await db.pg.query(sql)).rows as T[];
  const columns = await q<{ t: string; c: string; type: string; required: boolean }>(`
    select c.relname t, a.attname c, format_type(a.atttypid, a.atttypmod) type, a.attnotnull and not a.atthasdef required
    from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and a.attgenerated = ''
      and exists (select 1 from pg_attribute x where x.attrelid = c.oid and x.attname = 'establishment_id')
    order by c.relname, a.attnum`);
  const checks = await q<{ t: string; d: string }>(`
    select conrelid::regclass::text t, pg_get_constraintdef(oid) d from pg_constraint
    where contype = 'c' and connamespace = 'public'::regnamespace`);
  const refs = await q<{ t: string; c: string; target: string }>(`
    select c.conrelid::regclass::text t, a.attname c, c.confrelid::regclass::text target
    from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.connamespace = 'public'::regnamespace and array_length(c.conkey, 1) = 1`);
  const generated = await q<{ t: string; c: string }>(`
    select c.relname t, a.attname c from pg_class c join pg_attribute a on a.attrelid = c.oid
    where c.relnamespace = 'public'::regnamespace and a.attgenerated <> ''`);

  const out: Record<string, Column[]> = {};
  for (const row of columns) {
    const options = checks
      .filter((k) => k.t.replace(/^public\./, "") === row.t && new RegExp(`\\(\\(?${row.c} = ANY`).test(k.d))
      .map((k) => [...k.d.matchAll(/'([^']+)'/g)].map((m) => m[1]))[0];
    const max = checks
      .filter((k) => k.t.replace(/^public\./, "") === row.t && k.d.includes(`char_length(${row.c})`))
      .map((k) => Number(k.d.match(/AND (\d+)/)?.[1]))[0];
    const ref = refs.find((r) => r.t.replace(/^public\./, "") === row.t && r.c === row.c)?.target.replace(/^public\./, "");
    const type = row.type.replace("timestamp with time zone", "timestamptz").replace("time without time zone", "time").replace(/numeric\(.*\)/, "numeric").replace("character varying", "text");
    (out[row.t] ??= []).push({ name: row.c, type, required: row.required, ...(options ? { options } : {}), ...(ref ? { ref } : {}), ...(max ? { max } : {}) });
  }
  for (const g of generated) out[g.t]?.push({ name: g.c, type: "text", required: false });
  writeFileSync("lib/erp/schema.json", JSON.stringify(out));
  console.log(Object.keys(out).length, "tables décrites");
  process.exit(0);
})();
