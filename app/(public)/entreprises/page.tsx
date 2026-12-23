import { ArrowRight, Briefcase, Cog, GraduationCap, HandCoins, Handshake, Lightbulb, MessageCircle, Rocket, UserCheck, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageHero, SectionTitle } from "@/components/ipj/page-hero";
import { SiteVisual } from "@/components/ipj/site-visual";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { INCUBATOR, PARTNERSHIPS, SECTORS } from "@/lib/ipj";
import { SCHOOL, whatsappUrl } from "@/lib/school";
import { getSitePhotos } from "@/lib/site-content";

export const metadata: Metadata = {
  title: "Entreprises et partenariats",
  description: "Entreprises : accueillez un stagiaire de l’IPJ, devenez partenaire, formez vos équipes, recrutez nos diplômés, offrez une bourse. Incubateur IPJ : numérique, industrie, micro-industrie.",
};

const ICONS = [GraduationCap, Handshake, Users, UserCheck, Briefcase, HandCoins];
const DOMAIN_ICONS = [Lightbulb, Cog, Rocket];

export default async function EntreprisesPage() {
  const photos = await getSitePhotos();
  return (
    <>
      <PageHero
        eyebrow="Entreprises et partenariats"
        title={<>L’entreprise, <span className="text-highlight">notre deuxième salle de classe</span></>}
        text="Université d’entreprises, l’IPJ construit ses formations avec les professionnels de l’industrie. Stages, projets, formation de vos équipes, recrutement : construisons ensemble les compétences dont vous avez besoin."
        crumbs={[{ href: "/entreprises", label: "Entreprises" }]}
        slot="entreprises"
        photos={photos}
      >
        <Button asChild variant="warm"><Link href="/contact?sujet=entreprise">Proposer un partenariat</Link></Button>
        <Button asChild variant="outline-light"><a href={whatsappUrl(SCHOOL.whatsapp, "Bonjour, notre entreprise souhaite échanger avec l'IPJ.")} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> WhatsApp</a></Button>
      </PageHero>

      <section className="container py-16">
        <SectionTitle center eyebrow="Six façons de s’engager" title="Que vous soyez une PME ou un grand groupe" />
        <ul className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {PARTNERSHIPS.map((p, i) => {
            const Icon = ICONS[i];
            return (
              <Reveal as="li" key={p.title} delay={(i % 3) * 90} className="group relative overflow-hidden rounded-3xl border bg-card p-6 shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-soft transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"><Icon aria-hidden className="h-6 w-6" /></span>
                <h3 className="mt-4 text-lg font-bold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
              </Reveal>
            );
          })}
        </ul>
      </section>

      <section className="relative isolate overflow-hidden bg-ink py-16 text-ink-foreground">
        <div aria-hidden className="blueprint absolute inset-0 -z-10 opacity-50" />
        <div className="container grid items-center gap-12 lg:grid-cols-2">
          <Reveal from="left" className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-lift ring-1 ring-white/10">
            <SiteVisual slot="incubateur" photos={photos} alt="Un projet de l’incubateur IPJ" sizes="(min-width: 1024px) 45vw, 100vw" />
          </Reveal>
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-highlight">Incubateur</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">{INCUBATOR.title}</h2>
            <p className="mt-4 text-ink-foreground/80">{INCUBATOR.text}</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-3">
              {INCUBATOR.domains.map((d, i) => {
                const Icon = DOMAIN_ICONS[i];
                return (
                  <Reveal as="li" key={d.title} delay={i * 90} className="rounded-2xl border border-ink-foreground/10 bg-ink-foreground/[0.05] p-4">
                    <Icon aria-hidden className="h-6 w-6 text-highlight" />
                    <h3 className="mt-2 font-bold">{d.title}</h3>
                    <p className="mt-1 text-sm text-ink-foreground/70">{d.text}</p>
                  </Reveal>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      <section className="container grid gap-10 py-16 lg:grid-cols-2">
        <div>
          <SectionTitle eyebrow="Secteurs" title="Les secteurs que nous formons" text="Nos apprenants se préparent aux métiers de la maintenance, de l’automatisme, de l’électricité, de la mécanique et de la qualité, dans les secteurs suivants." />
          <ul className="mt-6 flex flex-wrap gap-2">
            {SECTORS.map((s) => <li key={s} className="rounded-full border bg-card px-4 py-2 text-sm font-semibold shadow-soft">{s}</li>)}
          </ul>
        </div>
        <div className="rounded-3xl bg-gradient-to-br from-primary to-ink p-8 text-primary-foreground shadow-lift">
          <h2 className="font-display text-2xl font-extrabold">Parlons de vos besoins</h2>
          <p className="mt-3 text-primary-foreground/85">Stage, projet, formation sur mesure sur vos équipements, recrutement : l’équipe de l’IPJ vous répond rapidement.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="warm"><Link href="/contact?sujet=entreprise">Formulaire entreprise <ArrowRight className="ml-1 h-4 w-4" /></Link></Button>
            <Button asChild variant="outline-light"><a href={`mailto:${SCHOOL.email}?subject=${encodeURIComponent("Partenariat entreprise")}`}>{SCHOOL.email}</a></Button>
          </div>
        </div>
      </section>
    </>
  );
}
