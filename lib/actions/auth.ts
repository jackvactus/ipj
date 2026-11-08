"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSiteSettings } from "@/lib/settings";
import { filiereSchema } from "@/lib/filiere";
import { SITE } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

/** `values` restaure la saisie : React 19 vide le formulaire après chaque envoi. */
export type FormState = { error?: string; success?: string; values?: Record<string, string> };

const emailSchema = z.string().trim().toLowerCase().email("Adresse email invalide.").max(200);
const passwordSchema = z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères.").max(72);

async function origin() {
  return (await headers()).get("origin") ?? SITE.url;
}

/** N'autorise que les redirections internes, pour éviter toute redirection ouverte. */
function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/tableau-de-bord";
}

function translate(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Adresse email ou mot de passe incorrect.";
  if (m.includes("email not confirmed")) return "Confirmez d'abord votre adresse email : cliquez sur le lien reçu par email.";
  if (m.includes("already registered")) return "Un compte existe déjà avec cette adresse email.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes"))
    return "Trop de tentatives. Patientez quelques minutes, puis réessayez.";
  if (m.includes("should be different")) return "Le nouveau mot de passe doit être différent de l'ancien.";
  if (m.includes("weak") || m.includes("password should")) return "Ce mot de passe est trop simple. Choisissez-en un plus long.";
  return "Une erreur est survenue. Veuillez réessayer.";
}

export async function signIn(_: FormState, formData: FormData): Promise<FormState> {
  const values = { email: String(formData.get("email") ?? "") };
  const parsed = z
    .object({ email: emailSchema, password: z.string().min(1, "Saisissez votre mot de passe.") })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  const { error } = await (await createClient()).auth.signInWithPassword(parsed.data);
  if (error) return { error: translate(error.message), values };
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  const values = {
    fullName: String(formData.get("fullName") ?? ""),
    filiere: String(formData.get("filiere") ?? ""),
    email: String(formData.get("email") ?? ""),
  };
  const parsed = z
    .object({
      fullName: z.string().trim().min(2, "Indiquez votre nom et votre prénom.").max(120),
      filiere: filiereSchema,
      email: emailSchema,
      password: passwordSchema,
      consent: z.literal("on", { error: "Vous devez accepter la politique de confidentialité." }),
    })
    .safeParse({
      fullName: formData.get("fullName"),
      filiere: formData.get("filiere"),
      email: formData.get("email"),
      password: formData.get("password"),
      consent: formData.get("consent"),
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message, values };

  if (!(await getSiteSettings()).registrations_open) {
    return { error: "Les inscriptions sont fermées pour le moment. Contactez l'équipe de la formation.", values };
  }

  const { data, error } = await (await createClient()).auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName, filiere: parsed.data.filiere },
      emailRedirectTo: `${await origin()}/auth/callback?next=/etudiant`,
    },
  });
  if (error) return { error: translate(error.message), values };
  if (data.session) redirect("/etudiant");
  return { success: "Compte créé ! Cliquez sur le lien reçu par email pour l'activer, puis connectez-vous." };
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await (await createClient()).auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${await origin()}/auth/callback?next=/reinitialiser-mot-de-passe`,
  });
  if (error && error.message.toLowerCase().includes("rate")) return { error: translate(error.message) };
  // Réponse identique que le compte existe ou non : on ne révèle pas les adresses inscrites.
  return { success: "Si un compte existe avec cette adresse, un email de réinitialisation vient d'être envoyé." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) return { error: password.error.issues[0].message };
  if (formData.get("password") !== formData.get("confirm")) return { error: "Les deux mots de passe sont différents." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Ce lien a expiré. Demandez un nouvel email de réinitialisation." };

  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) return { error: translate(error.message) };
  redirect("/tableau-de-bord");
}

export async function signOut() {
  await (await createClient()).auth.signOut();
  redirect("/");
}
