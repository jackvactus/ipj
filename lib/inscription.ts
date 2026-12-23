/**
 * Règles de saisie de l'inscription en ligne, communes au formulaire (contrôle immédiat)
 * et à l'action serveur (contrôle qui fait foi). Les messages sont ceux qu'affiche le formulaire.
 */

/** Nom ou prénom : lettres (accents compris), espaces, tirets, apostrophes et points. */
export const NAME_PATTERN = /^[\p{L}][\p{L}\p{M} '’.-]*$/u;

/** Espaces superflus retirés, comme à l'enregistrement. */
export const cleanName = (value: string) => value.replace(/\s+/g, " ").trim();

export function nameProblem(value: string, label: string): string | null {
  const v = cleanName(value);
  if (v.length < 2) return `Indiquez votre ${label}.`;
  if (v.length > 60) return `Votre ${label} est trop long.`;
  if (!NAME_PATTERN.test(v)) return `Votre ${label} ne doit contenir que des lettres.`;
  return null;
}

export function emailProblem(value: string): string | null {
  const v = value.trim();
  if (!v) return "Indiquez votre adresse email.";
  if (v.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(v)) return "Adresse email invalide.";
  return null;
}

export function passwordProblem(value: string): string | null {
  if (value.length < 8) return "Le mot de passe doit contenir au moins 8 caractères.";
  if (value.length > 72) return "Le mot de passe ne doit pas dépasser 72 caractères.";
  return null;
}

/** Critères affichés sous le mot de passe, cochés au fil de la saisie. */
export function passwordChecks(value: string) {
  return [
    { label: "8 caractères ou plus", ok: value.length >= 8 },
    { label: "Majuscules et minuscules", ok: /\p{Ll}/u.test(value) && /\p{Lu}/u.test(value) },
    { label: "Un chiffre ou un symbole", ok: /[^\p{L}\s]/u.test(value) },
  ];
}

/** Solidité indicative, de 0 (trop court) à 4 (excellent). */
export function strengthOf(value: string) {
  if (value.length < 8) return 0;
  const met = passwordChecks(value).filter((c) => c.ok).length;
  return Math.min(4, met + (value.length >= 12 ? 1 : 0));
}

/** Année universitaire en cours, de septembre à août : « 2026-2027 ». */
export function academicYear(date = new Date()) {
  const start = date.getMonth() >= 8 ? date.getFullYear() : date.getFullYear() - 1;
  return `${start}-${start + 1}`;
}
