"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { EST_COOKIE, getErpContext, requireErp } from "@/lib/erp/context";
import { formColumns, resourceFor, type Column } from "@/lib/erp/resources";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: boolean; message?: string; id?: string; data?: unknown };

/** Message clair pour une erreur de la base. Les messages métier (P0001) sont déjà rédigés en français. */
function explain(error: { code?: string; message?: string; details?: string } | null): string {
  if (!error) return "L'opération a échoué.";
  if (error.code === "23505") return "Cet élément existe déjà (doublon).";
  if (error.code === "23503") return "Cet élément est lié à d'autres données et ne peut pas être modifié ainsi.";
  if (error.code === "23514") return "Une valeur n'est pas acceptée : vérifiez les champs.";
  if (error.code === "23502") return "Un champ obligatoire est vide.";
  if (error.code === "42501") return error.message?.includes("rôle") ? error.message : "Vous n'avez pas les droits nécessaires pour cette opération.";
  if (error.code === "P0001" || error.code === "P0002") return error.message ?? "Opération refusée.";
  if (error.code === "22P02" || error.code === "22007" || error.code === "22008") return "Une valeur n'a pas le bon format (date, nombre).";
  return error.message ? `L'opération a échoué : ${error.message}` : "L'opération a échoué.";
}

export async function setEstablishment(id: string) {
  const ctx = await getErpContext();
  if (!ctx.establishments.some((e) => e.id === id)) return;
  (await cookies()).set(EST_COOKIE, id, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  revalidatePath("/erp", "layout");
}

function coerce(column: Column, raw: FormDataEntryValue | null, all: FormData): unknown {
  if (column.type === "boolean") return raw === "on" || raw === "true";
  if (column.type === "text[]") return all.getAll(column.name).flatMap((v) => String(v).split(/[,;\n]/)).map((v) => v.trim()).filter(Boolean);
  const value = raw == null ? "" : String(raw).trim();
  if (value === "") return null;
  if (["integer", "bigint", "smallint", "numeric"].includes(column.type)) {
    const n = Number(value.replace(/\s|\u202f|\u00a0/g, "").replace(",", "."));
    if (Number.isNaN(n)) throw new Error(`« ${value} » n'est pas un nombre.`);
    return n;
  }
  if (column.type === "timestamptz" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return `${value}:00+00:00`;
  return value;
}

/** Création ou modification d'une ligne d'un écran de gestion. RLS et déclencheurs tranchent. */
export async function saveRecord(module: string, slug: string, id: string | null, form: FormData): Promise<ActionResult> {
  const resource = resourceFor(module, slug);
  if (!resource) return { ok: false, message: "Écran inconnu." };
  const { est } = await requireErp();
  const values: Record<string, unknown> = {};
  try {
    for (const column of formColumns(resource)) {
      if (!form.has(column.name) && column.type !== "boolean" && column.type !== "text[]") continue;
      values[column.name] = coerce(column, form.get(column.name), form);
    }
  } catch (e) {
    return { ok: false, message: (e as Error).message };
  }
  const supabase = await createClient();
  const query = id
    ? supabase.from(resource.table).update(values).eq("id", id).eq("establishment_id", est.id).select("id").single()
    : supabase.from(resource.table).insert({ ...values, establishment_id: est.id }).select("id").single();
  const { data, error } = await query;
  if (error) return { ok: false, message: explain(error) };
  revalidatePath(`/erp/${module}`, "layout");
  return { ok: true, id: (data as { id: string }).id, message: id ? "Modifications enregistrées." : `${resource.singular[0].toUpperCase()}${resource.singular.slice(1)} ajouté(e).` };
}

/** Archiver ne supprime rien : la ligne quitte les listes et reste dans l'historique. */
export async function archiveRecord(module: string, slug: string, id: string, restore = false): Promise<ActionResult> {
  const resource = resourceFor(module, slug);
  if (!resource) return { ok: false, message: "Écran inconnu." };
  const { est } = await requireErp();
  const supabase = await createClient();
  const { error } = await supabase.from(resource.table).update({ archived_at: restore ? null : new Date().toISOString() }).eq("id", id).eq("establishment_id", est.id);
  if (error) return { ok: false, message: explain(error) };
  revalidatePath(`/erp/${module}`, "layout");
  return { ok: true, message: restore ? "Élément restauré." : "Élément archivé." };
}

/** Fonctions métier appelables depuis l'interface. Chacune vérifie elle-même les droits en base. */
const RPCS = new Set([
  "save_role", "reset_role", "create_invitation", "revoke_invitation", "accept_invitation", "create_school", "save_membership", "reset_person_password",
  "enroll_student", "change_enrollment", "set_application_status", "enroll_application", "open_attendance", "save_attendance", "correct_attendance",
  "review_justification", "save_grade_item", "save_grades", "set_grade_item_status", "revise_grade", "save_remark", "publish_report_cards", "void_report_card",
  "apply_council", "save_timetable", "issue_document", "revoke_document", "create_invoice", "generate_invoices", "credit_invoice", "record_payment",
  "settle_pending_payment", "refund_payment", "open_cash_session", "close_cash_session", "run_reminders", "prepare_payroll", "advance_payroll",
  "lend_copy", "return_loan", "request_document", "request_appointment", "register_event", "answer_outing", "vote_poll", "update_my_contact",
  "read_notifications", "request_leave", "review_leave", "scan_badge", "start_support", "end_support", "create_api_key", "revoke_api_key",
  "save_gateway", "provision_establishment", "purge_establishment", "review_suggestion", "save_suggestion", "submit_justification", "request_payment",
]);

export async function callRpc(name: string, args: Record<string, unknown>, revalidate?: string): Promise<ActionResult> {
  if (!RPCS.has(name)) return { ok: false, message: "Opération inconnue." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(name, args);
  if (error) return { ok: false, message: explain(error) };
  if (revalidate) revalidatePath(revalidate, "layout");
  return { ok: true, data };
}

/** Établissement : fiche et modules activés. */
export async function saveEstablishment(form: FormData): Promise<ActionResult> {
  const { est, can } = await requireErp("establishment.manage");
  if (!can("establishment.manage")) return { ok: false, message: "Droit manquant." };
  const supabase = await createClient();
  const fields = ["name", "motto", "address", "city", "phone", "email", "head_name", "head_title"] as const;
  const values = Object.fromEntries(fields.map((f) => [f, String(form.get(f) ?? "").trim() || null]));
  const numbers = { absence_threshold: form.get("absence_threshold"), library_penalty_per_day: form.get("library_penalty_per_day"), discount_limit_percent: form.get("discount_limit_percent") };
  for (const [k, v] of Object.entries(numbers)) if (v !== null && String(v).trim() !== "") (values as Record<string, unknown>)[k] = Number(v);
  const { error } = await supabase.from("establishments").update(values).eq("id", est.id);
  if (error) return { ok: false, message: explain(error) };
  const modules = form.getAll("modules").map(String);
  const { data: all } = await supabase.from("establishment_modules").select("module").eq("establishment_id", est.id);
  for (const row of all ?? []) {
    const { error: e } = await supabase.from("establishment_modules").update({ enabled: modules.includes(row.module) }).eq("establishment_id", est.id).eq("module", row.module);
    if (e) return { ok: false, message: explain(e) };
  }
  revalidatePath("/erp", "layout");
  return { ok: true, message: "Établissement enregistré." };
}
