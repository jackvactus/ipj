/**
 * Informations de l'éditeur, affichées dans les pages légales et le pied de page.
 * Ces valeurs par défaut se remplacent dans Administration, Paramètres.
 */
import { SCHOOL, schoolAddress } from "@/lib/school";

/** Cookie des annonces fermées, lu par le serveur et écrit par le navigateur. */
export const CLOSED_ANNOUNCEMENTS_COOKIE = "ic3-annonces-fermees";

/**
 * Adresse publique du site, utilisée par les aperçus de liens. Sur Vercel, l'adresse
 * de production prend le relais si la variable manque ou désigne encore localhost.
 */
function publicUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured && !/localhost|127\.0\.0\.1/.test(configured)) return configured;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  return vercel ? `https://${vercel}` : configured || "http://localhost:3000";
}

/**
 * Devise de GNOSIS, en deux langues : chaque mot anglais a son pendant français,
 * dans le même ordre (Learn ↔ Savoir, Grow ↔ Compétences, Succeed ↔ Réussite).
 */
const MOTTO_PILLARS = [
  { en: "Learn", fr: "Savoir" },
  { en: "Grow", fr: "Compétences" },
  { en: "Succeed", fr: "Réussite" },
] as const;

export const MOTTO = {
  pillars: MOTTO_PILLARS,
  en: MOTTO_PILLARS.map((p) => p.en).join(" · "),
  fr: MOTTO_PILLARS.map((p) => p.fr).join(" · "),
};

export const SITE = {
  name: "GNOSIS",
  shortName: "GNOSIS",
  tagline: `${MOTTO.en} — ${MOTTO.fr}. L’ERP scolaire conçu par INOV AFRIK pour piloter vos établissements de l’inscription au bulletin.`,
  /** Description courte, sans la devise, pour les endroits où celle-ci est déjà affichée. */
  description: "L’ERP scolaire conçu par INOV AFRIK pour piloter vos établissements de l’inscription au bulletin.",
  organization: "INOV AFRIK",
  motto: MOTTO.en,
  mottoFr: MOTTO.fr,
  url: publicUrl(),
  publisher: {
    name: "INOV AFRIK — GNOSIS",
    address: schoolAddress(),
    email: SCHOOL.email,
    phone: SCHOOL.phones.join(" / "),
    director: "La direction d’INOV AFRIK",
  },
  host: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
  sourceCredit:
    "polycopié « Algorithmique et Structures de Données I » du Dr Hafida Bouziane (Université des Sciences et de la Technologie d'Oran Mohamed Boudiaf, USTO-MB) et du cours « Bases de données relationnelles et langage SQL »",
};

/** URL publique du logo, isolée du stockage des ressources privées des élèves. */
export function siteLogoUrl(path: string | null | undefined) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base || !path || !path.startsWith("site/")) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/site-branding/${encoded}`;
}
