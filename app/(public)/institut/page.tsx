import { ArrowRight, BadgeCheck, Building2, Clock, Compass, Factory, Gem, HeartHandshake, MapPin, Quote, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SectionTitle } from "@/components/ipj/page-hero";
import { SiteVisual } from "@/components/ipj/site-visual";
import { Reveal } from "@/components/motion";
import { Motto } from "@/components/motto";
import { Button } from "@/components/ui/button";
import { PEDAGOGY } from "@/lib/ipj";
import { SCHOOL } from "@/lib/school";
import { getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "L’Institut",
  description: "L’Institut Polytechnique Jameson (IPJ), université d’entreprises à Lomé : histoire, mission, agrément de l’État, pédagogie pratique et accompagnement vers l’emploi.",
};

const VALUES = [
  { icon: Factory, title: "La pratique d’abord", text: "Le métier s’apprend sur des machines de production, en atelier comme en entreprise." },
  { icon: Gem, title: "L’exigence de qualité", text: "Démarche qualité, sécurité et performance font partie de chaque apprentissage." },
  { icon: Compass, title: "L’esprit d’innovation", text: "Concevoir, améliorer, entreprendre : l’incubateur accompagne les idées jusqu’à leur réalisation." },
  { icon: HeartHandshake, title: "L’engagement pour le Togo", text: "Former sur place les compétences dont les entreprises du pays ont besoin." },
];

const TIMELINE = [
  { year: "Les débuts", text: "Création de l’Institut à Lomé par Tettey Jameson, avec les premières formations de technicien en maintenance des équipements industriels (MEI) et en électricité (MELEC)." },
  { year: "Avril 2022", text: "Ouverture des cours du soir en conception des produits industriels et développement industriel (CPI-DI), pour les personnes en activité." },
  { year: "Première promotion", text: "Remise des certificats de la première promotion MEI « 2201 Lewis Howard Latimer »." },
  { year: "2026", text: "Agrément de l’État comme établissement privé d’enseignement supérieur (N°050/2026/MD-ESRS/SG/DES) : BTS et licences professionnelles en sciences de l’ingénieur." },
  { year: "2026-2027", text: "Concours d’entrée en sciences de l’ingénieur et rentrée d’octobre : cinq licences professionnelles et quatre BTS." },
];

export default async function InstitutPage() {
  const photos = await getSitePhotos();
  return (
    <>
      <PageHero
        eyebrow="L’Institut"
        title={<>Une université d’entreprises, <span className="text-highlight">au service de l’industrie</span></>}
        text={SCHOOL.presentation}
        crumbs={[{ href: "/institut", label: "L’Institut" }]}
        slot="institut"
        photos={photos}
      >
        <Button asChild variant="warm"><Link href="/formations">Nos formations</Link></Button>
        <Button asChild variant="outline-light"><Link href="/galerie">Voir la galerie</Link></Button>
      </PageHero>

      {/* Mission */}
      <section className="container grid items-center gap-12 py-20 lg:grid-cols-2">
        <div>
          <SectionTitle eyebrow="Notre mission" title="Des compétences directement employables"
            text="L’IPJ forme des techniciens et des cadres techniques qui ont le goût du métier, le sens de l’innovation et une approche de la qualité et de la performance. Chaque formation associe théorie, atelier et entreprise." />
          <ul className="mt-8 space-y-3">
            {[
              { icon: BadgeCheck, text: <>Établissement privé d’enseignement supérieur <strong>agréé par l’État togolais</strong> ({SCHOOL.accreditation.number}).</> },
              { icon: Target, text: <>Figure à la <strong>{SCHOOL.accreditation.list}</strong>.</> },
              { icon: Building2, text: <>BTS, licences professionnelles, certifications et formation continue en <strong>sciences de l’ingénieur</strong>.</> },
            ].map(({ icon: Icon, text }, i) => (
              <Reveal as="li" key={i} delay={i * 90} className="flex gap-3 rounded-2xl border bg-card p-4 shadow-soft">
                <Icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" /><span>{text}</span>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal from="right" className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] shadow-lift sm:aspect-[5/4] lg:aspect-[4/5]">
            <SiteVisual slot="atelier" photos={photos} alt="L’atelier de l’Institut Polytechnique Jameson" sizes="(min-width: 1024px) 45vw, 100vw" />
          </div>
          <div className="absolute -bottom-6 left-6 rounded-2xl border bg-card p-5 shadow-lift"><Motto /></div>
        </Reveal>
      </section>

      {/* Fondateur */}
      <section className="relative isolate overflow-hidden bg-ink py-20 text-ink-foreground">
        <div aria-hidden className="blueprint absolute inset-0 -z-10 opacity-50" />
        <div className="container grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal from="left" className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-[2rem] shadow-lift ring-4 ring-highlight/30">
            <SiteVisual slot="fondateur" photos={photos} alt={`${SCHOOL.founder}, fondateur de l’IPJ`} sizes="24rem" />
          </Reveal>
          <Reveal from="right">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-highlight">Le mot du fondateur</p>
            <Quote aria-hidden className="mt-4 h-10 w-10 text-highlight" />
            <blockquote className="mt-3 font-display text-2xl font-bold leading-snug sm:text-3xl">{SCHOOL.founderWords}</blockquote>
            <p className="mt-6 font-bold text-highlight">{SCHOOL.founder}</p>
          </Reveal>
        </div>
      </section>

      {/* Valeurs */}
      <section className="container py-20">
        <SectionTitle center eyebrow="Nos valeurs" title="Ce qui nous guide" />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(({ icon: Icon, title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 90} className="lift-card p-6 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon aria-hidden className="h-7 w-7" /></span>
              <h3 className="mt-4 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Parcours */}
      <section className="blueprint-light border-y bg-muted/40 py-20">
        <div className="container grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <SectionTitle eyebrow="Notre parcours" title="De l’atelier à l’enseignement supérieur" text="Les grandes étapes de l’Institut, d’après ses publications." />
          <ol className="relative space-y-6 border-l-2 border-primary/25 pl-8">
            {TIMELINE.map((t, i) => (
              <Reveal as="li" key={t.year} delay={i * 80} className="relative">
                <span aria-hidden className="absolute -left-[2.55rem] top-1 grid h-5 w-5 place-items-center rounded-full bg-primary ring-4 ring-background"><span className="h-2 w-2 rounded-full bg-highlight" /></span>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-primary">{t.year}</p>
                <p className="mt-1 text-muted-foreground">{t.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Pédagogie */}
      <section className="container py-20">
        <SectionTitle eyebrow="Notre pédagogie" title="Six engagements envers nos apprenants" />
        <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PEDAGOGY.map((p, i) => (
            <Reveal as="li" key={p.title} delay={(i % 3) * 90} className="rounded-3xl border bg-card p-6 shadow-soft">
              <span className="font-display text-3xl font-extrabold text-highlight">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-lg font-bold">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* Venir */}
      <section className="container pb-20">
        <div className="grid overflow-hidden rounded-[2rem] border bg-card shadow-soft lg:grid-cols-2">
          <div className="p-8 sm:p-10">
            <SectionTitle eyebrow="Nous trouver" title="Hédzranawoé, Lomé" />
            <p className="mt-5 flex gap-3"><MapPin aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" /><span>{SCHOOL.address.street}<br />{SCHOOL.address.district}<br />{SCHOOL.address.postal}</span></p>
            <ul className="mt-4 space-y-1">
              {SCHOOL.hours.map((h) => <li key={h.days} className="flex gap-3"><Clock aria-hidden className="mt-1 h-5 w-5 shrink-0 text-primary" /><span><strong>{h.days}</strong> : {h.time}</span></li>)}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild><a href={SCHOOL.mapUrl} target="_blank" rel="noopener noreferrer">Itinéraire <ArrowRight className="ml-1 h-4 w-4" /></a></Button>
              <Button asChild variant="outline"><Link href="/contact">Nous contacter</Link></Button>
            </div>
          </div>
          <div className="relative min-h-[18rem]">
            <SiteVisual slot="institut" photos={photos} alt="L’Institut Polytechnique Jameson" sizes="(min-width: 1024px) 50vw, 100vw" />
          </div>
        </div>
      </section>
    </>
  );
}
