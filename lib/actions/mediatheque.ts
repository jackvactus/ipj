"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireErp } from "@/lib/erp/context";
import { createClient } from "@/lib/supabase/server";

export type MediaResult = { ok: boolean; message: string };

const BUCKET = "mediatheque";
const PATH = /^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,250}$/;
const folder = z.string().trim().min(1, "Nom de dossier requis.").max(60, "Dossier : 60 caractères maximum.");
const tags = z.array(z.string().trim().min(1).max(30)).max(20, "20 mots-clés maximum.");

function explain(message: string, fallback: string) {
  if (/media_assets|relation|schema cache/i.test(message)) return "La médiathèque n’est pas installée : lancez npm run db:migrate (migration 024).";
  if (/row-level security|permission denied|42501/i.test(message)) return "Votre rôle ne permet pas de modifier la médiathèque.";
  return fallback;
}

const registerSchema = z.array(z.object({
  name: z.string().trim().min(1).max(200), path: z.string().regex(PATH), mime: z.string().min(3).max(120),
  size: z.number().int().min(0).max(52_428_800), folder,
})).min(1).max(50);

/** Enregistre les fichiers déjà déposés dans le stockage. En cas d'échec, les fichiers orphelins sont retirés. */
export async function registerMedia(input: z.infer<typeof registerSchema>): Promise<MediaResult> {
  const { est } = await requireErp("media.manage");
  const parsed = registerSchema.safeParse(input);
  const supabase = await createClient();
  const paths = Array.isArray(input) ? input.map((f) => f?.path).filter((p): p is string => typeof p === "string" && p.startsWith(`${est.id}/`)) : [];
  if (!parsed.success || parsed.data.some((f) => !f.path.startsWith(`${est.id}/`))) {
    if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
    return { ok: false, message: "Fichiers invalides." };
  }
  const { error } = await supabase.from("media_assets").insert(parsed.data.map((f) => ({ ...f, establishment_id: est.id })));
  if (error) {
    await supabase.storage.from(BUCKET).remove(paths);
    return { ok: false, message: explain(error.message, "Enregistrement impossible.") };
  }
  revalidatePath("/erp/mediatheque");
  return { ok: true, message: `${parsed.data.length} fichier${parsed.data.length > 1 ? "s" : ""} ajouté${parsed.data.length > 1 ? "s" : ""}.` };
}

const updateSchema = z.object({
  name: z.string().trim().min(1, "Nom requis.").max(200).optional(), folder: folder.optional(), tags: tags.optional(),
  description: z.string().trim().max(1000).nullable().optional(), favorite: z.boolean().optional(),
});

/** Renomme, range, étiquette ou marque en favori un ou plusieurs fichiers. */
export async function updateMedia(ids: string[], patch: z.infer<typeof updateSchema>): Promise<MediaResult> {
  const { est } = await requireErp("media.manage");
  const parsed = updateSchema.safeParse(patch);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  if (!ids.length || ids.length > 200 || ids.some((id) => !z.string().uuid().safeParse(id).success)) return { ok: false, message: "Sélection invalide." };
  const { data, error } = await (await createClient()).from("media_assets").update(parsed.data).in("id", ids).eq("establishment_id", est.id).select("id");
  if (error) return { ok: false, message: explain(error.message, "Modification impossible.") };
  if (!data?.length) return { ok: false, message: "Aucun fichier modifié : droit refusé ou fichier introuvable." };
  revalidatePath("/erp/mediatheque");
  return { ok: true, message: data.length > 1 ? `${data.length} fichiers modifiés.` : "Fichier modifié." };
}

/** Supprime les fiches puis les fichiers du stockage. */
export async function deleteMedia(ids: string[]): Promise<MediaResult> {
  const { est } = await requireErp("media.manage");
  if (!ids.length || ids.length > 200 || ids.some((id) => !z.string().uuid().safeParse(id).success)) return { ok: false, message: "Sélection invalide." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("media_assets").delete().in("id", ids).eq("establishment_id", est.id).select("path");
  if (error) return { ok: false, message: explain(error.message, "Suppression impossible.") };
  if (!data?.length) return { ok: false, message: "Aucun fichier supprimé : droit refusé ou fichier introuvable." };
  await supabase.storage.from(BUCKET).remove(data.map((r) => r.path as string));
  revalidatePath("/erp/mediatheque");
  return { ok: true, message: data.length > 1 ? `${data.length} fichiers supprimés.` : "Fichier supprimé." };
}

/** Lien de partage signé, valable 7 jours, pour un fichier de l'établissement. */
export async function shareMedia(path: string): Promise<MediaResult & { url?: string }> {
  const { est } = await requireErp();
  if (!PATH.test(path) || !path.startsWith(`${est.id}/`)) return { ok: false, message: "Fichier invalide." };
  const { data, error } = await (await createClient()).storage.from(BUCKET).createSignedUrl(path, 60 * 60 * 24 * 7);
  if (error || !data) return { ok: false, message: "Lien indisponible." };
  return { ok: true, message: "Lien copié : valable 7 jours.", url: data.signedUrl };
}
