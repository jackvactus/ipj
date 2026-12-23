import "server-only";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import type { SupabaseClient } from "@supabase/supabase-js";
import schema from "@/lib/erp/schema.json";

type Column = { name: string; type: string; ref?: string };
const SCHEMA = schema as Record<string, Column[]>;

/** Colonnes calculées par la base : elles se recalculent à la restauration. */
const GENERATED: Record<string, string[]> = { persons: ["full_name"], invoices: ["balance"], leave_requests: ["days"] };
/** Secrets (clés d'API, passerelles, webhooks) : jamais copiés dans un fichier téléchargeable. */
export const SECRET_TABLES = new Set(["api_keys", "payment_gateways", "webhook_endpoints", "webhook_deliveries"]);

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "").replace(/^(\d{8})(\d{4})$/, "$1-$2");
export const backupName = (label: string, ext: "sql" | "dump") => `gnosis-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "base"}-${stamp()}.${ext}`;

const ident = (name: string) => `"${name.replace(/"/g, '""')}"`;
function literal(value: unknown, type: string): string {
  if (value === null || value === undefined) return "NULL";
  if (type === "boolean") return value ? "true" : "false";
  if (["integer", "bigint", "smallint", "numeric"].includes(type) && typeof value === "number") return String(value);
  if (type === "jsonb") return `${quote(JSON.stringify(value))}::jsonb`;
  if (type === "text[]" && Array.isArray(value)) return value.length ? `ARRAY[${value.map((v) => quote(String(v))).join(", ")}]::text[]` : "'{}'::text[]";
  return quote(typeof value === "object" ? JSON.stringify(value) : String(value));
}
const quote = (s: string) => (/[\\\n\r\t]/.test(s) ? `E'${s.replace(/\\/g, "\\\\").replace(/'/g, "''").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t")}'` : `'${s.replace(/'/g, "''")}'`);

/** Ordre d'insertion compatible avec les clés étrangères : une table vient après celles qu'elle référence. */
function insertionOrder(tables: string[]) {
  const set = new Set(tables);
  const done = new Set<string>();
  const order: string[] = [];
  const visit = (t: string, path: Set<string>) => {
    if (done.has(t) || path.has(t)) return;
    path.add(t);
    for (const c of SCHEMA[t] ?? []) if (c.ref && c.ref !== t && set.has(c.ref)) visit(c.ref, path);
    path.delete(t);
    done.add(t);
    order.push(t);
  };
  [...tables].sort().forEach((t) => visit(t, new Set()));
  return order;
}

/**
 * Sauvegarde SQL d'un établissement : les lignes sont lues avec le client de la
 * personne connectée, donc la base (RLS) ne livre que ce qu'elle a le droit de voir.
 * Le fichier se rejoue sur une base GNOSIS à jour (mêmes migrations) : chaque
 * INSERT ignore les lignes déjà présentes.
 */
export async function establishmentSql(supabase: SupabaseClient, est: { id: string; name: string; code: string }, author: string) {
  const tables = insertionOrder(Object.keys(SCHEMA).filter((t) => !SECRET_TABLES.has(t)));
  const out: string[] = [
    "-- ═══════════════════════════════════════════════════════════════════",
    `-- IPJ · sauvegarde de l'établissement ${est.name} (${est.code})`,
    `-- Créée le ${new Date().toLocaleString("fr-FR", { timeZone: "Africa/Lome" })} par ${author}`,
    "-- Contenu : toutes les tables de l'établissement visibles par ce compte.",
    `-- Exclu volontairement (secrets) : ${[...SECRET_TABLES].join(", ")}.`,
    "-- Restauration : psql \"$DATABASE_URL\" -f ce-fichier.sql (base de la plateforme migrée).",
    "-- ═══════════════════════════════════════════════════════════════════",
    "",
    "BEGIN;",
    "SET LOCAL statement_timeout = 0;",
    "-- Les déclencheurs métier sont suspendus le temps de la restauration si le rôle le permet ;",
    "-- sinon la restauration continue avec les déclencheurs actifs.",
    "DO $$ BEGIN SET LOCAL session_replication_role = replica; EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'Déclencheurs maintenus (rôle sans privilège)'; END $$;",
    "",
  ];
  const { data: estRow } = await supabase.from("establishments").select("*").eq("id", est.id).single();
  if (estRow) {
    const row = estRow as Record<string, unknown>;
    const cols = Object.keys(row);
    const guess = (v: unknown) => (Array.isArray(v) ? "text[]" : v !== null && typeof v === "object" ? "jsonb" : typeof v === "boolean" ? "boolean" : typeof v === "number" ? "numeric" : "text");
    out.push("-- establishments", `INSERT INTO public.establishments (${cols.map(ident).join(", ")}) VALUES (${cols.map((c) => literal(row[c], guess(row[c]))).join(", ")}) ON CONFLICT DO NOTHING;`, "");
  }
  let total = 0;
  const summary: { table: string; rows: number }[] = [];
  for (const table of tables) {
    const columns = SCHEMA[table].filter((c) => !(GENERATED[table] ?? []).includes(c.name));
    const list = columns.map((c) => ident(c.name)).join(", ");
    let rows = 0;
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from(table).select(columns.map((c) => c.name).join(",")).eq("establishment_id", est.id).range(from, from + 999);
      if (error) { out.push(`-- ${table} : lecture refusée (${error.message.replace(/\s+/g, " ").slice(0, 120)})`); break; }
      const batch = (data ?? []) as unknown as Record<string, unknown>[];
      if (from === 0 && batch.length) out.push(`-- ${table}`);
      for (const row of batch) out.push(`INSERT INTO public.${ident(table)} (${list}) VALUES (${columns.map((c) => literal(row[c.name], c.type)).join(", ")}) ON CONFLICT DO NOTHING;`);
      rows += batch.length;
      if (batch.length < 1000) break;
    }
    if (rows) { out.push(""); summary.push({ table, rows }); total += rows; }
  }
  out.push("COMMIT;", "", `-- ${total} ligne(s) dans ${summary.length} table(s) :`, ...summary.map((s) => `--   ${s.table.padEnd(32)} ${s.rows}`), "");
  return { sql: out.join("\n"), total, tables: summary.length };
}

/* ─── Sauvegarde complète de la base (pg_dump) ─────────────────────────── */

const pgDumpBin = () => process.env.PG_DUMP_PATH || "pg_dump";

/** pg_dump est-il disponible sur le serveur, et la base joignable par DATABASE_URL ? */
export function fullBackupStatus(): { ok: boolean; version?: string; reason?: string } {
  if (!process.env.DATABASE_URL) return { ok: false, reason: "DATABASE_URL n'est pas configurée sur ce serveur." };
  const probe = spawnSync(pgDumpBin(), ["--version"], { encoding: "utf8", timeout: 5000 });
  if (probe.error || probe.status !== 0) return { ok: false, reason: "pg_dump est introuvable sur ce serveur (installez les outils PostgreSQL ou renseignez PG_DUMP_PATH)." };
  return { ok: true, version: probe.stdout.trim() };
}

/**
 * Arguments pg_dump. Sur Supabase, seuls les schémas de l'application se
 * sauvegardent avec leur structure (public, app_private) ; les comptes (auth)
 * se copient en données seules, car Supabase gère lui-même leur structure.
 */
export function pgDumpArgs(format: "dump" | "sql", part: "base" | "comptes") {
  return [
    format === "dump" ? "--format=custom" : "--format=plain", "--no-owner", "--no-privileges", "--quote-all-identifiers",
    ...(part === "base" ? ["--schema=public", "--schema=app_private"] : ["--schema=auth", "--data-only"]),
    ...(format === "dump" ? ["--compress=6"] : part === "base" ? ["--clean", "--if-exists"] : []),
  ];
}

/**
 * Flux de pg_dump : format « custom » (.dump, à restaurer avec pg_restore) ou
 * « plain » (.sql, rejouable avec psql). Le mot de passe passe par l'environnement,
 * jamais par la ligne de commande visible dans la liste des processus.
 */
export function pgDumpStream(format: "dump" | "sql", part: "base" | "comptes" = "base") {
  const url = new URL(process.env.DATABASE_URL!);
  const env: NodeJS.ProcessEnv = { ...process.env, PGPASSWORD: decodeURIComponent(url.password), PGSSLMODE: process.env.PGSSLMODE ?? (/localhost|127\.0\.0\.1/.test(url.hostname) ? "disable" : "verify-full") };
  const ca = join(process.cwd(), "supabase", "prod-ca-2021.crt");
  if (env.PGSSLMODE === "verify-full" && existsSync(ca) && url.hostname.endsWith("supabase.co")) env.PGSSLROOTCERT = ca;
  else if (env.PGSSLMODE === "verify-full") env.PGSSLMODE = "require";
  url.password = "";
  const args = [...pgDumpArgs(format, part), `--dbname=${url.toString()}`];
  const child = spawn(pgDumpBin(), args, { env, stdio: ["ignore", "pipe", "pipe"] });
  let errors = "";
  child.stderr.on("data", (chunk: Buffer) => { errors = (errors + chunk.toString()).slice(-2000); });
  child.on("close", (code) => { if (code !== 0) child.stdout.destroy(new Error(`pg_dump a échoué (${code}) : ${errors.replace(/password=\S+/g, "password=***")}`)); });
  return Readable.toWeb(child.stdout) as ReadableStream<Uint8Array>;
}
