import { Facebook, Youtube } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { PageHero } from "@/components/ipj/page-hero";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { NEWS } from "@/lib/ipj";
import { SCHOOL } from "@/lib/school";
import { getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Actualités",
  description: "Les actualités de l’Institut Polytechnique Jameson : concours d’entrée, préinscriptions, rentrées et événements.",
};

export default async function ActualitesPage() {
  const photos = await getSitePhotos();
  const facebook = SCHOOL.socials.find((s) => s.label === "Facebook")!.href;
  const youtube = SCHOOL.socials.find((s) => s.label === "YouTube")!.href;

  return (
    <>
      <PageHero
        eyebrow="Actualités"
        title={<>La vie de <span className="text-highlight">l’Institut</span></>}
        text="Concours, préinscriptions, rentrées, cérémonies et événements. Suivez aussi l’IPJ sur Facebook et YouTube."
        crumbs={[{ href: "/actualites", label: "Actualités" }]}
        slot="galerie"
        photos={photos}
      >
        <Button asChild variant="outline-light"><a href={facebook} target="_blank" rel="noopener noreferrer"><Facebook className="h-4 w-4" /> Facebook</a></Button>
        <Button asChild variant="outline-light"><a href={youtube} target="_blank" rel="noopener noreferrer"><Youtube className="h-4 w-4" /> YouTube</a></Button>
      </PageHero>

      <section className="container py-14">
        <ul className="grid gap-8 lg:grid-cols-2">
          {NEWS.map((n, i) => (
            <Reveal as="li" key={n.title} delay={i * 100} className="lift-card overflow-hidden">
              <a href={n.image} target="_blank" rel="noopener noreferrer" className="relative block aspect-[4/5] bg-muted" aria-label={`${n.alt} (ouvrir en grand)`}>
                <Image src={n.image} alt={n.alt} fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
              </a>
              <div className="p-6">
                <time dateTime={n.date} className="font-mono text-xs font-bold uppercase tracking-wider text-primary">{new Date(n.date).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</time>
                <h2 className="mt-2 text-xl font-bold">{n.title}</h2>
                <p className="mt-2 text-muted-foreground">{n.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>
    </>
  );
}
