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
 * Devise de l'IPJ, telle qu'elle figure sur son emblème, et sa promesse
 * (affiches officielles) : « Former pour l'industrie » · « Plus qu'un diplôme : un métier ».
 */
export const MOTTO = {
  main: SCHOOL.motto,
  promise: "Plus qu’un diplôme : un métier",
};

export const SITE = {
  name: SCHOOL.name,
  shortName: SCHOOL.shortName,
  tagline: `${SCHOOL.motto}. ${SCHOOL.kind} : BTS, licences professionnelles et certifications en sciences de l’ingénieur, à Lomé.`,
  /** Description courte, sans la devise, pour les endroits où celle-ci est déjà affichée. */
  description: "Établissement privé d’enseignement supérieur agréé à Lomé : BTS, licences professionnelles et certifications en mécanique, électricité, électronique, automatisme et informatique industrielle.",
  organization: SCHOOL.name,
  motto: MOTTO.main,
  mottoFr: MOTTO.promise,
  url: publicUrl(),
  publisher: {
    name: `${SCHOOL.name} (${SCHOOL.shortName})`,
    address: `${schoolAddress()} · ${SCHOOL.address.postal}`,
    email: SCHOOL.email,
    phone: SCHOOL.phones.join(" / "),
    director: "La direction de l’Institut Polytechnique Jameson",
  },
  host: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
  sourceCredit:
    "polycopié « Algorithmique et Structures de Données I » du Dr Hafida Bouziane (Université des Sciences et de la Technologie d'Oran Mohamed Boudiaf, USTO-MB) et du cours « Bases de données relationnelles et langage SQL »",
};

/** URL publique d'une image du site (logo, photos), isolée du stockage des ressources privées. */
export function siteLogoUrl(path: string | null | undefined) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  if (!base || !path || !path.startsWith("site/")) return null;
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/site-branding/${encoded}`;
}
