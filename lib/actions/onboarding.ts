"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { EST_COOKIE } from "@/lib/erp/context";
import { SITE } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type OnboardingResult = { ok: boolean; message?: string; next?: string; data?: unknown };

const email = z.string().trim().toLowerCase().email("Adresse e-mail invalide.").max(200);
const password = z.string().min(10, "Le mot de passe compte au moins 10 caractères.").max(72);

async function remember(estId: string) {
  (await cookies()).set(EST_COOKIE, estId, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
}

function translate(message: string) {
  const m = message.toLowerCase();
  if (m.includes("already registered")) return "Un compte existe déjà avec cette adresse : connectez-vous.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes")) return "Trop de tentatives. Patientez quelques minutes.";
  if (m.includes("weak") || m.includes("password should")) return "Mot de passe trop simple : choisissez-en un plus long.";
  if (m.includes("invalid login")) return "Adresse e-mail ou mot de passe incorrect.";
  if (m.includes("email not confirmed")) return "Confirmez d'abord votre adresse : cliquez sur le lien reçu par e-mail.";
  return message;
}

/** Compte du fondateur : l'adresse doit être confirmée avant la création de l'école. */
export async function founderSignUp(input: { name: string; email: string; password: string }): Promise<OnboardingResult> {
  const parsed = z.object({ name: z.string().trim().min(3, "Indiquez votre nom complet.").max(120), email, password }).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const origin = (await headers()).get("origin") ?? SITE.url;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email, password: parsed.data.password,
    options: { data: { full_name: parsed.data.name }, emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/demarrage?choix=ecole")}` },
  });
  if (error) return { ok: false, message: translate(error.message) };
  if (data.session) return { ok: true, next: "/demarrage?choix=ecole" };
  return { ok: true, message: `Un lien de confirmation a été envoyé à ${parsed.data.email}. Ouvrez-le pour revenir ici et créer votre école.` };
}

export async function previewCode(code: string): Promise<OnboardingResult> {
  const clean = code.trim().slice(0, 40);
  if (clean.replace(/[^A-Za-z0-9]/g, "").length < 8) return { ok: false, message: "Le code compte 8 caractères, par exemple GN-7KQ4-M2XP." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("preview_invitation", { p_code: clean });
  if (error) return { ok: false, message: error.message.includes("Trop") ? error.message : "Vérification impossible pour le moment. Réessayez." };
  const d = data as { ok: boolean };
  if (!d.ok) return { ok: false, message: "Code inconnu, déjà utilisé ou expiré. Demandez-en un nouveau à l'établissement." };
  return { ok: true, data };
}

/** Personne déjà connectée : le code rattache son compte à l'établissement. */
export async function acceptCode(code: string): Promise<OnboardingResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invitation", { p_code: code.trim() });
  if (error) return { ok: false, message: error.message };
  const d = data as { ok: boolean; establishment_id?: string };
  if (!d.ok || !d.establishment_id) return { ok: false, message: "Code inconnu, déjà utilisé ou expiré." };
  await remember(d.establishment_id);
  revalidatePath("/", "layout");
  return { ok: true, next: "/erp" };
}

/** Nouveau compte créé avec le code, puis connexion immédiate. */
export async function registerWithCode(input: { code: string; email: string; password: string }): Promise<OnboardingResult> {
  const parsed = z.object({ code: z.string().trim().min(8).max(40), email, password }).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("register_with_invitation", { p_code: parsed.data.code, p_email: parsed.data.email, p_password: parsed.data.password });
  if (error) return { ok: false, message: error.message };
  const d = data as { ok: boolean; message?: string; establishment_id?: string };
  if (!d.ok) return { ok: false, message: d.message ?? "Inscription impossible." };
  const { error: login } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (login) return { ok: true, next: "/connexion", message: "Compte créé. Connectez-vous avec votre adresse et votre mot de passe." };
  if (d.establishment_id) await remember(d.establishment_id);
  revalidatePath("/", "layout");
  return { ok: true, next: "/erp" };
}

export type SchoolInput = {
  name: string; code: string; kind: string; city: string; phone: string; motto: string;
  structure: { name: string; kind: string; registration: number; tuition: number; levels: { name: string; classes: number }[] }[];
};

export async function createSchool(input: SchoolInput): Promise<OnboardingResult> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) return { ok: false, message: "Connectez-vous d'abord." };
  const structure = input.structure
    .map((c) => ({ ...c, levels: c.levels.filter((l) => l.classes > 0) }))
    .filter((c) => c.levels.length > 0);
  const { data, error } = await supabase.rpc("create_school", { p: { ...input, currency: "XOF", structure } });
  if (error) return { ok: false, message: error.message };
  await remember(String(data));
  revalidatePath("/", "layout");
  return { ok: true, next: "/erp" };
}
