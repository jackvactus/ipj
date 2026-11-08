import { z } from "zod";

/**
 * Filière de l'étudiant. Elle est conservée dans les métadonnées du compte
 * Supabase (user_metadata.filiere) : aucune modification de la base n'est requise.
 */
export const FILIERE_MAX = 80;

/** Espaces superflus retirés, première lettre en majuscule. */
export function normalizeFiliere(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s+/g, " ").trim().slice(0, FILIERE_MAX);
  return text ? text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1) : null;
}

export const filiereOf = (metadata: unknown) => normalizeFiliere((metadata as { filiere?: unknown } | null)?.filiere);

export const filiereSchema = z
  .string({ error: "Indiquez votre filière." })
  .transform((value) => normalizeFiliere(value) ?? "")
  .pipe(z.string().min(2, "Indiquez votre filière.").max(FILIERE_MAX));
