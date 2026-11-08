import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

/** Nom et icônes du site quand il est ajouté à l'écran d'accueil d'un téléphone. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name} | ${SITE.organization}`,
    short_name: SITE.shortName,
    description: SITE.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#0a2536",
    theme_color: "#085e90",
    lang: "fr",
    icons: [
      { src: "/ipj/icone.png", sizes: "256x256", type: "image/png" },
      { src: "/ipj/icone-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
