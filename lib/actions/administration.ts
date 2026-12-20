"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/actions/auth";
import { requirePermission, requireRole, requireUser } from "@/lib/auth";
import { SITE_DENIED, canEditSite } from "@/lib/site-access";
import { parseUserList, type ImportProblem } from "@/lib/csv-import";
import { normalizeFiliere } from "@/lib/filiere";
import { saveUserFiliere } from "@/lib/filiere-server";
import { generatePassword } from "@/lib/passwords";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export type ActionResult = { error?: string; success?: string };

const uuid = z.string().uuid();
const ids = z.array(uuid).min(1, "Sélectionnez au moins une personne.").max(500);
const roleSchema = z.enum(["admin", "teacher", "student"]);
const PERMISSIONS = [
  "content.manage", "assessments.manage", "resources.manage", "students.view_all",
  "messages.manage", "announcements.manage", "certificates.manage",
] as const;

function refreshUsers(userId?: string) {
  revalidatePath("/admin/utilisateurs");
  revalidatePath("/admin/enseignants");
  revalidatePath("/admin/permissions");
  if (userId) revalidatePath(`/admin/utilisateurs/${userId}`);
}

/** Traduit les refus de la base en messages compréhensibles. */
function accountError(error: { message?: string; hint?: string | null } | null) {
  const text = `${error?.hint ?? ""} ${error?.message ?? ""}`;
  if (/EMAIL_TAKEN|existe déjà/.test(text)) return "Un compte existe déjà avec cette adresse.";
  if (/BAD_EMAIL|email invalide/.test(text)) return "Adresse email invalide.";
  if (/BAD_PASSWORD|Mot de passe invalide/.test(text)) return "Le mot de passe doit contenir de 8 à 72 caractères.";
  if (/SELF|propre compte/.test(text)) return "Vous ne pouvez pas supprimer votre propre compte.";
  if (/LAST_ADMIN|dernier administrateur|administrateur actif/.test(text)) return "Il doit rester au moins un administrateur actif.";
  return "L'opération a échoué.";
}

/* Comptes */

export type AccountState = FormState & { credentials?: { email: string; password: string } };

/** Crée un compte confirmé. Le mot de passe provisoire n'est affiché qu'une seule fois. */
export async function createAccount(_: AccountState, formData: FormData): Promise<AccountState> {
  await requireRole("admin");
  const values = {
    fullName: String(formData.get("fullName") ?? ""),
    filiere: String(formData.get("filiere") ?? ""),
    email: String(formData.get("email") ?? ""),
    role: String(formData.get("role") ?? "student"),
  };
  const parsed = z
    .object({
      fullName: z.string().trim().min(2, "Indiquez le nom.").max(120),
      email: z.string().trim().toLowerCase().email("Adresse email invalide."),
      password: z.string().max(72).optional(),
      role: roleSchema,
    })
    .safeParse({ ...values, password: String(formData.get("password") ?? "") || undefined });
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };
  if (parsed.data.password && parsed.data.password.length < 8) return { error: "Le mot de passe doit contenir au moins 8 caractères.", values };
  // Obligatoire pour un étudiant, facultative pour l'équipe.
  const filiere = normalizeFiliere(values.filiere);
  if (parsed.data.role === "student" && (filiere?.length ?? 0) < 2) return { error: "Indiquez la filière de l'étudiant.", values };

  const password = parsed.data.password ?? generatePassword();
  const { data: userId, error } = await (await createClient()).rpc("admin_create_user", {
    p_email: parsed.data.email,
    p_full_name: parsed.data.fullName,
    p_role: parsed.data.role,
    p_password: password,
  });
  if (error) return { error: accountError(error), values };
  const filiereSaved = !filiere || (typeof userId === "string" && (await saveUserFiliere(userId, filiere)));
  refreshUsers();
  return {
    success: filiereSaved
      ? `Le compte de ${parsed.data.fullName} est créé.`
      : `Le compte de ${parsed.data.fullName} est créé, mais sa filière n'a pas pu être enregistrée : ajoutez-la depuis sa fiche.`,
    credentials: { email: parsed.data.email, password },
  };
}

export type ImportReport = {
  created: { email: string; name: string; role: Role; password: string }[];
  failed: ImportProblem[];
};

/** Crée plusieurs comptes d'un coup, à partir d'une liste collée ou d'un fichier CSV. */
export async function importAccounts(text: string): Promise<ImportReport & { error?: string }> {
  await requireRole("admin");
  if (typeof text !== "string" || text.length > 200_000) return { created: [], failed: [], error: "La liste est trop longue." };
  const { users, problems } = parseUserList(text);
  const supabase = await createClient();
  const report: ImportReport = { created: [], failed: [...problems] };

  for (const user of users) {
    const password = generatePassword();
    const { error } = await supabase.rpc("admin_create_user", {
      p_email: user.email,
      p_full_name: user.name,
      p_role: user.role,
      p_password: password,
    });
    if (error) report.failed.push({ line: user.line, text: user.email, reason: accountError(error) });
    else report.created.push({ email: user.email, name: user.name, role: user.role, password });
  }
  report.failed.sort((a, b) => a.line - b.line);
  refreshUsers();
  return report;
}

/** Remplace le mot de passe sans passer par un email. */
export async function resetAccountPassword(userId: string, requested?: string): Promise<ActionResult & { password?: string }> {
  await requireRole("admin");
  if (!uuid.safeParse(userId).success) return { error: "Requête invalide." };
  const password = requested?.trim() || generatePassword();
  const { error } = await (await createClient()).rpc("admin_set_password", { p_user: userId, p_password: password });
  if (error) return { error: accountError(error) };
  return { password };
}

export async function deleteAccount(userId: string): Promise<ActionResult> {
  await requireRole("admin");
  if (!uuid.safeParse(userId).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).rpc("admin_delete_user", { p_user: userId });
  if (error) return { error: accountError(error) };
  refreshUsers();
  return {};
}

const bulkPatch = z.object({ role: roleSchema.optional(), is_active: z.boolean().optional() }).strict();

/** Modifie plusieurs comptes. Celui de l'administrateur connecté n'est jamais touché. */
export async function updateAccounts(userIds: string[], patch: z.infer<typeof bulkPatch>): Promise<ActionResult> {
  const admin = await requireRole("admin");
  const list = ids.safeParse(userIds);
  const values = bulkPatch.safeParse(patch);
  if (!list.success) return { error: list.error.issues[0].message };
  if (!values.success || Object.keys(values.data).length === 0) return { error: "Requête invalide." };
  const targets = list.data.filter((id) => id !== admin.id);
  if (targets.length === 0) return { error: "Vous ne pouvez pas modifier votre propre compte." };
  const { error } = await (await createClient()).from("profiles").update(values.data).in("id", targets);
  if (error) return { error: accountError(error) };
  refreshUsers();
  return { success: `${targets.length} compte${targets.length > 1 ? "s" : ""} mis à jour.` };
}

export async function assignStudents(studentIds: string[], teacherId: string | null): Promise<ActionResult> {
  await requireRole("admin");
  const list = ids.safeParse(studentIds);
  if (!list.success) return { error: list.error.issues[0].message };
  if (teacherId && !uuid.safeParse(teacherId).success) return { error: "Requête invalide." };
  const supabase = await createClient();

  const { data: students } = await supabase.from("profiles").select("id").in("id", list.data).eq("role", "student");
  const targets = (students ?? []).map((s) => s.id as string);
  if (targets.length === 0) return { error: "Aucun étudiant dans cette sélection." };

  const { error: removeError } = await supabase.from("teacher_students").delete().in("student_id", targets);
  if (removeError) return { error: "La modification a échoué." };
  if (teacherId) {
    const { error } = await supabase.from("teacher_students").insert(targets.map((student_id) => ({ teacher_id: teacherId, student_id })));
    if (error) return { error: "La modification a échoué." };
  }
  refreshUsers();
  return { success: `${targets.length} étudiant${targets.length > 1 ? "s" : ""} ${teacherId ? "attribué(s)" : "détaché(s)"}.` };
}

/** Accorde ou retire d'un coup toutes les permissions d'un enseignant. */
export async function setAllPermissions(userId: string, granted: boolean): Promise<ActionResult> {
  await requireRole("admin");
  if (!uuid.safeParse(userId).success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const { error } = granted
    ? await supabase.from("user_permissions").upsert(
        PERMISSIONS.map((permission_code) => ({ user_id: userId, permission_code })),
        { onConflict: "user_id,permission_code", ignoreDuplicates: true },
      )
    : await supabase.from("user_permissions").delete().eq("user_id", userId);
  if (error) return { error: "La modification a échoué." };
  refreshUsers(userId);
  return {};
}

/* Notes internes */

export async function addUserNote(userId: string, body: string): Promise<ActionResult> {
  const author = await requireUser();
  const text = z.string().trim().min(1, "La note est vide.").max(2000).safeParse(body);
  if (!uuid.safeParse(userId).success) return { error: "Requête invalide." };
  if (!text.success) return { error: text.error.issues[0].message };
  const { error } = await (await createClient()).from("user_notes").insert({ user_id: userId, author_id: author.id, body: text.data });
  if (error) return { error: "La note n'a pas pu être enregistrée." };
  revalidatePath(`/admin/utilisateurs/${userId}`);
  return { success: "Note enregistrée." };
}

export async function deleteUserNote(id: string, userId: string): Promise<ActionResult> {
  await requireUser();
  if (!uuid.safeParse(id).success || !uuid.safeParse(userId).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from("user_notes").delete().eq("id", id);
  if (error) return { error: "La suppression a échoué." };
  revalidatePath(`/admin/utilisateurs/${userId}`);
  return {};
}

/* Tentatives */

export async function grantAttempts(userId: string, assessmentId: string, extra: number): Promise<ActionResult> {
  await requirePermission("assessments.manage");
  const count = z.number().int().min(0).max(20).safeParse(extra);
  if (!uuid.safeParse(userId).success || !uuid.safeParse(assessmentId).success || !count.success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).rpc("grant_extra_attempts", { p_user: userId, p_assessment: assessmentId, p_extra: count.data });
  if (error) return { error: "L'opération a échoué." };
  revalidatePath(`/admin/utilisateurs/${userId}`);
  return { success: count.data ? "Tentatives accordées." : "Tentatives supplémentaires retirées." };
}

/* Réglages du site */

const settingsSchema = z.object({
  organization: z.string().trim().min(2, "Indiquez le nom de l'organisme.").max(160),
  address: z.string().trim().max(300),
  contact_email: z.union([z.literal(""), z.string().trim().email("Adresse email invalide.").max(200)]),
  director: z.string().trim().max(160),
  phone: z.string().trim().max(120),
  logo_path: z.string().regex(/^site\/[A-Za-z0-9._-]{1,250}$/, "Chemin de logo invalide.").nullable(),
  registrations_open: z.boolean(),
  notice: z.string().trim().max(300),
});

export async function saveSettings(input: z.infer<typeof settingsSchema>): Promise<ActionResult> {
  // Aussi appelée depuis l'ERP (Paramètres → Site public) par l'administrateur de la plateforme.
  if (!(await canEditSite())) return { error: SITE_DENIED };
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { data, error } = await (await createClient())
    .from("site_settings")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", true)
    .select("id");
  if (error) return { error: "L'enregistrement a échoué." };
  if (!data?.length) return { error: `La base a refusé la modification. ${SITE_DENIED} Lancez npm run db:migrate (migration 023) si c’est votre cas.` };
  revalidatePath("/", "layout");
  return { success: "Réglages enregistrés." };
}

/* Annonces */

const dateOrNull = z.string().datetime().nullable();
const announcementSchema = z
  .object({
    id: uuid.optional(),
    title: z.string().trim().min(3, "Le titre est trop court.").max(140),
    body: z.string().trim().min(3, "Le texte est trop court.").max(2000),
    audience: z.enum(["all", "students", "staff"]),
    pinned: z.boolean(),
    is_published: z.boolean(),
    starts_at: dateOrNull,
    ends_at: dateOrNull,
  })
  .refine((a) => !a.starts_at || !a.ends_at || new Date(a.starts_at) < new Date(a.ends_at), "La fin doit suivre le début.");

function refreshAnnouncements() {
  revalidatePath("/admin/annonces");
  revalidatePath("/annonces");
  revalidatePath("/", "layout");
}

export async function saveAnnouncement(input: z.infer<typeof announcementSchema>): Promise<ActionResult> {
  const author = await requirePermission("announcements.manage");
  const parsed = announcementSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { id, ...values } = parsed.data;
  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("announcements").update(values).eq("id", id)
    : await supabase.from("announcements").insert({ ...values, created_by: author.id });
  if (error) return { error: "L'enregistrement a échoué." };
  refreshAnnouncements();
  return { success: "Annonce enregistrée." };
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  await requirePermission("announcements.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from("announcements").delete().eq("id", id);
  if (error) return { error: "La suppression a échoué." };
  refreshAnnouncements();
  return {};
}

/* Attestations */

export async function setCertificateRevoked(id: string, revoked: boolean, reason?: string): Promise<ActionResult> {
  await requirePermission("certificates.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).rpc("set_certificate_revoked", {
    p_id: id,
    p_revoked: revoked,
    p_reason: reason?.trim().slice(0, 300) || null,
  });
  if (error) return { error: "L'opération a échoué." };
  revalidatePath("/admin/attestations");
  return { success: revoked ? "Attestation révoquée." : "Attestation rétablie." };
}

/* Messages de contact */

function refreshContact() {
  revalidatePath("/admin/messages");
  revalidatePath("/", "layout");
}

export async function setContactHandled(id: string, handled: boolean): Promise<ActionResult> {
  await requirePermission("messages.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from("contact_messages").update({ handled }).eq("id", id);
  if (error) return { error: "La modification a échoué." };
  refreshContact();
  return {};
}

export async function saveContactNote(id: string, note: string): Promise<ActionResult> {
  await requirePermission("messages.manage");
  const text = z.string().trim().max(2000).safeParse(note);
  if (!uuid.safeParse(id).success || !text.success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from("contact_messages").update({ note: text.data || null }).eq("id", id);
  if (error) return { error: "La note n'a pas pu être enregistrée." };
  refreshContact();
  return { success: "Note enregistrée." };
}

export async function deleteContactMessage(id: string): Promise<ActionResult> {
  await requirePermission("messages.manage");
  if (!uuid.safeParse(id).success) return { error: "Requête invalide." };
  const { error } = await (await createClient()).from("contact_messages").delete().eq("id", id);
  if (error) return { error: "La suppression a échoué." };
  refreshContact();
  return {};
}

/* Messagerie interne */

const messageBody = z.string().trim().min(1, "Le message est vide.").max(4000);

export async function sendDirectMessage(recipientId: string, body: string): Promise<ActionResult> {
  const sender = await requireUser();
  const text = messageBody.safeParse(body);
  if (!uuid.safeParse(recipientId).success) return { error: "Requête invalide." };
  if (!text.success) return { error: text.error.issues[0].message };
  const { error } = await (await createClient())
    .from("direct_messages")
    .insert({ sender_id: sender.id, recipient_id: recipientId, body: text.data });
  if (error) return { error: "Le message n'a pas pu être envoyé." };
  revalidatePath("/messagerie", "layout");
  return {};
}

const audience = z.enum(["students", "teachers", "everyone"]);

/** Envoie le même message à un groupe, ou à une sélection d'utilisateurs. */
export async function broadcastMessage(target: z.infer<typeof audience> | string[], body: string): Promise<ActionResult> {
  const admin = await requireRole("admin");
  const text = messageBody.safeParse(body);
  if (!text.success) return { error: text.error.issues[0].message };
  const supabase = await createClient();

  let recipients: string[];
  if (Array.isArray(target)) {
    const list = ids.safeParse(target);
    if (!list.success) return { error: list.error.issues[0].message };
    recipients = list.data;
  } else {
    const group = audience.safeParse(target);
    if (!group.success) return { error: "Requête invalide." };
    const roles = group.data === "students" ? ["student"] : group.data === "teachers" ? ["teacher"] : ["student", "teacher", "admin"];
    const { data } = await supabase.from("profiles").select("id").in("role", roles).eq("is_active", true);
    recipients = (data ?? []).map((p) => p.id as string);
  }
  recipients = recipients.filter((id) => id !== admin.id);
  if (recipients.length === 0) return { error: "Aucun destinataire." };

  const { error } = await supabase
    .from("direct_messages")
    .insert(recipients.map((recipient_id) => ({ sender_id: admin.id, recipient_id, body: text.data })));
  if (error) return { error: "L'envoi a échoué." };
  revalidatePath("/messagerie", "layout");
  return { success: `Message envoyé à ${recipients.length} personne${recipients.length > 1 ? "s" : ""}.` };
}
