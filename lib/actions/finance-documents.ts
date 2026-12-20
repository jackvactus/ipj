"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireErp } from "@/lib/erp/context";
import { createClient } from "@/lib/supabase/server";
import { explain } from "@/lib/erp/db-errors";

export type DocumentSettingsResult = { ok: boolean; message: string };

const optional = (max: number) => z.string().trim().max(max, `${max} caractères au maximum.`).transform((v) => v || null);

const settingsSchema = z.object({
  logo_path: z.string().regex(/^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,200}$/, "Chemin de logo invalide.").nullable(),
  legal_id: optional(80),
  registration_id: optional(120),
  bank_details: optional(400),
  mobile_money: optional(300),
  payment_terms: optional(600),
  document_footer: optional(400),
  quote_validity_days: z.coerce.number().int().min(1, "Validité d’un devis : 1 jour au minimum.").max(365, "Validité d’un devis : 365 jours au maximum."),
  document_style: z.enum(["classique", "moderne", "sobre"]),
});

export type DocumentSettingsInput = z.input<typeof settingsSchema>;

/** En-tête des factures, devis et reçus : logo, mentions légales, banque, conditions. */
export async function saveDocumentSettings(input: DocumentSettingsInput): Promise<DocumentSettingsResult> {
  const { est } = await requireErp("establishment.manage");
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Valeurs invalides." };
  const values = parsed.data;
  if (values.logo_path && !values.logo_path.startsWith(`${est.id}/`)) return { ok: false, message: "Ce logo n’appartient pas à votre établissement." };

  const supabase = await createClient();
  const { data: before, error: readError } = await supabase.from("establishments").select("logo_path").eq("id", est.id).single();
  if (readError) {
    return { ok: false, message: /logo_path|column|schema cache/i.test(readError.message) ? "La base n’est pas à jour : lancez npm run db:migrate (migration 025)." : explain(readError) };
  }
  const { error } = await supabase.from("establishments").update(values).eq("id", est.id);
  if (error) return { ok: false, message: explain(error) };

  // L'ancien logo remplacé ou retiré ne reste pas dans le stockage.
  const previous = (before as { logo_path: string | null } | null)?.logo_path;
  if (previous && previous !== values.logo_path) await supabase.storage.from("establishment-branding").remove([previous]);

  revalidatePath("/erp", "layout");
  return { ok: true, message: "Modèle des documents enregistré." };
}
