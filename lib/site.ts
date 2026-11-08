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
  return vercel ? `https://${vercel}` : (configured ?? "http://localhost:3000");
}

export const SITE = {
  name: "Algorithmique et bases de données",
  shortName: "Algo & BD",
  tagline: "De l'algorithme au programme C, des tables aux requêtes SQL.",
  organization: SCHOOL.name,
  motto: SCHOOL.motto,
  url: publicUrl(),
  publisher: {
    name: SCHOOL.name,
    address: schoolAddress(),
    email: SCHOOL.email,
    phone: SCHOOL.phones.join(" / "),
    director: `La direction de l'${SCHOOL.name}`,
  },
  host: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
  sourceCredit:
    "polycopié « Algorithmique et Structures de Données I » du Dr Hafida Bouziane (Université des Sciences et de la Technologie d'Oran Mohamed Boudiaf, USTO-MB) et du cours « Bases de données relationnelles et langage SQL »",
};
