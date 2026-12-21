"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { EST_COOKIE, getErpContext, requireErp } from "@/lib/erp/context";
import { formColumns, resourceFor, type Column } from "@/lib/erp/resources";
import { createClient } from "@/lib/supabase/server";
import { explain } from "@/lib/erp/db-errors";
import { columnLabel } from "@/lib/erp/labels";

export type ActionResult = { ok: boolean; message?: string; id?: string; data?: unknown };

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
    if (Number.isNaN(n)) throw new Error(`${columnLabel(column.name)} : « ${value} » n’est pas un nombre valide.`);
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
      const value = coerce(column, form.get(column.name), form);
      // À la création, un champ laissé vide laisse la base appliquer sa valeur par défaut.
      if (!id && value === null) continue;
      values[column.name] = value;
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
  "save_role", "reset_role", "create_invitation", "revoke_invitation", "accept_invitation", "create_school", "create_person_account", "save_membership", "reset_person_password",
  "enroll_student", "change_enrollment", "set_application_status", "enroll_application", "open_attendance", "save_attendance", "correct_attendance",
  "review_justification", "save_grade_item", "save_grades", "set_grade_item_status", "revise_grade", "save_remark", "publish_report_cards", "void_report_card",
  "apply_council", "save_timetable", "issue_document", "revoke_document", "create_invoice", "generate_invoices", "credit_invoice", "record_payment",
  "settle_pending_payment", "refund_payment", "open_cash_session", "close_cash_session", "run_reminders", "prepare_payroll", "advance_payroll",
  "lend_copy", "return_loan", "request_document", "request_appointment", "register_event", "answer_outing", "vote_poll", "update_my_contact",
  "read_notifications", "request_leave", "review_leave", "scan_badge", "start_support", "end_support", "create_api_key", "revoke_api_key",
  "save_gateway", "provision_establishment", "purge_establishment", "review_suggestion", "save_suggestion", "submit_justification", "request_payment",
  "save_quote", "set_quote_status", "convert_quote", "create_invoice_lines", "post_manual_entry",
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
  const fields = ["name", "motto", "address", "city", "country", "phone", "email", "website", "head_name", "head_title", "kind", "brand_color", "currency", "locale", "timezone"] as const;
  const values: Record<string, unknown> = Object.fromEntries(fields.map((field) => [field, String(form.get(field) ?? "").trim() || null]));
  const ranges: Record<string, [number, number]> = {
    absence_threshold: [1, 30], absence_window_days: [7, 180], library_penalty_per_day: [0, 1000000000], library_max_loans: [1, 20], discount_limit_percent: [0, 100],
  };
  for (const [field, [min, max]] of Object.entries(ranges)) {
    const raw = String(form.get(field) ?? "").trim();
    if (!raw) continue;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < min || value > max) return { ok: false, message: `Valeur invalide pour « ${field} » (attendu : ${min} à ${max}).` };
    values[field] = value;
  }
  if (!String(values.name ?? "").trim() || String(values.name).length > 160) return { ok: false, message: "Le nom de l’établissement est obligatoire (160 caractères maximum)." };
  if (!String(values.country ?? "").trim() || !String(values.head_title ?? "").trim()) return { ok: false, message: "Le pays et le titre de signature sont obligatoires." };
  if (!new Set(["XOF", "XAF", "GHS", "NGN", "USD", "EUR"]).has(String(values.currency ?? ""))) return { ok: false, message: "Choisissez une devise prise en charge." };
  if (!/^#[0-9A-Fa-f]{6}$/.test(String(values.brand_color ?? ""))) return { ok: false, message: "La couleur doit être un code hexadécimal valide." };
  if (values.website) {
    try {
      const website = new URL(String(values.website));
      if (website.protocol !== "https:" && website.protocol !== "http:") throw new Error("scheme");
    } catch { return { ok: false, message: "Saisissez une adresse de site valide, commençant par https:// ou http://." }; }
  }
  const timezones = new Set(["Africa/Lome", "Africa/Abidjan", "Africa/Dakar", "Africa/Accra", "Africa/Lagos", "Africa/Douala", "Europe/Paris", "UTC"]);
  if (!timezones.has(String(values.timezone ?? ""))) return { ok: false, message: "Choisissez un fuseau horaire pris en charge." };
  const kinds = new Set(["maternelle", "primaire", "secondaire", "superieur", "professionnel", "groupe"]);
  if (!kinds.has(String(values.kind ?? ""))) return { ok: false, message: "Choisissez un type d’établissement valide." };
  const locales = new Set(["fr-TG", "fr-FR", "en-GH", "en-NG"]);
  if (!locales.has(String(values.locale ?? ""))) return { ok: false, message: "Choisissez une langue et région prises en charge." };
  const reminders = String(form.get("reminder_steps") ?? "").split(/[,;\s]+/).filter(Boolean).map(Number);
  if (reminders.length < 1 || reminders.length > 10 || reminders.some((value) => !Number.isInteger(value) || value < 1 || value > 365)) {
    return { ok: false, message: "Les jours de relance doivent contenir entre 1 et 10 nombres compris entre 1 et 365." };
  }
  values.reminder_steps = Array.from(new Set(reminders)).sort((a, b) => a - b);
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
