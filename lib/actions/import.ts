"use server";

import { revalidatePath } from "next/cache";
import { activeEstablishment, getErpContext } from "@/lib/erp/context";
import { explain } from "@/lib/erp/db-errors";
import { importTarget, MAX_ROWS, plain, refTables, type ImportTarget } from "@/lib/erp/import";
import { createClient } from "@/lib/supabase/server";

type Allowed = { ok: true; estId: string; target: ImportTarget } | { ok: false; message: string };

async function allowed(key: string): Promise<Allowed> {
  const target = importTarget(key);
  if (!target) return { ok: false, message: "Table cible inconnue." };
  const est = await activeEstablishment(await getErpContext());
  if (!est) return { ok: false, message: "Aucun établissement actif." };
  if (!target.cap.some((c) => est.caps.includes(c)) && !est.caps.includes("establishment.manage")) {
    return { ok: false, message: "Votre rôle ne permet pas d'importer dans cette table." };
  }
  return { ok: true, estId: est.id, target };
}

/** Noms connus des tables liées (classes, matières...), pour valider avant d'insérer. */
export async function loadReferences(key: string): Promise<{ ok: boolean; message?: string; refs?: Record<string, Record<string, string>>; samples?: Record<string, string[]> }> {
  const a = await allowed(key);
  if (!a.ok) return a;
  const supabase = await createClient();
  const refs: Record<string, Record<string, string>> = {};
  const samples: Record<string, string[]> = {};
  for (const { table, display } of refTables(a.target)) {
    let q = supabase.from(table).select(`id, ${display}`).limit(5000);
    if (table !== "establishments") q = q.eq("establishment_id", a.estId);
    const { data } = await q;
    const rows = (data ?? []) as unknown as Record<string, string | null>[];
    refs[table] = {};
    for (const r of rows) {
      const label = r[display];
      if (label) refs[table][plain(String(label))] = String(r.id);
      refs[table][plain(String(r.id))] = String(r.id);
    }
    samples[table] = rows.map((r) => String(r[display] ?? "")).filter(Boolean).slice(0, 12);
  }
  return { ok: true, refs, samples };
}

export type ImportResult = { ok: boolean; message?: string; inserted: number; failed: { line: number; message: string }[] };
type Row = { line: number; values: Record<string, unknown> };

const PERSON_KEYS = ["family_name", "given_names", "sex", "birth_date", "birth_place", "nationality", "address", "city", "phone", "email"];

/** Exécute des tâches avec un petit nombre en parallèle, pour ne pas saturer la base. */
async function pool<T>(items: T[], size: number, run: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) await run(items[next++]);
  }));
}

/**
 * Insertion des lignes validées. Les droits sont vérifiés ici puis par la base
 * (RLS, déclencheurs) ; chaque ligne refusée est rendue avec son motif.
 */
export async function runImport(key: string, rows: Row[]): Promise<ImportResult> {
  const a = await allowed(key);
  if (!a.ok) return { ok: false, message: a.message, inserted: 0, failed: [] };
  if (!Array.isArray(rows) || rows.length === 0) return { ok: false, message: "Aucune ligne à importer.", inserted: 0, failed: [] };
  if (rows.length > MAX_ROWS) return { ok: false, message: `${MAX_ROWS} lignes au plus par importation.`, inserted: 0, failed: [] };

  const { target, estId } = a;
  const names = new Set(target.fields.map((f) => f.name));
  const clean = rows.map((r) => ({
    line: Number(r.line) || 0,
    values: Object.fromEntries(Object.entries(r.values ?? {}).filter(([k, v]) => names.has(k) && v !== "" && v !== undefined)),
  }));
  const failed: ImportResult["failed"] = [];
  let inserted = 0;
  for (const r of clean) {
    const missing = target.fields.find((f) => f.required && r.values[f.name] == null);
    if (missing) failed.push({ line: r.line, message: `${missing.label} : obligatoire` });
  }
  const ready = clean.filter((r) => !failed.some((f) => f.line === r.line));
  const supabase = await createClient();

  if (target.key === "eleves") {
    await pool(ready, 4, async (r) => {
      const { class: classId, ...p } = r.values;
      const { error } = await supabase.rpc("enroll_student", { p_class: classId, p });
      if (error) failed.push({ line: r.line, message: explain(error) }); else inserted++;
    });
  } else if (target.key === "personnel") {
    await pool(ready, 4, async (r) => {
      const person = Object.fromEntries(PERSON_KEYS.filter((k) => r.values[k] != null).map((k) => [k, r.values[k]]));
      const { data: p, error } = await supabase.from("persons").insert({ ...person, establishment_id: estId }).select("id").single();
      if (error || !p) { failed.push({ line: r.line, message: explain(error) }); return; }
      const staff = Object.fromEntries(Object.entries(r.values).filter(([k]) => !PERSON_KEYS.includes(k)));
      const { error: e2 } = await supabase.from("staff_records").insert({ ...staff, person_id: (p as { id: string }).id, establishment_id: estId });
      if (e2) {
        await supabase.from("persons").delete().eq("id", (p as { id: string }).id);
        failed.push({ line: r.line, message: explain(e2) });
      } else inserted++;
    });
  } else {
    const table = (await import("@/lib/erp/resources")).resourceFor(...(target.key.split("/") as [string, string]))?.table;
    if (!table) return { ok: false, message: "Table cible inconnue.", inserted: 0, failed: [] };
    for (let i = 0; i < ready.length; i += 200) {
      const batch = ready.slice(i, i + 200);
      const { error } = await supabase.from(table).insert(batch.map((r) => ({ ...r.values, establishment_id: estId })));
      if (!error) { inserted += batch.length; continue; }
      // Lot refusé : on reprend ligne par ligne pour isoler les fautives.
      await pool(batch, 4, async (r) => {
        const { error: e } = await supabase.from(table).insert({ ...r.values, establishment_id: estId });
        if (e) failed.push({ line: r.line, message: explain(e) }); else inserted++;
      });
    }
  }

  revalidatePath("/erp", "layout");
  failed.sort((x, y) => x.line - y.line);
  return {
    ok: inserted > 0,
    inserted, failed,
    message: inserted ? `${inserted} ligne${inserted > 1 ? "s" : ""} importée${inserted > 1 ? "s" : ""}${failed.length ? `, ${failed.length} refusée${failed.length > 1 ? "s" : ""}` : ""}.` : "Aucune ligne n'a été importée.",
  };
}
