import { ArrowLeft, ArrowRight, Briefcase, CheckCircle2, Clock, GraduationCap, Layers, MessageCircle, Target } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero, SectionTitle } from "@/components/ipj/page-hero";
import { SiteVisual } from "@/components/ipj/site-visual";
import { Reveal } from "@/components/motion";
import { Button } from "@/components/ui/button";
import { ADMISSION, FAMILIES, formationBySlug, formationsOf } from "@/lib/ipj";
import { SCHOOL, whatsappUrl } from "@/lib/school";
import { getSitePhotos } from "@/lib/site-content";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const f = formationBySlug((await params).slug);
  if (!f) return { title: "Formation introuvable" };
  return { title: f.title, description: f.summary };
}

export default async function FormationPage({ params }: { params: Promise<{ slug: string }> }) {
  const f = formationBySlug((await params).slug);
  if (!f) notFound();
  const photos = await getSitePhotos();
  const siblings = formationsOf(f.family).filter((x) => x.slug !== f.slug);
  const degree = f.family === "licence" || f.family === "bts";

  return (
    <>
      <PageHero
        eyebrow={`${FAMILIES[f.family].label} · ${f.level}`}
        title={f.title}
        text={f.summary}
        crumbs={[{ href: "/formations", label: "Formations" }, { href: `/formations/${f.slug}`, label: f.short }]}
        slot={`formation-${f.slug}`}
        photos={photos}
      >
        <Button asChild variant="warm" className="shine"><Link href={`/inscription?filiere=${f.slug}`}>S’inscrire</Link></Button>
        <Button asChild variant="outline-light"><Link href="/connexion">Se connecter</Link></Button>
        <Button asChild variant="outline-light">
          <a href={whatsappUrl(SCHOOL.whatsapp, `Bonjour, je souhaite des informations sur la formation « ${f.title} ».`)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> Poser une question</a>
        </Button>
      </PageHero>

      <section className="container grid gap-10 py-16 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-12">
          <Reveal>
            <SectionTitle eyebrow="Compétences" title="Ce que vous saurez faire" />
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {f.skills.map((s) => (
                <li key={s} className="flex gap-3 rounded-2xl border bg-card p-4 shadow-soft"><CheckCircle2 aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-success" /><span className="font-semibold">{s}</span></li>
              ))}
            </ul>
          </Reveal>

          {f.subjects && (
            <Reveal>
              <SectionTitle eyebrow="Programme" title="Les matières du premier semestre" text="D’après les emplois du temps du premier semestre 2026-2027. Les semestres suivants approfondissent la spécialité, avec projets, stages et certifications." />
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                {f.subjects.map((m) => (
                  <li key={m} className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5 text-sm font-semibold"><Layers aria-hidden className="h-4 w-4 shrink-0 text-primary" />{m}</li>
                ))}
              </ul>
            </Reveal>
          )}

          <Reveal>
            <SectionTitle eyebrow="Débouchés" title="Les métiers visés" />
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {f.careers.map((c) => (
                <li key={c} className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft"><Briefcase aria-hidden className="h-5 w-5 shrink-0 text-highlight" /><span className="font-semibold">{c}</span></li>
              ))}
            </ul>
          </Reveal>

          <Reveal className="relative aspect-[16/8] overflow-hidden rounded-3xl shadow-soft">
            <SiteVisual slot="laboratoire" photos={photos} alt="Travaux pratiques à l’IPJ" sizes="(min-width: 1024px) 60vw, 100vw" />
          </Reveal>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="font-display text-lg font-extrabold">En bref</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex gap-3"><GraduationCap aria-hidden className="h-5 w-5 shrink-0 text-primary" /><div><dt className="font-bold">Niveau</dt><dd className="text-muted-foreground">{f.level}</dd></div></div>
              <div className="flex gap-3"><Clock aria-hidden className="h-5 w-5 shrink-0 text-primary" /><div><dt className="font-bold">Durée</dt><dd className="text-muted-foreground">{f.duration}</dd></div></div>
              {degree && <div className="flex gap-3"><Target aria-hidden className="h-5 w-5 shrink-0 text-primary" /><div><dt className="font-bold">Admission</dt><dd className="text-muted-foreground">{ADMISSION.baccalaureates.join(", ")} · concours d’entrée</dd></div></div>}
            </dl>
            <Button asChild variant="warm" className="mt-6 w-full"><Link href={`/inscription?filiere=${f.slug}`}>S’inscrire dans cette filière</Link></Button>
            <Button asChild variant="outline" className="mt-2 w-full"><Link href="/connexion">Se connecter</Link></Button>
            <Button asChild variant="outline" className="mt-2 w-full"><Link href="/admissions">Conditions d’admission</Link></Button>
          </div>
          {siblings.length > 0 && (
            <div className="rounded-3xl border bg-card p-6 shadow-soft">
              <h2 className="font-display text-lg font-extrabold">{FAMILIES[f.family].plural}</h2>
              <ul className="mt-3 space-y-1">
                {siblings.map((s) => (
                  <li key={s.slug}><Link href={`/formations/${s.slug}`} className="group flex items-center justify-between rounded-lg px-2 py-2 text-sm font-semibold hover:bg-accent">{s.short}<ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link></li>
                ))}
              </ul>
            </div>
          )}
          <Button asChild variant="ghost" className="w-full"><Link href="/formations"><ArrowLeft className="h-4 w-4" /> Toutes les formations</Link></Button>
        </aside>
      </section>
    </>
  );
}
