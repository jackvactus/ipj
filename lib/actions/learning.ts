"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/lib/actions/auth";
import { requireUser } from "@/lib/auth";
import { filiereSchema } from "@/lib/filiere";
import { createClient } from "@/lib/supabase/server";

const uuid = z.string().uuid();

export async function completeLesson(lessonId: string) {
  const id = uuid.parse(lessonId);
  const profile = await requireUser();
  const now = new Date().toISOString();
  const { error } = await (await createClient()).from("lesson_progress")
    .upsert(
      { user_id: profile.id, lesson_id: id, status: "completed", completed_at: now, last_viewed_at: now, scroll_ratio: 1 },
      { onConflict: "user_id,lesson_id" },
    );
  if (error) throw new Error("La progression n'a pas pu être enregistrée.");
  revalidatePath("/etudiant", "layout");
  revalidatePath("/apprendre", "layout");
}

/** Déclare l'exercice réalisé, ce qui débloque sa correction (politique RLS). */
export async function completeExercise(exerciseId: string): Promise<{ correction: string }> {
  const id = uuid.parse(exerciseId);
  const profile = await requireUser();
  const supabase = await createClient();
  await supabase
    .from("exercise_completions")
    .upsert({ user_id: profile.id, exercise_id: id }, { onConflict: "user_id,exercise_id", ignoreDuplicates: true });
  const { data, error } = await supabase
    .from("exercise_solutions")
    .select("correction")
    .eq("exercise_id", id)
    .maybeSingle();
  if (error || !data) throw new Error("La correction n'a pas pu être chargée.");
  return { correction: data.correction };
}

const START_ERRORS: Record<string, string> = {
  MAX_ATTEMPTS: "tentatives",
  NOT_OPEN: "pas-ouverte",
  CLOSED: "fermee",
};

export async function startAttempt(assessmentId: string) {
  const id = uuid.parse(assessmentId);
  await requireUser();
  const { data, error } = await (await createClient()).rpc("start_attempt", { p_assessment: id });
  if (error) {
    redirect(`/evaluation/${id}?erreur=${START_ERRORS[error.hint ?? ""] ?? "demarrage"}`);
  }
  redirect(`/evaluation/passage/${data}`);
}

export async function updateProfileName(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.string().trim().min(2, "Votre nom est trop court.").max(120).safeParse(formData.get("fullName"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const profile = await requireUser();
  const { error } = await (await createClient()).from("profiles").update({ full_name: parsed.data }).eq("id", profile.id);
  if (error) return { error: "La modification a échoué." };
  revalidatePath("/", "layout");
  return { success: "Votre nom a été mis à jour." };
}

export async function updateProfileFiliere(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = filiereSchema.safeParse(formData.get("filiere"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await requireUser();
  // Les métadonnées envoyées sont fusionnées avec les existantes (nom compris).
  const { error } = await (await createClient()).auth.updateUser({ data: { filiere: parsed.data } });
  if (error) return { error: "La modification a échoué." };
  revalidatePath("/profil");
  return { success: "Votre filière a été mise à jour." };
}

/** Enregistre la photo déposée dans le dossier de l'utilisateur, et retire l'ancienne. */
export async function saveAvatar(path: string | null): Promise<{ error?: string }> {
  const profile = await requireUser();
  if (path !== null && (!path.startsWith(`${profile.id}/`) || !/^[\w./-]{1,200}$/.test(path))) {
    return { error: "Requête invalide." };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", profile.id);
  if (error) return { error: "La photo n'a pas pu être enregistrée." };
  if (profile.avatar_path && profile.avatar_path !== path) {
    await supabase.storage.from("avatars").remove([profile.avatar_path]);
  }
  revalidatePath("/", "layout");
  return {};
}

/** Chacun choisit de recevoir ou non les emails groupés de la formation. */
export async function setEmailOptOut(value: boolean): Promise<{ error?: string }> {
  const profile = await requireUser();
  const { error } = await (await createClient()).from("profiles").update({ email_optout: value === true }).eq("id", profile.id);
  return error ? { error: "La préférence n'a pas pu être enregistrée." } : {};
}

export async function changePassword(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.").max(72).safeParse(formData.get("password"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (formData.get("password") !== formData.get("confirm")) return { error: "Les deux mots de passe sont différents." };
  await requireUser();
  const { error } = await (await createClient()).auth.updateUser({ password: parsed.data });
  if (error) return { error: "Le mot de passe n'a pas pu être modifié. Il doit être différent de l'ancien." };
  return { success: "Votre mot de passe a été modifié." };
}
