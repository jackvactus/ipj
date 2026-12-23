import { ArrowRight, Clock, GraduationCap } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SectionTitle } from "@/components/ipj/page-hero";
import { SiteVisual } from "@/components/ipj/site-visual";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { BELL_SCHEDULE, FAMILIES, TRONC_COMMUN, formationsOf, type FormationFamily } from "@/lib/ipj";
import { getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Formations",
  description: "Licences professionnelles (génie mécanique, industriel, électrique, électronique, informatique industrielle), BTS, certifications QHSE, SST, automatisme et mécatronique, formation continue : toutes les formations de l’IPJ à Lomé.",
};

const ORDER: FormationFamily[] = ["licence", "bts", "certification", "continue"];

export default async function FormationsPage() {
  const photos = await getSitePhotos();
  return (
    <>
      <PageHero
        eyebrow="Formations"
        title={<>Du BTS à la licence, <span className="text-highlight">un métier de l’industrie</span></>}
        text="Des parcours en sciences de l’ingénieur pensés avec les entreprises : un socle scientifique solide, beaucoup d’atelier, des certifications et l’entreprise comme terrain d’apprentissage."
        crumbs={[{ href: "/formations", label: "Formations" }]}
        slot="atelier"
        photos={photos}
      >
        <Button asChild variant="warm"><Link href="/inscription">S’inscrire</Link></Button>
        <Button asChild variant="outline-light"><Link href="/connexion">Se connecter</Link></Button>
        <Button asChild variant="outline-light"><Link href="/admissions">Conditions d’admission</Link></Button>
      </PageHero>

      <nav aria-label="Familles de formations" className="sticky top-16 z-30 border-b bg-background/90 backdrop-blur sm:top-[4.5rem]">
        <ul className="container no-scrollbar flex gap-2 overflow-x-auto py-3">
          {ORDER.map((f) => (
            <li key={f}><a href={`#${f}`} className="block whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-bold transition-colors hover:border-primary/40 hover:text-primary">{FAMILIES[f].plural}</a></li>
          ))}
          <li><a href="#tronc-commun" className="block whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-bold transition-colors hover:border-primary/40 hover:text-primary">Tronc commun</a></li>
        </ul>
      </nav>

      {ORDER.map((family, fi) => {
        const list = formationsOf(family);
        return (
          <section key={family} id={family} aria-labelledby={`${family}-titre`} className={`scroll-mt-32 py-16 ${fi % 2 ? "blueprint-light border-y bg-muted/40" : ""}`}>
            <div className="container">
              <SectionTitle id={`${family}-titre`} eyebrow={FAMILIES[family].label} title={FAMILIES[family].plural} text={FAMILIES[family].text} />
              <ul className={`mt-10 grid gap-6 ${list.length > 2 ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2"}`}>
                {list.map((f, i) => (
                  <Reveal as="li" key={f.slug} delay={(i % 3) * 90}>
                    <Link href={`/formations/${f.slug}`} className="lift-card group flex h-full flex-col overflow-hidden">
                      <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                        <div className="photo-zoom absolute inset-0"><SiteVisual slot={`formation-${f.slug}`} photos={photos} decorative sizes="(min-width: 1280px) 30vw, (min-width: 768px) 50vw, 100vw" /></div>
                        <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-xs font-bold text-ink-foreground backdrop-blur">{f.level}</span>
                      </div>
                      <div className="flex flex-1 flex-col p-6">
                        <h3 className="font-display text-xl font-extrabold leading-tight">{f.title}</h3>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Clock aria-hidden className="h-3.5 w-3.5" />{f.duration}</p>
                        <p className="mt-3 flex-1 text-sm text-muted-foreground">{f.summary}</p>
                        <span className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-primary">Programme et débouchés <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </ul>
            </div>
          </section>
        );
      })}

      <section id="tronc-commun" aria-labelledby="tronc-titre" className="scroll-mt-32 border-t py-16">
        <div className="container grid gap-10 lg:grid-cols-2">
          <div>
            <SectionTitle id="tronc-titre" eyebrow="Première année" title="Le tronc commun des licences"
              text="Au premier semestre, toutes les licences partagent un socle scientifique, informatique et linguistique. Deux de ces cours sont aussi accessibles en ligne." />
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {TRONC_COMMUN.map((m) => (
                <li key={m} className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5 text-sm font-semibold"><GraduationCap aria-hidden className="h-4 w-4 shrink-0 text-primary" />{m}</li>
              ))}
            </ul>
            <Button asChild variant="outline" className="mt-6"><Link href="/cours-en-ligne">Voir les cours en ligne <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
          </div>
          <div className="rounded-3xl border bg-card p-6 shadow-soft">
            <h3 className="font-display text-xl font-extrabold">Une journée type</h3>
            <p className="mt-1 text-sm text-muted-foreground">Du lundi au samedi, des séances de 55 minutes (emplois du temps 2026-2027).</p>
            <ol className="mt-4 divide-y text-sm">
              {BELL_SCHEDULE.map((b) => (
                <li key={b.start} className={`flex items-center justify-between gap-3 py-2 ${"pause" in b ? "text-muted-foreground" : ""}`}>
                  <span className="font-mono tabular-nums">{b.start} – {b.end}</span>
                  <span className={"pause" in b ? "rounded-full bg-highlight/15 px-2 py-0.5 text-xs font-bold text-highlight-foreground dark:text-highlight" : "font-semibold"}>{"pause" in b ? b.pause : "Cours"}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
