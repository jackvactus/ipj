import { formation } from "../lib/content";
import { buildSeedSql } from "../lib/content/seed-sql";
import { connect } from "./lib/db";

/**
 * Injecte la formation en base. Une fois la formation présente, la base est la
 * référence : relancer ce script écraserait les modifications faites depuis
 * l'administration, d'où l'option --force obligatoire.
 */
async function main() {
  const force = process.argv.includes("--force");
  const sql = buildSeedSql(formation);
  const client = await connect();
  try {
    const { rowCount } = await client.query(`select 1 from public.formations where slug = $1`, [formation.slug]);
    if (rowCount && !force) {
      console.log("La formation existe déjà. Utilisez --force pour rétablir les textes d'origine.");
      return;
    }
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
    const { rows } = await client.query(`
      select (select count(*) from public.modules) as modules,
             (select count(*) from public.lessons) as lecons,
             (select count(*) from public.exercises) as exercices,
             (select count(*) from public.assessments) as evaluations,
             (select count(*) from public.questions) as questions`);
    console.log("Contenu injecté :", rows[0]);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
