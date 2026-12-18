import { randomBytes } from "node:crypto";
import { seedDemo } from "../lib/demo/seed";
import { connect } from "./lib/db";

/**
 * Charge l'établissement de démonstration GNOSIS (Complexe scolaire Les Palmiers)
 * dans la base désignée par DATABASE_URL, en une seule transaction.
 * Mot de passe des comptes : GNOSIS_DEMO_PASSWORD, sinon un mot de passe tiré au hasard, affiché une fois.
 *   npm run db:seed-gnosis            (refuse si la démonstration existe déjà)
 */
async function main() {
  const password = process.env.GNOSIS_DEMO_PASSWORD || `Gn-${randomBytes(9).toString("base64url")}`;
  if (password.length < 10) throw new Error("GNOSIS_DEMO_PASSWORD doit compter au moins 10 caractères.");
  const client = await connect();
  try {
    const { rows } = await client.query("select 1 from public.tenants where slug = 'inov-afrik-demo'");
    if (rows.length) { console.log("La démonstration existe déjà : rien à faire."); return; }
    const started = Date.now();
    await client.query("begin");
    const result = await seedDemo(async (sql, params) => (await client.query(sql, params as unknown[])).rows, { password, log: (t) => console.log(`  ${t}`) });
    await client.query("commit");
    console.log(`\nDémonstration chargée en ${Math.round((Date.now() - started) / 1000)} s (${result.unplaced} cours non placé(s)).`);
    console.log(`Mot de passe commun des comptes : ${password}\n`);
    for (const a of result.accounts) console.log(`  ${a.label.padEnd(34)} ${a.email}`);
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
