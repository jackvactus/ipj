import { Camera } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GalleryGrid, type GalleryItem } from "@/components/ipj/gallery-grid";
import { PageHero } from "@/components/ipj/page-hero";
import { Button } from "@/components/ui/button";
import { PHOTOS, type PhotoKey } from "@/lib/content/photos";
import { PHOTO_SLOTS } from "@/lib/ipj";
import { getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Galerie",
  description: "L’Institut Polytechnique Jameson en images : ateliers, laboratoires, machines, cours et vie de l’Institut.",
};

/** Visuels d'ambiance affichés tant que la galerie de l'Institut est vide. */
const AMBIANCE: PhotoKey[] = [
  "ipj-atelier-cnc", "ipj-armoire-electrique", "ipj-robots-industriels", "ipj-banc-electronique", "ipj-tour-atelier", "ipj-plans-pieces",
  "ipj-decoupe-laser", "ipj-pupitre-commande", "ipj-tableau-disjoncteurs", "ipj-usine-automatisee", "ipj-bras-robotique", "ipj-plans-dessin", "ipj-tour-usinage",
];

export default async function GaleriePage() {
  const photos = await getSitePhotos();
  // La galerie d'abord, puis les photos des autres emplacements : rien de ce qui a été déposé n'est perdu.
  const own: GalleryItem[] = [
    ...(photos.galerie ?? []),
    ...PHOTO_SLOTS.filter((s) => s.slot !== "galerie").flatMap((s) => photos[s.slot] ?? []),
  ].map((p) => ({ id: p.id, url: p.url, alt: p.alt, caption: p.caption }));
  const items: GalleryItem[] = own.length
    ? own
    : AMBIANCE.map((k) => ({ id: k, url: PHOTOS[k].file, alt: PHOTOS[k].alt, caption: "" }));

  return (
    <>
      <PageHero
        eyebrow="Galerie"
        title={<>L’IPJ <span className="text-highlight">en images</span></>}
        text={own.length ? "Ateliers, cours, cérémonies et sorties : la vie de l’Institut, en photos." : "Machines, ateliers et laboratoires : l’univers industriel dans lequel nos apprenants se forment. Les photos de l’Institut arrivent bientôt."}
        crumbs={[{ href: "/galerie", label: "Galerie" }]}
        slot="galerie"
        photos={photos}
      >
        <Button asChild variant="outline-light"><Link href="/actualites">Actualités</Link></Button>
      </PageHero>
      <section className="container py-14">
        {!own.length && (
          <p className="mb-8 flex items-center gap-3 rounded-2xl border bg-card p-4 text-sm text-muted-foreground shadow-soft">
            <Camera aria-hidden className="h-5 w-5 shrink-0 text-primary" />
            Visuels d’illustration (crédits sur la page <Link href="/credits" className="font-semibold text-primary underline-offset-4 hover:underline">Crédits</Link>). Les photos de l’Institut se publient depuis la plateforme.
          </p>
        )}
        <GalleryGrid items={items} />
      </section>
    </>
  );
}
