import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/**
 * Manifeste de l'application installable (PWA) : nom, icônes et écran de
 * lancement quand l'IPJ est ajouté à l'écran d'accueil ou installé sur ordinateur.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SITE.shortName} | ${SITE.name}`,
    short_name: SITE.shortName,
    description: SITE.tagline,
    lang: "fr",
    dir: "ltr",
    // L'application ouvre directement l'espace de la personne ; sans session, la connexion s'affiche.
    start_url: "/pwa/start?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#085e90",
    theme_color: "#085e90",
    categories: ["education", "productivity", "business"],
    prefer_related_applications: false,
    icons: [
      { src: "/pwa/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/pwa/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Tableau de bord", short_name: "Accueil", url: "/pwa/start?source=pwa", icons: [{ src: "/pwa/icone-192.png", sizes: "192x192" }] },
      { name: "Cours en ligne", short_name: "Cours", url: "/cours-en-ligne", icons: [{ src: "/pwa/icone-192.png", sizes: "192x192" }] },
      { name: "Rejoindre avec un code", short_name: "Code", url: "/demarrage", icons: [{ src: "/pwa/icone-192.png", sizes: "192x192" }] },
    ],
  };
}
