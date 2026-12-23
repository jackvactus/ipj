"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { photoSlot } from "@/lib/ipj";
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
  if (/site_photos|online_courses|does not exist/i.test(message)) return "La base n’est pas à jour : lancez npm run db:migrate (migration 026, photos et cours en ligne).";
  if (/column|schema cache/i.test(message)) return "La base n’est pas à jour : lancez npm run db:migrate (migrations 022 à 026).";
  if (/duplicate key|unique/i.test(message)) return "Cet identifiant est déjà utilisé : choisissez-en un autre.";
  if (/check constraint/i.test(message)) return "Une valeur ne respecte pas le format attendu.";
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

// ─── Photos du site (migration 026) ─────────────────────────────────────

const uuid = z.string().uuid("Élément inconnu.");
const photoSchema = z.object({
  slot: z.string().trim().refine((v) => photoSlot(v) !== null, "Emplacement inconnu."),
  path: z.string().trim().regex(/^site\/[A-Za-z0-9._-]{1,250}$/, "Choisissez une image de la médiathèque du site."),
  alt: z.string().trim().min(3, "Décrivez la photo en quelques mots (texte alternatif).").max(200, "Description : 200 caractères maximum."),
  caption: z.string().trim().max(200, "Légende : 200 caractères maximum."),
});
const photoPatch = z.object({
  slot: photoSchema.shape.slot.optional(),
  alt: photoSchema.shape.alt.optional(),
  caption: photoSchema.shape.caption.optional(),
  sort: z.number().int().min(0).max(9999).optional(),
  active: z.boolean().optional(),
});

const revalidateSite = () => {
  revalidatePath("/", "layout");
  revalidatePath("/erp/parametres/site");
};

/** Place une image de la médiathèque du site dans un emplacement du site vitrine. */
export async function addSitePhoto(input: z.infer<typeof photoSchema>): Promise<SiteActionResult> {
  if (!(await canEditSite())) return { ok: false, message: SITE_DENIED };
  const parsed = photoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data: last } = await supabase.from("site_photos").select("sort").eq("slot", parsed.data.slot).order("sort", { ascending: false }).limit(1);
  const sort = Math.min(9999, ((last?.[0] as { sort: number } | undefined)?.sort ?? -1) + 1);
  const { data, error } = await supabase.from("site_photos").insert({ ...parsed.data, sort }).select("id");
  if (error) return { ok: false, message: explain(error.message, "L'ajout de la photo a échoué.") };
  if (!data?.length) return { ok: false, message: REFUSED };
  revalidateSite();
  return { ok: true, message: `Photo publiée : ${photoSlot(parsed.data.slot)?.label}.` };
}

/** Modifie une photo du site : description, légende, ordre, emplacement ou visibilité. */
export async function updateSitePhoto(id: string, patch: z.infer<typeof photoPatch>): Promise<SiteActionResult> {
  if (!(await canEditSite())) return { ok: false, message: SITE_DENIED };
  if (!uuid.safeParse(id).success) return { ok: false, message: "Photo inconnue." };
  const parsed = photoPatch.safeParse(patch);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { data, error } = await (await createClient()).from("site_photos").update(parsed.data).eq("id", id).select("id");
  if (error) return { ok: false, message: explain(error.message, "La modification a échoué.") };
  if (!data?.length) return { ok: false, message: REFUSED };
  revalidateSite();
  return { ok: true, message: parsed.data.active === false ? "Photo masquée." : parsed.data.active ? "Photo affichée." : "Photo mise à jour." };
}

/** Retire une photo de son emplacement ; le fichier reste dans la médiathèque du site. */
export async function removeSitePhoto(id: string): Promise<SiteActionResult> {
  if (!(await canEditSite())) return { ok: false, message: SITE_DENIED };
  if (!uuid.safeParse(id).success) return { ok: false, message: "Photo inconnue." };
  const { data, error } = await (await createClient()).from("site_photos").delete().eq("id", id).select("id");
  if (error) return { ok: false, message: explain(error.message, "La suppression a échoué.") };
  if (!data?.length) return { ok: false, message: REFUSED };
  revalidateSite();
  return { ok: true, message: "Photo retirée du site. Le visuel d'origine reprend sa place si l'emplacement est vide." };
}

// ─── Cours en ligne (migration 026) ─────────────────────────────────────

const courseSchema = z.object({
  id: uuid.optional(),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Identifiant : lettres minuscules, chiffres et tirets.").max(80),
  code: z.string().trim().max(20, "Code : 20 caractères maximum."),
  title: z.string().trim().min(3, "Saisissez l'intitulé du cours.").max(140, "Intitulé : 140 caractères maximum."),
  url: z.string().trim().max(300).regex(/^https:\/\/\S+$/, "Le lien du cours doit commencer par https://."),
  summary: z.string().trim().max(600, "Présentation : 600 caractères maximum."),
  level: z.string().trim().max(80, "Niveau : 80 caractères maximum."),
  audience: z.string().trim().max(160, "Public : 160 caractères maximum."),
  lessons: z.number().int().min(0).max(2000),
  modules: z.number().int().min(0).max(200),
  topics: z.array(z.string().trim().min(1).max(140)).max(40, "40 chapitres maximum."),
  published: z.boolean(),
  sort: z.number().int().min(0).max(9999),
});

export type OnlineCourseInput = z.infer<typeof courseSchema>;

/** Ajoute ou modifie un cours en ligne : il apparaît sur le site et dans tous les tableaux de bord. */
export async function saveOnlineCourse(input: OnlineCourseInput): Promise<SiteActionResult> {
  if (!(await canEditSite())) return { ok: false, message: SITE_DENIED };
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, ...row } = parsed.data;
  const supabase = await createClient();
  const { data, error } = id
    ? await supabase.from("online_courses").update(row).eq("id", id).select("id")
    : await supabase.from("online_courses").insert(row).select("id");
  if (error) return { ok: false, message: explain(error.message, "L'enregistrement du cours a échoué.") };
  if (!data?.length) return { ok: false, message: REFUSED };
  revalidateSite();
  revalidatePath("/erp", "layout");
  return { ok: true, message: id ? "Cours mis à jour." : "Cours ajouté au site et aux tableaux de bord." };
}

/** Supprime un cours en ligne du catalogue (la plateforme du cours n'est pas touchée). */
export async function deleteOnlineCourse(id: string): Promise<SiteActionResult> {
  if (!(await canEditSite())) return { ok: false, message: SITE_DENIED };
  if (!uuid.safeParse(id).success) return { ok: false, message: "Cours inconnu." };
  const { data, error } = await (await createClient()).from("online_courses").delete().eq("id", id).select("id");
  if (error) return { ok: false, message: explain(error.message, "La suppression a échoué.") };
  if (!data?.length) return { ok: false, message: REFUSED };
  revalidateSite();
  revalidatePath("/erp", "layout");
  return { ok: true, message: "Cours retiré du catalogue." };
}
