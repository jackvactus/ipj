/**
 * Sauvegarde de la base dans backups/ : schémas de l'application en .dump (pg_restore)
 * et .sql (psql), plus les comptes de connexion (auth, données seules) en .dump.
 *   npm run db:backup              → les deux formats
 *   npm run db:backup -- --dump    → .dump seulement
 *   npm run db:backup -- --sql     → .sql seulement
 * Nécessite DATABASE_URL (.env.local) et pg_dump (outils PostgreSQL, ou PG_DUMP_PATH).
 */
import { spawn, spawnSync } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";

config({ path: join(process.cwd(), ".env.local") });
config({ path: join(process.cwd(), ".env") });

const bin = process.env.PG_DUMP_PATH || "pg_dump";
const raw = process.env.DATABASE_URL;
if (!raw) { console.error("DATABASE_URL manquante. Renseignez-la dans .env.local (voir .env.example)."); process.exit(1); }
const probe = spawnSync(bin, ["--version"], { encoding: "utf8" });
if (probe.error || probe.status !== 0) {
  console.error("pg_dump introuvable. Installez les outils PostgreSQL (même version majeure que la base) ou renseignez PG_DUMP_PATH.");
  process.exit(1);
}

const url = new URL(raw);
const env: NodeJS.ProcessEnv = { ...process.env, PGPASSWORD: decodeURIComponent(url.password) };
const ca = join(process.cwd(), "supabase", "prod-ca-2021.crt");
if (!/localhost|127\.0\.0\.1/.test(url.hostname)) {
  env.PGSSLMODE = process.env.PGSSLMODE ?? (existsSync(ca) && url.hostname.endsWith("supabase.co") ? "verify-full" : "require");
  if (env.PGSSLMODE === "verify-full") env.PGSSLROOTCERT = ca;
}
url.password = "";

const only = process.argv.includes("--dump") ? ["dump"] : process.argv.includes("--sql") ? ["sql"] : ["dump", "sql"];
const dir = join(process.cwd(), "backups");
mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");

/** Mêmes arguments que la sauvegarde téléchargée depuis l'ERP (lib/backup.ts). */
function argsFor(format: string, part: "base" | "comptes") {
  return [format === "dump" ? "--format=custom" : "--format=plain", "--no-owner", "--no-privileges", "--quote-all-identifiers",
    ...(part === "base" ? ["--schema=public", "--schema=app_private"] : ["--schema=auth", "--data-only"]),
    ...(format === "dump" ? ["--compress=6"] : part === "base" ? ["--clean", "--if-exists"] : [])];
}

function run(format: string, part: "base" | "comptes" = "base") {
  const file = join(dir, `gnosis-${part === "base" ? "complete" : "comptes"}-${stamp}.${format}`);
  const args = [...argsFor(format, part), `--dbname=${url.toString()}`];
  return new Promise<void>((resolve, reject) => {
    const child = spawn(bin, args, { env, stdio: ["ignore", "pipe", "inherit"] });
    child.stdout.pipe(createWriteStream(file));
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`pg_dump (${format}) a échoué, code ${code}`))));
  }).then(() => console.log(`✓ ${file} (${(statSync(file).size / 1024 / 1024).toFixed(2)} Mo)`));
}

(async () => {
  console.log(`${probe.stdout.trim()} → ${url.hostname}`);
  for (const format of only) await run(format);
  await run("dump", "comptes");
  console.log("Restauration (dans cet ordre) :");
  console.log("  pg_restore --data-only --no-owner -d \"$DATABASE_URL\" gnosis-comptes-….dump");
  console.log("  pg_restore --clean --if-exists --no-owner -d \"$DATABASE_URL\" gnosis-complete-….dump   (ou psql -f gnosis-complete-….sql)");
})().catch((error) => { console.error(error.message); process.exit(1); });
