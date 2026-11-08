import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { connect } from "./lib/db";

/** Applique, dans l'ordre et une seule fois, les fichiers de supabase/migrations. */
async function main() {
  const client = await connect();
  try {
    await client.query(`
      create schema if not exists app_private;
      revoke all on schema app_private from public;
      create table if not exists app_private.schema_migrations (
        name text primary key,
        applied_at timestamptz not null default now()
      );
    `);

    const { rows } = await client.query<{ name: string }>(`select name from app_private.schema_migrations`);
    const applied = new Set(rows.map((r) => r.name));
    const dir = join(process.cwd(), "supabase", "migrations");
    const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

    let count = 0;
    for (const file of files) {
      if (applied.has(file)) continue;
      console.log(`→ ${file}`);
      await client.query("begin");
      try {
        await client.query(readFileSync(join(dir, file), "utf8"));
        await client.query(`insert into app_private.schema_migrations (name) values ($1)`, [file]);
        await client.query("commit");
        count++;
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
    console.log(count ? `${count} migration(s) appliquée(s).` : "Base déjà à jour.");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
