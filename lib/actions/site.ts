"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type SiteActionResult = { ok: boolean; message: string };

const https = z.string().trim().max(300).refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "Le lien doit commencer par https://.");

const contentSchema = z.object({
  hero_eyebrow: z.string().trim().max(80, "Surtitre : 80 caractères maximum."),
  hero_title: z.string().trim().max(140, "Titre : 140 caractères maximum."),
  hero_text: z.string().trim().max(400, "Texte d'accroche : 400 caractères maximum."),
  hero_cta: z.string().trim().max(40, "Bouton : 40 caractères maximum."),
  banner_active: z.boolean(),
  banner_text: z.string().trim().max(200, "Bandeau : 200 caractères maximum."),
  banner_link: z.string().trim().max(300).refine((v) => v === "" || /^(\/|https:\/\/)\S*$/.test(v), "Le lien du bandeau commence par / ou https://."),
  banner_tone: z.enum(["info", "success", "warning", "highlight"]),
  seo_description: z.string().trim().max(200, "Description : 200 caractères maximum."),
  social_facebook: https,
  social_linkedin: https,
  social_whatsapp: z.string().trim().max(20).refine((v) => v === "" || /^\+?[0-9 ]{6,20}$/.test(v), "Numéro WhatsApp invalide (chiffres, espaces et + seulement)."),
}).refine((c) => !c.banner_active || c.banner_text.length > 0, { message: "Saisissez le texte du bandeau avant de l'activer.", path: ["banner_text"] });

export type SiteContentInput = z.infer<typeof contentSchema>;

/** Publie le contenu du site public. La base refuse aussi toute écriture hors administrateur (RLS). */
export async function saveSiteContent(input: SiteContentInput): Promise<SiteActionResult> {
  await requireRole("admin");
  const parsed = contentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { error } = await (await createClient())
    .from("site_settings")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", true);
  if (error) {
    const missing = /column|schema cache/i.test(error.message);
    return { ok: false, message: missing ? "Appliquez d'abord la migration 022 (npm run db:migrate)." : "La publication a échoué. Réessayez." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Contenu publié sur le site." };
}

/** Ouvre ou ferme les inscriptions publiques en un clic depuis la vue d'ensemble. */
export async function setRegistrations(open: boolean): Promise<SiteActionResult> {
  await requireRole("admin");
  const { error } = await (await createClient()).from("site_settings").update({ registrations_open: open, updated_at: new Date().toISOString() }).eq("id", true);
  if (error) return { ok: false, message: "La modification a échoué." };
  revalidatePath("/", "layout");
  return { ok: true, message: open ? "Inscriptions ouvertes." : "Inscriptions fermées." };
}

/** Marque un message de contact comme traité (ou le rouvre). */
export async function markContactHandled(id: string, handled: boolean): Promise<SiteActionResult> {
  await requireRole("admin");
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Message inconnu." };
  const { error } = await (await createClient()).from("contact_messages").update({ handled }).eq("id", id);
  if (error) return { ok: false, message: "La modification a échoué." };
  revalidatePath("/erp/site");
  return { ok: true, message: handled ? "Message traité." : "Message rouvert." };
}
