"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { filiereSchema } from "@/lib/filiere";
import { saveUserFiliere } from "@/lib/filiere-server";
import { SITE } from "@/lib/site";
import { hasServiceKey } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { error?: string; success?: string };

const uuid = z.string().uuid();
const roleSchema = z.enum(["admin", "teacher", "student"]);
const permissionSchema = z.enum([
  "content.manage", "assessments.manage", "resources.manage", "students.view_all",
  "messages.manage", "announcements.manage", "certificates.manage",
]);

const patchSchema = z
  .object({
    role: roleSchema.optional(),
    is_active: z.boolean().optional(),
    full_name: z.string().trim().min(2, "Le nom est trop court.").max(120).optional(),
  })
  .strict();

function refreshUsers(userId?: string) {
  revalidatePath("/admin/utilisateurs");
  revalidatePath("/admin/enseignants");
  revalidatePath("/admin/permissions");
  if (userId) revalidatePath(`/admin/utilisateurs/${userId}`);
}

export async function updateUser(userId: string, patch: z.infer<typeof patchSchema>): Promise<ActionResult> {
  await requireRole("admin");
  const parsed = patchSchema.safeParse(patch);
  if (!uuid.safeParse(userId).success) return { error: "Requête invalide." };
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { error } = await (await createClient()).from("profiles").update(parsed.data).eq("id", userId);
  if (error) {
    return { error: error.message.includes("dernier administrateur") ? "Il doit rester au moins un administrateur actif." : "La modification a échoué." };
  }
  refreshUsers(userId);
  return {};
}

/** Change la filière d'un compte, sans toucher à ses autres informations. */
export async function setUserFiliere(userId: string, filiere: string): Promise<ActionResult> {
  await requireRole("admin");
  if (!uuid.safeParse(userId).success) return { error: "Requête invalide." };
  if (!hasServiceKey()) return { error: "La clé secrète Supabase n'est pas configurée sur le serveur." };
  const parsed = filiereSchema.safeParse(filiere);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!(await saveUserFiliere(userId, parsed.data))) return { error: "La modification a échoué." };
  refreshUsers(userId);
  return { success: "Filière enregistrée." };
}

/** Accorde ou retire une permission à un enseignant. L'opération est journalisée par la base. */
export async function setPermission(userId: string, code: string, granted: boolean): Promise<ActionResult> {
  await requireRole("admin");
  const permission = permissionSchema.safeParse(code);
  if (!uuid.safeParse(userId).success || !permission.success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const { error } = granted
    ? await supabase.from("user_permissions").upsert({ user_id: userId, permission_code: permission.data }, { onConflict: "user_id,permission_code", ignoreDuplicates: true })
    : await supabase.from("user_permissions").delete().eq("user_id", userId).eq("permission_code", permission.data);
  if (error) return { error: "La modification a échoué." };
  refreshUsers(userId);
  return {};
}

/** Envoie à l'utilisateur un email pour choisir un nouveau mot de passe. */
export async function sendPasswordReset(userId: string): Promise<ActionResult> {
  await requireRole("admin");
  if (!uuid.safeParse(userId).success) return { error: "Requête invalide." };
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("email").eq("id", userId).maybeSingle();
  if (!data?.email) return { error: "Utilisateur introuvable." };
  const origin = (await headers()).get("origin") ?? SITE.url;
  const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
    redirectTo: `${origin}/auth/callback?next=/reinitialiser-mot-de-passe`,
  });
  if (error) {
    return { error: error.message.toLowerCase().includes("rate") ? "Trop d'emails envoyés. Réessayez dans quelques minutes." : "L'email n'a pas pu être envoyé." };
  }
  return { success: `Un lien de réinitialisation a été envoyé à ${data.email}.` };
}

/** Attribue un étudiant à un enseignant (ou le détache si teacherId est vide). */
export async function assignTeacher(studentId: string, teacherId: string | null): Promise<ActionResult> {
  await requireRole("admin");
  if (!uuid.safeParse(studentId).success || (teacherId && !uuid.safeParse(teacherId).success)) {
    return { error: "Requête invalide." };
  }
  const supabase = await createClient();
  const { error: removeError } = await supabase.from("teacher_students").delete().eq("student_id", studentId);
  if (removeError) return { error: "La modification a échoué." };
  if (teacherId) {
    const { error } = await supabase.from("teacher_students").insert({ teacher_id: teacherId, student_id: studentId });
    if (error) return { error: "La modification a échoué." };
  }
  refreshUsers(studentId);
  return {};
}
