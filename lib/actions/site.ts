"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { SITE_DENIED, canEditSite } from "@/lib/site-access";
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

/** Une mise à jour refusée par RLS ne lève pas d'erreur : elle ne touche simplement aucune ligne. */
const REFUSED = `La base a refusé la modification. ${SITE_DENIED} Si c’est votre cas, lancez npm run db:migrate (migration 023).`;

/** Traduit les erreurs de la base en consigne utile : migration manquante, droit refusé. */
function explain(message: string, fallback: string) {
  if (/column|schema cache/i.test(message)) return "La base n’est pas à jour : lancez npm run db:migrate (migrations 022 et 023).";
  if (/row-level security|permission denied|42501/i.test(message)) return `${SITE_DENIED} Si c’est votre cas, lancez npm run db:migrate (migration 023).`;
  return fallback;
}

export type SiteContentInput = z.infer<typeof contentSchema>;

/** Publie le contenu du site public. La base refuse aussi toute écriture hors administrateur (RLS). */
export async function saveSiteContent(input: SiteContentInput): Promise<SiteActionResult> {
  if (!(await canEditSite())) return { ok: false, message: SITE_DENIED };
  const parsed = contentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { data, error } = await (await createClient())
    .from("site_settings")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", true)
    .select("id");
  if (error) return { ok: false, message: explain(error.message, "La publication a échoué. Réessayez.") };
  if (!data?.length) return { ok: false, message: REFUSED };
  revalidatePath("/", "layout");
  return { ok: true, message: "Contenu publié sur le site." };
}

/** Ouvre ou ferme les inscriptions publiques en un clic depuis la vue d'ensemble. */
export async function setRegistrations(open: boolean): Promise<SiteActionResult> {
  if (!(await canEditSite())) return { ok: false, message: SITE_DENIED };
  const { data, error } = await (await createClient()).from("site_settings").update({ registrations_open: open, updated_at: new Date().toISOString() }).eq("id", true).select("id");
  if (error) return { ok: false, message: explain(error.message, "La modification a échoué.") };
  if (!data?.length) return { ok: false, message: REFUSED };
  revalidatePath("/", "layout");
  return { ok: true, message: open ? "Inscriptions ouvertes." : "Inscriptions fermées." };
}

/** Marque un message de contact comme traité (ou le rouvre). */
export async function markContactHandled(id: string, handled: boolean): Promise<SiteActionResult> {
  if (!(await canEditSite())) return { ok: false, message: SITE_DENIED };
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "Message inconnu." };
  const { data, error } = await (await createClient()).from("contact_messages").update({ handled }).eq("id", id).select("id");
  if (error) return { ok: false, message: explain(error.message, "La modification a échoué.") };
  if (!data?.length) return { ok: false, message: REFUSED };
  revalidatePath("/erp/parametres/site");
  return { ok: true, message: handled ? "Message traité." : "Message rouvert." };
}
